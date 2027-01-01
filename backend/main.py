import json
import os
import base64
import secrets
from datetime import date, datetime, timedelta
from typing import Literal

from fastapi import BackgroundTasks, Body, Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.encoders import jsonable_encoder
import planning_service as planning
from decimal import Decimal
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload
from starlette.exceptions import HTTPException as StarletteHTTPException

from rate_limiter import (
    check_rate_limit,
    check_rate_limit_by_identifier,
    check_ai_rate_limit,
    get_client_ip,
    rate_limit_middleware,
)
from timeout_middleware import timeout_middleware

from account_service import create_default_accounts
from accounting_service import accounts_with_balances, compute_overview, create_journal_entry, summarize_entry
from ai_service import (
    format_currency_fa,
    parse_accounting_message,
    process_message,
)
from language_detect import detect_language
from ai_provider import is_configured as ai_is_configured
from permissions import Permission, require_business_access, get_user_role
from auth import (
    _expires_in_minutes,
    _refresh_expires_in_days,
    decode_refresh_token,
    get_access_payload,
    get_current_user,
    hash_password,
    revoke_session,
    rotate_session,
    start_session,
    verify_password,
)
from conversation_service import (
    add_message,
    create_conversation as create_conversation_svc,
    delete_conversation as delete_conversation_svc,
    derive_title_from_message,
    get_conversation_messages as get_conversation_messages_svc,
    list_conversations as list_conversations_svc,
    verify_conversation_ownership,
    verify_user_owns_business,
)
from database import get_db
from advisor_service import Workspace, evidence, save_workspace
from financial_periods import parse_period, default_period
from models import (
    Account,
    Business,
    BusinessMember,
    ChatConversation,
    ChatMessageRow,
    JournalEntry,
    JournalLine,
    User,
    UserSession,
    AuditLog,
)
from report_service import (
    build_report_data,
    default_filename,
    export_report,
    resolve_report_key,
)
from schemas import (
    SUPPORTED_CURRENCIES,
    AccountResponse,
    AccountCreate,
    AIAccountingAction,
    AuthResponse,
    BusinessContextResponse,
    BusinessContextUpdate,
    BusinessCreate,
    BusinessResponse,
    BusinessUpdate,
    ChatRequest,
    ConfirmRequest,
    ConversationMessageResponse,
    ConversationSummary,
    CurrentUserResponse,
    JournalEntryInput,
    LoginRequest,
    PasswordChange,
    PasswordResetComplete,
    PasswordResetRequest,
    ProfileUpdate,
    RefreshRequest,
    ReportExportRequest,
    SignupRequest,
    SwitchBusinessRequest,
    TransactionResponse,
)
from validation_service import validate_accounting_action

app = FastAPI(title="RIVA AI API")

# CORS origins configuration
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://192.168.1.38:3001",
    # Official production origins: main website and web application.
    # Vercel 308-redirects the apex to www, so the browser's real Origin on the
    # main site is https://www.theriva.ir — both hosts must be allowed.
    "https://theriva.ir",
    "https://www.theriva.ir",
    "https://app.theriva.ir",
]

# Production middleware stack
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# CRITICAL FIX: Add exception handler to ensure CORS headers on HTTPException responses.
# Without this, HTTPException responses bypass CORSMiddleware and lack CORS headers,
# causing browser CORS errors even though origins are configured correctly.
# See: https://github.com/tiangolo/fastapi/issues/775
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """Custom exception handler that ensures CORS headers are included in error responses."""
    origin = request.headers.get("origin")

    # Build response with exception details
    response = JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
    )

    # Add CORS headers if origin is allowed
    if origin and origin in CORS_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Methods"] = "*"
        response.headers["Access-Control-Allow-Headers"] = "*"

    # Preserve any headers the exception specified (e.g., WWW-Authenticate)
    if exc.headers:
        for key, value in exc.headers.items():
            response.headers[key] = value

    return response

# Add timeout middleware (before other middleware for proper timeout handling)
@app.middleware("http")
async def add_timeout_middleware(request: Request, call_next):
    return await timeout_middleware(request, call_next)

# Add rate limit headers to all responses
@app.middleware("http")
async def add_rate_limit_headers(request: Request, call_next):
    response = await rate_limit_middleware(request, call_next)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "private, no-store"
    return response


@app.get("/")
def root():
    return {"message": "RIVA AI API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _owned_business(
    db: Session,
    user: User,
    business_id: str | None,
    permission: Permission | None = None,
) -> Business:
    """Get a business the user has access to, with optional permission check.

    Authorization model (Phase 2):
    - Resolves membership via BusinessMember (or legacy owner_id for backward compatibility)
    - If `permission` is provided, enforces that the user's role grants it
    - If `permission` is None, only verifies membership (any role)

    Returns:
        The business object if authorized.

    Raises:
        HTTPException(404) if business not found or user has no membership.
        HTTPException(403) if user lacks the required permission.
    """
    business = db.query(Business).filter(Business.id == business_id).first() if business_id else None
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    if permission is not None:
        # Enforce the specific permission (raises 404/403 as appropriate)
        require_business_access(db, user, business, permission)
    else:
        # Just verify membership exists (any role)
        role = get_user_role(db, user, business)
        if role is None:
            raise HTTPException(status_code=404, detail="Business not found")

    return business


def _owned_conversation(
    db: Session,
    user: User,
    conversation_id: str,
    permission: Permission | None = None,
) -> ChatConversation:
    conversation = db.query(ChatConversation).filter(ChatConversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    _owned_business(db, user, conversation.business_id, permission)
    return conversation


def _verify_action_conversation(
    db: Session, user: User, business: Business, conversation_id: str | None
) -> None:
    """Ownership gate for /api/chat/resolve and /api/chat/confirm.

    If a conversation_id is supplied, it MUST belong to the authenticated
    business — otherwise we return 404 and never write a message anywhere.
    """
    if not conversation_id:
        return
    try:
        verify_conversation_ownership(db, conversation_id, business.id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Conversation not found")


def _persist_message(
    db: Session,
    conversation_id: str,
    role: str,
    msg_type: str,
    content: str,
    action: dict | None = None,
) -> None:
    db.add(
        ChatMessageRow(
            conversation_id=conversation_id,
            role=role,
            msg_type=msg_type,
            content=content,
            action_json=json.dumps(action) if action is not None else None,
        )
    )


def _touch_conversation(db: Session, conversation: ChatConversation) -> None:
    conversation.updated_at = datetime.utcnow()
    db.commit()


def _get_or_create_conversation(
    db: Session, business: Business, conversation_id: str | None, seed_message: str
) -> ChatConversation:
    conversation = None
    if conversation_id:
        conversation = (
            db.query(ChatConversation)
            .filter(ChatConversation.id == conversation_id, ChatConversation.business_id == business.id)
            .first()
        )
    if conversation is None:
        title = seed_message.strip()[:60] or "New conversation"
        conversation = ChatConversation(business_id=business.id, title=title)
        db.add(conversation)
        db.flush()
    return conversation


def _business_response(business: Business, current_id: str) -> dict:
    return {
        "id": business.id,
        "name": business.name,
        "language": business.language,
        "base_currency": business.base_currency,
        "is_current": business.id == current_id,
    }


def _current_user_response(db: Session, user: User) -> dict:
    businesses = (
        db.query(Business)
        .filter(Business.owner_id == user.id)
        .order_by(Business.created_at)
        .all()
    )
    return {
        "id": user.id,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "is_verified": user.is_verified,
        "business": {
            "id": user.business.id,
            "name": user.business.name,
            "language": user.business.language,
            "base_currency": user.business.base_currency,
        },
        "businesses": [_business_response(b, user.business_id) for b in businesses],
    }


def _audit_log(
    db: Session,
    user: User,
    business: Business | None,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    previous_value: str | None = None,
    new_value: str | None = None,
    metadata: dict | None = None,
    *,
    commit: bool = True,
) -> AuditLog:
    """Create an audit log entry.

    Append-only: logs are never deleted by ordinary users.
    Critical financial mutations are always logged.

    ``commit=True`` (the default, and the behaviour every existing caller
    relies on) persists the row immediately. ``commit=False`` is for flows
    that must persist financial records and their audit trail in ONE
    transaction: the row is added/flushed into the caller's transaction and
    the caller commits (or rolls back) everything together.
    """
    import json as _json

    metadata_json = _json.dumps(metadata) if metadata else None

    log_entry = AuditLog(
        user_id=user.id,
        business_id=business.id if business else None,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        previous_value=previous_value,
        new_value=new_value,
        metadata_json=metadata_json,
    )

    db.add(log_entry)
    if commit:
        db.commit()
        db.refresh(log_entry)
    else:
        # Stay inside the caller's transaction. flush() assigns the primary
        # key and surfaces any constraint error (e.g. varchar overflow) right
        # here, so a caller can roll the whole transaction back.
        db.flush()
    return log_entry


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@app.post("/api/auth/signup", response_model=AuthResponse, status_code=201)
def signup(request: Request, data: SignupRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    # Rate limit: 3 signups per hour per IP (prevent abuse).
    # Sync rate-limit check — FastAPI runs sync `def` endpoints in a threadpool,
    # so the blocking in-memory limiter and DB/DB writes stay off the event loop.
    from password_policy import validate_password, PasswordValidationError

    check_rate_limit(request, "auth_signup")
    email = str(data.email).lower()
    business_name = data.business_name.strip()

    if not business_name:
        raise HTTPException(status_code=422, detail="Business name cannot be empty")
    if data.base_currency not in SUPPORTED_CURRENCIES:
        raise HTTPException(status_code=422, detail=f"Unsupported currency: {data.base_currency}")

    # Validate password policy
    try:
        validate_password(data.password)
    except PasswordValidationError as e:
        raise HTTPException(status_code=422, detail=str(e))

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    try:
        business = Business(name=business_name, language="en", base_currency=data.base_currency)
        db.add(business)
        db.flush()
        create_default_accounts(db=db, business=business)

        user = User(email=email, password_hash=hash_password(data.password), business_id=business.id)
        db.add(user)
        db.flush()

        business.owner_id = user.id

        db.commit()
        db.refresh(user)
        db.refresh(business)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    except Exception:
        db.rollback()
        raise

    # Audit log business creation
    _audit_log(
        db=db,
        user=user,
        business=business,
        action="business_create",
        resource_type="business",
        resource_id=business.id,
        previous_value=None,
        new_value=json.dumps({
            "name": business.name,
            "base_currency": business.base_currency,
        }),
        metadata={"ip": user.id, "action": "account_creation"},
    )

    # Signup is an authentication event: create a server-side session and
    # issue the same access + refresh pair login does.
    _, access_token, refresh_token = start_session(
        db,
        user.id,
        user_agent=request.headers.get("user-agent"),
        ip_address=get_client_ip(request),
    )
    db.commit()

    # Welcome Email: queued after the account is fully committed, so a mail
    # problem can never fail registration. Delivery is idempotent per account
    # (email_deliveries unique on user_id + email_type + account event key).
    try:
        from email_service import send_welcome_email_bg

        background_tasks.add_task(send_welcome_email_bg, user.id, business.id)
    except Exception:
        import logging

        logging.getLogger(__name__).exception("failed to queue welcome email")

    return _auth_response_with_tokens(user, access_token, refresh_token)


@app.post("/api/auth/login", response_model=AuthResponse)
def login(request: Request, data: LoginRequest, db: Session = Depends(get_db)):
    # Rate limit: 5 login attempts per 5 minutes (brute force protection)
    check_rate_limit(request, "auth_login")
    email = str(data.email).lower()
    user = db.query(User).filter(User.email == email).first()
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    # Server-side session + access/refresh pair (rotation happens at /refresh)
    _, access_token, refresh_token = start_session(
        db,
        user.id,
        user_agent=request.headers.get("user-agent"),
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _auth_response_with_tokens(user, access_token, refresh_token)


def _auth_response_with_tokens(user: User, access_token: str, refresh_token: str) -> AuthResponse:
    """Build auth response with both access and refresh tokens."""
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": _expires_in_minutes() * 60,
        "refresh_token": refresh_token,
        "refresh_expires_in": _refresh_expires_in_days() * 24 * 60 * 60,
        "user": {
            "id": user.id,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "is_verified": user.is_verified,
        },
        "business": {
            "id": user.business.id,
            "name": user.business.name,
            "language": user.business.language,
            "base_currency": user.business.base_currency,
        },
    }


@app.post("/api/auth/refresh", response_model=AuthResponse, include_in_schema=False)
def refresh_session(data: RefreshRequest, db: Session = Depends(get_db)):
    """Exchange a refresh token for a new access + refresh pair (rotation).

    Deliberately requires NO access token and no Authorization header — this
    is the only path that can recover from an expired access token. The old
    refresh token is single-use: models.UserSession (not process memory) is
    the authority for revocation and rotation across all workers.
    """
    payload = decode_refresh_token(data.refresh_token)
    user, access_token, refresh_token = rotate_session(db, payload)
    return _auth_response_with_tokens(user, access_token, refresh_token)

@app.post("/api/auth/logout", response_model=dict)
def logout(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_access_payload),
):
    """Revoke the server-side session bound to this access token.

    Access-token authentication is required because access tokens are issued
    with a `sid` claim binding them to their session — that is what makes the
    paired refresh session reliably revocable server-side. The refresh token
    of a revoked session can no longer be exchanged. Legacy tokens without
    `sid` return revoked=false (the client still clears local state).
    """
    sid = payload.get("sid")
    revoked = bool(sid) and revoke_session(db, sid, "logout")
    return {
        "message": "Successfully logged out",
        "revoked": revoked,
    }

@app.get("/api/auth/me", response_model=CurrentUserResponse)
def current_user(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _current_user_response(db, user)


@app.patch("/api/auth/me/profile", response_model=CurrentUserResponse)
def update_profile(data: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.first_name = data.first_name.strip()
    user.last_name = data.last_name.strip()
    db.commit()
    db.refresh(user)
    return _current_user_response(db, user)


@app.post("/api/auth/switch-business", response_model=CurrentUserResponse)
def switch_business(
    data: SwitchBusinessRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, data.business_id)
    user.business_id = business.id
    db.commit()
    db.refresh(user)
    return _current_user_response(db, user)


# ---------------------------------------------------------------------------
# Resend delivery webhook
# ---------------------------------------------------------------------------


@app.post("/api/webhooks/resend", response_model=dict)
async def resend_webhook(request: Request):
    """Verify and apply a Resend delivery event.

    Fails closed: without RESEND_WEBHOOK_SECRET every request is rejected.
    Duplicate and unknown message ids are accepted quietly. Storage failures
    return 503 so the provider can retry rather than silently dropping an event.
    """
    from resend_webhook import MAX_WEBHOOK_BODY_BYTES, handle_event, parse_event, verify_signature

    # Bound unauthenticated input while retaining the exact signed bytes.
    buffer = bytearray()
    async for chunk in request.stream():
        if len(buffer) + len(chunk) > MAX_WEBHOOK_BODY_BYTES:
            raise HTTPException(status_code=413, detail="Webhook payload too large")
        buffer.extend(chunk)
    payload = bytes(buffer)
    ok = verify_signature(
        payload,
        request.headers.get("svix-id"),
        request.headers.get("svix-timestamp"),
        request.headers.get("svix-signature"),
    )
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid webhook signature",
        )

    event = parse_event(payload)
    if not event:
        raise HTTPException(status_code=400, detail="Invalid webhook payload")

    action = handle_event(event, request.headers.get("svix-id"))
    if action == "error":
        raise HTTPException(status_code=503, detail="Delivery event temporarily unavailable")
    return {"received": True, "action": action}


# ---------------------------------------------------------------------------
# Email Verification & Password Reset (Phase 2B)
# ---------------------------------------------------------------------------


@app.post("/api/auth/resend-verification", response_model=dict)
def resend_verification_email(
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Resend email verification link (authenticated).

    Rate-limited to prevent abuse.
    """
    from email_provider import send_verification_email, is_email_configured
    from token_models import create_verification_token, hash_token

    check_rate_limit(request, "auth_signup")  # Reuse signup limit

    if user.is_verified:
        return {"message": "Email already verified", "already_verified": True}

    if not is_email_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email delivery is not configured",
        )

    # Create new verification token
    token_record, raw_token = create_verification_token(user.id)
    db.add(token_record)
    db.commit()

    # Send email
    default_origin = "http://localhost:3000" if os.getenv("DEVELOPMENT", "false").lower() == "true" else "https://app.theriva.ir"
    base_url = os.getenv("FRONTEND_BASE_URL", default_origin)
    sent = send_verification_email(user.email, raw_token, base_url, delivery_db=db, user_id=user.id, event_id=token_record.id)

    if not sent:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Failed to send verification email",
        )

    return {"message": "Verification email sent", "expires_hours": 24}


@app.post("/api/auth/verify-email", response_model=dict)
def verify_email(
    request: Request,
    token: str = Body(..., embed=True),
    db: Session = Depends(get_db),
):
    """Verify email address using token from email link (unauthenticated).

    Atomically consumes the token and marks user verified.
    """
    from token_models import hash_token, VerificationToken
    from datetime import datetime, timezone

    check_rate_limit(request, "auth_login")  # Reuse login limit (IP-based)

    token_hash = hash_token(token)
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    # Find valid, unconsumed token; lock the row for atomic consumption so
    # concurrent requests cannot both consume the same single-use token.
    token_record = (
        db.query(VerificationToken)
        .filter(
            VerificationToken.token_hash == token_hash,
            VerificationToken.consumed == False,
            VerificationToken.expires_at > now,
        )
        .with_for_update()
        .first()
    )

    if not token_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token",
        )

    # Atomic consumption
    token_record.consumed = True
    token_record.consumed_at = now

    user = db.query(User).filter(User.id == token_record.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification token",
        )

    user.is_verified = True
    db.commit()

    return {"message": "Email verified successfully"}


@app.post("/api/auth/request-password-reset", response_model=dict)
def request_password_reset(
    request: Request,
    data: PasswordResetRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Request password reset link (unauthenticated).

    Always returns success to avoid account enumeration.
    """
    from email_provider import is_email_configured
    from email_service import send_password_reset_email_bg
    from token_models import create_password_reset_token

    email = data.email.lower()

    # Rate limit by source IP AND by normalized account identifier. The
    # account bucket is keyed on the (lowercased) submitted email regardless
    # of whether an account exists, so the limit itself never reveals
    # existence. Spoofed X-Forwarded-For cannot bypass the IP limit because
    # get_client_ip only trusts forwarded headers behind a trusted proxy.
    check_rate_limit(request, "auth_pwreset_request")
    check_rate_limit_by_identifier("auth_pwreset_account", email)

    # Always return the same response; provider latency is kept off this path.
    def success_response():
        return {
            "message": "If that email is registered, a password reset link has been sent",
            "expires_hours": 2,
        }

    user = db.query(User).filter(User.email == email).first()

    # Don't reveal whether account exists
    if not user:
        return success_response()

    if not is_email_configured():
        # Silent failure - don't reveal email is not configured to unauthenticated users
        return success_response()

    # Create reset token
    token_record, raw_token = create_password_reset_token(user.id)
    db.add(token_record)
    db.commit()

    # Queue provider I/O after the generic response. This removes the obvious
    # network-delay side channel without claiming constant-time DB operations.
    default_origin = "http://localhost:3000" if os.getenv("DEVELOPMENT", "false").lower() == "true" else "https://app.theriva.ir"
    base_url = os.getenv("FRONTEND_BASE_URL", default_origin)
    background_tasks.add_task(send_password_reset_email_bg, user.id, token_record.id, user.email, raw_token, base_url)

    # Return the same success response regardless of delivery outcome.
    return success_response()


@app.post("/api/auth/reset-password", response_model=dict)
def reset_password(
    request: Request,
    data: PasswordResetComplete,
    db: Session = Depends(get_db),
):
    """Complete password reset using token (unauthenticated).

    Atomically consumes token, updates password, revokes all sessions.
    """
    from token_models import hash_token, PasswordResetToken
    from password_policy import validate_password, PasswordValidationError
    from datetime import datetime, timezone

    check_rate_limit(request, "auth_pwreset_complete")

    # Validate new password
    try:
        validate_password(data.new_password)
    except PasswordValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    token_hash = hash_token(data.token)
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    # Find valid, unconsumed token
    token_record = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.consumed == False,
            PasswordResetToken.expires_at > now,
        )
        .with_for_update()  # Lock row for atomic consumption
        .first()
    )

    if not token_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    user = db.query(User).filter(User.id == token_record.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reset token",
        )

    # Atomic transaction: consume token + update password + revoke sessions
    token_record.consumed = True
    token_record.consumed_at = now
    user.password_hash = hash_password(data.new_password)

    # Revoke all active sessions (Phase 2B requirement)
    db.query(UserSession).filter(
        UserSession.user_id == user.id,
        UserSession.revoked_at.is_(None),
    ).update(
        {
            UserSession.revoked_at: now,
            UserSession.revoke_reason: "password_reset",
        },
        synchronize_session=False,
    )

    db.commit()

    return {"message": "Password reset successfully"}


@app.post("/api/auth/change-password", response_model=dict)
def change_password(
    data: PasswordChange,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    payload: dict = Depends(get_access_payload),
):
    """Change password while authenticated.

    Requires current password. Revokes all OTHER sessions (keeps current one).
    """
    from password_policy import validate_password, PasswordValidationError
    from datetime import datetime, timezone

    # Verify current password
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    # Validate new password
    try:
        validate_password(data.new_password)
    except PasswordValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    # Update password
    user.password_hash = hash_password(data.new_password)

    # Revoke all OTHER sessions (keep current one active - Phase 2B decision)
    current_sid = payload.get("sid")
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    if current_sid:
        db.query(UserSession).filter(
            UserSession.user_id == user.id,
            UserSession.id != current_sid,
            UserSession.revoked_at.is_(None),
        ).update(
            {
                UserSession.revoked_at: now,
                UserSession.revoke_reason: "password_change",
            },
            synchronize_session=False,
        )

    db.commit()

    return {
        "message": "Password changed successfully",
        "sessions_revoked": "other",  # Current session remains active
    }


@app.post("/api/auth/switch-business", response_model=CurrentUserResponse)
def switch_business(
    data: SwitchBusinessRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, data.business_id)
    user.business_id = business.id
    db.commit()
    db.refresh(user)
    return _current_user_response(db, user)


# ---------------------------------------------------------------------------
# Businesses
# ---------------------------------------------------------------------------

@app.get("/api/businesses", response_model=list[BusinessResponse])
def list_businesses(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    businesses = (
        db.query(Business).filter(Business.owner_id == user.id).order_by(Business.created_at).all()
    )
    return [_business_response(b, user.business_id) for b in businesses]


@app.post("/api/businesses", response_model=BusinessResponse, status_code=201)
def create_business(data: BusinessCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Business name cannot be empty")
    if data.base_currency not in SUPPORTED_CURRENCIES:
        raise HTTPException(status_code=422, detail=f"Unsupported currency: {data.base_currency}")

    business = Business(
        name=name,
        language=data.language,
        base_currency=data.base_currency,
        owner_id=user.id,
    )
    db.add(business)
    db.flush()

    create_default_accounts(db=db, business=business)

    # A newly created business becomes the active one — there's nothing
    # useful to look at in the one you just left.
    user.business_id = business.id

    db.commit()
    db.refresh(business)

    return _business_response(business, user.business_id)


@app.patch("/api/businesses/{business_id}", response_model=BusinessResponse)
def update_business(
    business_id: str,
    data: BusinessUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    business = _owned_business(db, user, business_id, Permission.UPDATE_BUSINESS_SETTINGS)

    # base_currency is intentionally absent from BusinessUpdate (and the
    # schema forbids extra fields) — it is locked forever at creation time.
    if data.name is not None:
        name = data.name.strip()
        if not name:
            raise HTTPException(status_code=422, detail="Business name cannot be empty")
        business.name = name

    db.commit()
    db.refresh(business)
    # Audit log business update
    _audit_log(
        db=db,
        user=user,
        business=business,
        action="business_update",
        resource_type="business",
        resource_id=business.id,
        previous_value=None,  # Could capture previous name if needed
        new_value=json.dumps({"name": business.name}),
        metadata={"ip": user.id, "action": "business_modification"},
    )
    return _business_response(business, user.business_id)


@app.get("/api/businesses/{business_id}/context", response_model=BusinessContextResponse)
def get_business_context(
    business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, business_id, Permission.READ_OVERVIEW)
    return {"context": business.context_text}


@app.put("/api/businesses/{business_id}/context", response_model=BusinessContextResponse)
def update_business_context(
    business_id: str,
    data: BusinessContextUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    business = _owned_business(db, user, business_id, Permission.UPDATE_BUSINESS_CONTEXT)
    # This is background for the AI assistant only — it never creates or
    # validates a transaction by itself, so a generous length is fine and
    # there's nothing here for the accounting engine to be defended against.
    business.context_text = data.context.strip() or None
    db.commit()
    return {"context": business.context_text}


@app.delete("/api/businesses/{business_id}", status_code=204)
def delete_business(business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.DELETE_BUSINESS)

    # Capture business details before deletion for audit
    business_name = business.name
    was_current = business.id == user.business_id

    remaining = db.query(Business).filter(Business.owner_id == user.id).count()
    if remaining <= 1:
        raise HTTPException(status_code=400, detail="You must keep at least one business.")

    db.delete(business)
    db.flush()

    if was_current:
        fallback = (
            db.query(Business)
            .filter(Business.owner_id == user.id, Business.id != business_id)
            .order_by(Business.created_at)
            .first()
        )
        if fallback:
            user.business_id = fallback.id

    # Audit log business deletion
    _audit_log(
        db=db,
        user=user,
        business=business,
        action="business_delete",
        resource_type="business",
        resource_id=business_id,
        previous_value=json.dumps({"name": business_name}),
        new_value=None,
        metadata={"ip": user.id, "action": "business_deletion"},
    )

    db.commit()
    return None


@app.get("/api/businesses/{business_id}/advisor")
def advisor_snapshot(business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.READ_REPORTS)
    return evidence(db, business.id, user.id)


@app.put("/api/businesses/{business_id}/advisor", response_model=Workspace)
def advisor_update(business_id: str, data: Workspace, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Only the caller's private notes and decisions can be changed here.
    business = _owned_business(db, user, business_id, Permission.READ_REPORTS)
    return save_workspace(db, business.id, user.id, data)


@app.get("/api/businesses/{business_id}/planning/{kind}")
def planning_snapshot(business_id: str, kind: planning.Kind, start: date | None = None, end: date | None = None,
                      db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.READ_PLANNING)
    result = planning.snapshot(db, business, kind, start, end)
    result.update(currency=business.base_currency, as_of=planning.today(),
                  can_write=get_user_role(db, user, business) in ("owner", "accountant"))
    return JSONResponse(jsonable_encoder(result, custom_encoder={Decimal: str}))


def _planning_input(kind, data):
    expected = {"budgets": planning.BudgetInput, "goals": planning.GoalInput, "debts": planning.DebtInput}
    if not isinstance(data, expected[kind]):
        raise HTTPException(422, "Invalid record fields for this module.")


@app.post("/api/businesses/{business_id}/planning/{kind}", status_code=201)
def planning_create(business_id: str, kind: planning.Kind, data: planning.BudgetInput | planning.GoalInput | planning.DebtInput,
                    db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.WRITE_PLANNING)
    _planning_input(kind, data)
    return planning.save_record(db, business, kind, data)


@app.put("/api/businesses/{business_id}/planning/{kind}/{record_id}")
def planning_update(business_id: str, kind: planning.Kind, record_id: str,
                    data: planning.BudgetInput | planning.GoalInput | planning.DebtInput,
                    db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.WRITE_PLANNING)
    _planning_input(kind, data)
    return planning.save_record(db, business, kind, data, record_id)


@app.delete("/api/businesses/{business_id}/planning/{kind}/{record_id}", status_code=204)
def planning_delete(business_id: str, kind: planning.Kind, record_id: str, revision: int,
                    db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.WRITE_PLANNING)
    planning.delete_record(db, business, kind, record_id, revision)
    return Response(status_code=204)


@app.post("/api/businesses/{business_id}/planning/{kind}/{record_id}/events", status_code=201)
def planning_activity(business_id: str, kind: Literal["goals", "debts"], record_id: str,
                      data: planning.GoalChange | planning.PaymentInput,
                      db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.WRITE_PLANNING)
    if not isinstance(data, planning.GoalChange if kind == "goals" else planning.PaymentInput):
        raise HTTPException(422, "Invalid activity fields.")
    return planning.add_event(db, business, kind, record_id, data)


@app.delete("/api/businesses/{business_id}/planning/{kind}/{record_id}/events/{event_id}", status_code=204)
def planning_activity_delete(business_id: str, kind: Literal["goals", "debts"], record_id: str, event_id: str, revision: int,
                             db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, business_id, Permission.WRITE_PLANNING)
    planning.remove_event(db, business, kind, record_id, event_id, revision)
    return Response(status_code=204)


@app.get("/api/membership")
def membership_status(user: User = Depends(get_current_user)):
    # There is no billing provider, subscription catalog or entitlement store configured.
    # Report the verified account facts without assigning a price, plan or trial.
    return {"email": user.email, "member_since": user.created_at.isoformat() + "Z",
            "email_verified": user.is_verified, "billing_configured": False,
            "plan": None, "subscription_status": None, "plans": [], "invoices": None}


@app.post("/api/businesses/{business_id}/accounts", response_model=AccountResponse, status_code=201)
def create_ledger_account(business_id: str, data: AccountCreate, db: Session = Depends(get_db),
                          user: User = Depends(get_current_user)):
    """Create an empty account in this chart, without posting any opening balance."""
    business = _owned_business(db, user, business_id, Permission.UPDATE_BUSINESS_SETTINGS)
    # Serialize name checks per business, including simultaneous retries from two tabs.
    db.query(Business.id).filter(Business.id == business.id).with_for_update().one()
    names = db.query(Account.name).filter(Account.business_id == business.id)
    if any(name.strip().casefold() == data.name.casefold() for (name,) in names):
        raise HTTPException(409, "Account name already in use.")
    account = Account(business_id=business.id, name=data.name, account_type=data.account_type.value)
    db.add(account)
    db.flush()
    _audit_log(db, user, business, "account_create", "account", account.id,
               metadata={"account_type": account.account_type}, commit=False)
    result = AccountResponse(id=account.id, name=account.name, account_type=account.account_type,
                             code=account.code, balance=0)
    db.commit()
    return result


@app.get("/api/businesses/{business_id}/accounts", response_model=list[AccountResponse])
def get_business_accounts(
    business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, business_id, Permission.READ_ACCOUNTS)
    return [
        AccountResponse(
            id=account.id,
            code=account.code,
            name=account.name,
            account_type=account.account_type,
            balance=balance,
        )
        for account, balance in accounts_with_balances(db, business.id)
    ]


@app.get("/api/businesses/{business_id}/transactions", response_model=list[TransactionResponse])
def get_business_transactions(
    business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, business_id, Permission.READ_TRANSACTIONS)

    entries = (
        db.query(JournalEntry)
        .filter(JournalEntry.business_id == business.id)
        .options(selectinload(JournalEntry.lines).joinedload(JournalLine.account))
        .order_by(JournalEntry.transaction_date.desc(), JournalEntry.id.desc())
        .all()
    )

    transactions = []
    for entry in entries:
        if not entry.lines:
            continue

        summary = summarize_entry(entry)

        transactions.append(
            {
                "id": entry.id,
                "description": entry.description,
                "category": summary["category"],
                "date": entry.transaction_date.isoformat(),
                "amount": summary["amount"],
                "currency": entry.currency,
                "status": "posted",
            }
        )

    return transactions


@app.get("/api/businesses/{business_id}/overview")
def get_business_overview(
    business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, business_id, Permission.READ_OVERVIEW)
    overview = compute_overview(db, business.id)

    return {
        "balance": str(overview["balance"]),
        "revenue": str(overview["revenue"]),
        "expenses": str(overview["expenses"]),
        "cash_flow": str(overview["cash_flow"]),
        "currency": business.base_currency,
        "recent_transactions": overview["recent_transactions"],
    }


# ---------------------------------------------------------------------------
# AI Assistant conversations
# ---------------------------------------------------------------------------

@app.get("/api/businesses/{business_id}/conversations", response_model=list[ConversationSummary])
def list_conversations(
    business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, business_id, Permission.READ_CONVERSATIONS)
    return list_conversations_svc(db, business.id)


@app.post("/api/businesses/{business_id}/conversations", response_model=ConversationSummary, status_code=201)
def create_conversation(
    business_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    """Create a brand-new, empty conversation.

    This is what "New Chat" calls. It always creates a fresh conversation
    with a unique ID — never reuses or mixes with an existing one.
    """
    business = _owned_business(db, user, business_id, Permission.CREATE_CONVERSATION)
    return create_conversation_svc(db, business.id)


@app.get("/api/conversations/{conversation_id}/messages", response_model=list[ConversationMessageResponse])
def get_conversation_messages(
    conversation_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    _owned_conversation(db, user, conversation_id, Permission.READ_CONVERSATIONS)
    return get_conversation_messages_svc(db, conversation_id)


@app.delete("/api/conversations/{conversation_id}", status_code=204)
def delete_conversation(
    conversation_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    conversation = _owned_conversation(db, user, conversation_id, Permission.DELETE_CONVERSATION)
    db.delete(conversation)
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Journal entries (manual)
# ---------------------------------------------------------------------------

@app.delete("/api/journal-entries/{entry_id}", status_code=204)
def delete_journal_entry(
    entry_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    """Delete a journal entry (transaction).

    CRITICAL: This maintains double-entry accounting integrity by deleting
    the entire journal entry atomically with all its lines. The database
    cascade delete handles the lines automatically.

    Authorization: only the business owner can delete entries.
    """
    # Fetch the entry
    entry = db.query(JournalEntry).filter(JournalEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Journal entry not found")

    # Verify business ownership
    business = _owned_business(db, user, entry.business_id, Permission.DELETE_JOURNAL_ENTRY)

    # Audit log before deletion
    _audit_log(
        db=db,
        user=user,
        business=business,
        action="journal_entry_delete",
        commit=False,
        resource_type="journal_entry",
        resource_id=entry.id,
        previous_value=json.dumps({
            "description": entry.description,
            "currency": entry.currency,
            "date": entry.transaction_date.isoformat() if entry.transaction_date else None,
            "lines_count": len(entry.lines) if entry.lines else 0,
        }),
        new_value=None,
        metadata={"ip": user.id, "action": "financial_mutation"},
    )

    # Delete the entry — cascade deletes all journal lines automatically
    db.delete(entry)
    db.commit()
    return None

@app.post("/api/journal-entries")
def create_journal_entry_endpoint(
    data: JournalEntryInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    business = _owned_business(db, user, data.business_id, Permission.CREATE_JOURNAL_ENTRY)
    # No conversion, no independent per-transaction currency — every entry
    # is always recorded in the business's own locked base currency,
    # regardless of what the caller sent.
    data.currency = business.base_currency

    # A new resource has no previous state. Reading the entire journal
    # here used to attach an unrelated transaction to this audit record.
    try:
        entry = create_journal_entry(db=db, data=data, business_base_currency=business.base_currency, commit=False)
        # Audit log the journal entry creation
        _audit_log(
            db=db,
            user=user,
            business=business,
            action="journal_entry_create",
            resource_type="journal_entry",
            resource_id=entry.id,
            previous_value=None,
            commit=False,
            new_value=json.dumps({
                "description": entry.description,
                "currency": entry.currency,
                "lines_count": len(entry.lines),
            }),
            metadata={"ip": user.id, "action": "financial_mutation"},
        )
        result = {
            "id": entry.id,
            "description": entry.description,
            "currency": entry.currency,
            "message": "Journal entry created successfully",
        }
        db.commit()
        return result
    except ValueError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))


# ---------------------------------------------------------------------------
# AI Assistant chat
# ---------------------------------------------------------------------------

@app.post("/api/chat")
def chat(
    request: Request,
    data: ChatRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    # AI rate limiting: prevent cost explosion and spam
    # Burst: 5 requests per 10 seconds; Sustained: 30 requests per minute.
    # Sync check: the endpoint body is blocking (DB + AI provider call), so it
    # must stay a sync `def` to run on FastAPI's threadpool — an async def here
    # would block the event loop and serialize all concurrent chat requests.
    check_ai_rate_limit(request, user.id)

    business = _owned_business(db, user, data.business_id, Permission.READ_CONVERSATIONS)

    # Resolve the target conversation with ownership enforcement:
    # - If conversation_id is provided, it MUST belong to this business.
    # - If not provided (New Chat), a fresh conversation is created lazily.
    conversation = None
    if data.conversation_id:
        try:
            conversation = verify_conversation_ownership(db, data.conversation_id, business.id)
        except ValueError:
            raise HTTPException(status_code=404, detail="Conversation not found")

    if conversation is None:
        title = None  # will be auto-titled from first user message
        conversation = ChatConversation(business_id=business.id, title=title)
        db.add(conversation)
        db.flush()

    # Run the AI orchestration BEFORE persisting the user message, so
    # get_recent_messages (which powers multi-turn memory) only sees prior
    # turns — the current user message is supplied as the prompt itself.
    response = process_message(data.message, business, db, conversation_id=conversation.id)

    # Persist the user message for every path.
    _persist_message(db, conversation.id, "user", "text", data.message)

    # A confirmation_required from the tool path carries `transactions` —
    # resolved previews ready for the user to confirm. Persist as a single
    # confirmation-required message whose action holds the preview list.
    if response.get("type") == "confirmation_required" and response.get("transactions"):
        action_payload = {
            "transactions": response["transactions"],
            "preview": response.get("message", ""),
        }
        add_message(
            db, conversation.id, "assistant", "confirmation_required",
            response.get("message", ""), action_payload,
        )
        _touch_conversation(db, conversation)
        if not conversation.title:
            conversation.title = derive_title_from_message(data.message)
        db.commit()
        return response

    # Legacy transaction path (Persian amount classification) — kept intact.
    if response.get("type") == "transaction":
        db.commit()
        return _handle_transaction_route(db, conversation, business, data.message)

    # Otherwise persist the assistant response as before.
    response_type = response.get("type", "answer")
    if response_type == "answer":
        add_message(db, conversation.id, "assistant", "answer", response["message"])
    elif response_type == "error":
        add_message(db, conversation.id, "assistant", "error", response["message"])
    else:
        add_message(db, conversation.id, "assistant", response_type, response.get("message", ""))

    # Update conversation title from first user message if no title yet
    if not conversation.title:
        conversation.title = derive_title_from_message(data.message)
        db.commit()

    return {**response, "conversation_id": conversation.id}


def _handle_transaction_route(
    db: Session,
    conversation: ChatConversation,
    business: Business,
    message: str,
) -> dict:
    """Existing AI accounting-action confirmation flow (unchanged behavior)."""
    accounts = (
        db.query(Account)
        .filter(Account.business_id == business.id)
        .order_by(Account.code)
        .all()
    )

    accounts_for_ai = [
        {"id": account.id, "name": account.name, "type": account.account_type, "code": account.code}
        for account in accounts
    ]

    try:
        action = parse_accounting_message(
            message=message,
            accounts=accounts_for_ai,
            business_currency=business.base_currency,
            business_context=business.context_text,
        )

        action.currency = business.base_currency

        missing = []
        if not action.amount:
            missing.append("مبلغ تراکنش")
        if not action.debit_account_id:
            missing.append("حساب مناسب برای خرید یا هزینه")

        if not missing and not action.credit_account_id:
            message = "این تراکنش از کدوم حساب پرداخت/دریافت بشه؟"
            _persist_message(
                db, conversation.id, "assistant", "missing_information", message, action.model_dump(mode="json")
            )
            _touch_conversation(db, conversation)
            return {
                "type": "missing_information",
                "message": message,
                "action": action,
                "choices": ["نقد", "بانک"],
                "conversation_id": conversation.id,
            }

        if missing:
            message = "برای آماده‌سازی پیش‌نمایش تراکنش، لطفاً " + " و ".join(missing) + " را مشخص کنید."
            _persist_message(
                db, conversation.id, "assistant", "missing_information", message, action.model_dump(mode="json")
            )
            _touch_conversation(db, conversation)
            return {
                "type": "missing_information",
                "message": message,
                "action": action,
                "conversation_id": conversation.id,
            }

        validate_accounting_action(db=db, business_id=business.id, action=action)

        debit_account = db.query(Account).filter(Account.id == action.debit_account_id).first()
        credit_account = db.query(Account).filter(Account.id == action.credit_account_id).first()

        message = (
            f"{action.description}\n"
            f"مبلغ: {format_currency_fa(action.amount, action.currency)}\n"
            f"حساب: {debit_account.name}\n"
            f"از: {credit_account.name}\n\n"
            f"این تراکنش ثبت شود؟"
        )

        # Enrich action dict with labels so the TransactionCard renders
        # correctly after page refresh (it reads these from the persisted JSON).
        action_dict = action.model_dump(mode="json")
        action_dict["debit_account_label"] = debit_account.name if debit_account else None
        action_dict["credit_account_label"] = credit_account.name if credit_account else None
        action_dict["category"] = debit_account.name if debit_account else None

        _persist_message(
            db, conversation.id, "assistant", "confirmation_required", message, action_dict
        )
        _touch_conversation(db, conversation)

        return {
            "type": "confirmation_required",
            "message": message,
            "action": action,
            "conversation_id": conversation.id,
        }

    except ValueError as error:
        _persist_message(db, conversation.id, "assistant", "error", str(error))
        _touch_conversation(db, conversation)
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"AI processing failed: {str(error)}")


@app.post("/api/chat/resolve")
def resolve_chat_choice(data: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, data.get("business_id"), Permission.CONFIRM_AI_TRANSACTION)

    # Enforce conversation ownership before writing any message.
    conversation_id = data.get("conversation_id")
    _verify_action_conversation(db, user, business, conversation_id)

    action_data = data.get("action")
    choice = (data.get("choice") or "").strip().lower()

    if not action_data:
        raise HTTPException(status_code=400, detail="Action is missing.")

    action = AIAccountingAction(**action_data)
    action.currency = business.base_currency

    accounts = (
        db.query(Account)
        .filter(Account.business_id == business.id)
        .order_by(Account.code)
        .all()
    )

    selected_account = None

    if choice in {"بانک", "bank"}:
        bank_accounts = [
            account for account in accounts if "بانک" in account.name.lower() or "bank" in account.name.lower()
        ]
        if len(bank_accounts) == 1:
            selected_account = bank_accounts[0]

    elif choice in {"صندوق", "نقد", "نقدی", "cash", "cash box"}:
        cash_accounts = [
            account for account in accounts if "صندوق" in account.name.lower() or "cash" in account.name.lower()
        ]
        if len(cash_accounts) == 1:
            selected_account = cash_accounts[0]

    if not selected_account:
        message = "حساب پرداختی انتخاب‌شده پیدا نشد یا چند حساب مشابه وجود دارد."
        if conversation_id:
            _verify_action_conversation(db, user, business, conversation_id)
            _persist_message(db, conversation_id, "assistant", "error", message)
            db.commit()
        return {"type": "error", "message": message}

    action.credit_account_id = selected_account.id

    try:
        debit_account, credit_account = validate_accounting_action(
            db=db, business_id=business.id, action=action
        )

        message = (
            f"{action.description}\n"
            f"مبلغ: {format_currency_fa(action.amount, action.currency)}\n"
            f"حساب هزینه: {debit_account.name}\n"
            f"پرداخت از: {credit_account.name}\n\n"
            f"این تراکنش ثبت شود؟"
        )

        if conversation_id:
            _verify_action_conversation(db, user, business, conversation_id)
            action_dict = action.model_dump(mode="json")
            action_dict["debit_account_label"] = debit_account.name if debit_account else None
            action_dict["credit_account_label"] = credit_account.name if credit_account else None
            action_dict["category"] = debit_account.name if debit_account else None
            _persist_message(
                db, conversation_id, "assistant", "confirmation_required", message, action_dict
            )
            db.commit()

        return {"type": "confirmation_required", "message": message, "action": action, "conversation_id": conversation_id}

    except ValueError as error:
        if conversation_id:
            _verify_action_conversation(db, user, business, conversation_id)
            _persist_message(db, conversation_id, "assistant", "error", str(error))
            db.commit()
        raise HTTPException(status_code=400, detail=str(error))


@app.post("/api/chat/confirm")
def confirm_transaction(data: ConfirmRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    business = _owned_business(db, user, data.business_id, Permission.CONFIRM_AI_TRANSACTION)
    # Enforce conversation ownership before writing any message.
    _verify_action_conversation(db, user, business, data.conversation_id)

    # The confirmation must be tied to the exact pending action(s) this
    # business/conversation previewed — resolved again server-side against the
    # authenticated business's real chart of accounts (never LLM ids reused
    # across users/businesses).
    actions = data.transactions if data.transactions is not None else ([data.action] if data.action else [])
    if not actions:
        raise HTTPException(status_code=400, detail="No transactions to confirm.")

    try:
        created_ids = []
        for action_data in actions:
            action_data.currency = business.base_currency
            debit_account, credit_account = validate_accounting_action(
                db=db, business_id=business.id, action=action_data
            )

            journal_input = JournalEntryInput(
                business_id=business.id,
                description=action_data.description or "AI accounting transaction",
                currency=action_data.currency,
                lines=[
                    {
                        "account_id": debit_account.id,
                        "debit": action_data.amount,
                        "credit": 0,
                        "description": action_data.description,
                    },
                    {
                        "account_id": credit_account.id,
                        "debit": 0,
                        "credit": action_data.amount,
                        "description": action_data.description,
                    },
                ],
            )

            entry = create_journal_entry(
                db=db,
                data=journal_input,
                business_base_currency=business.base_currency,
                # Do NOT commit yet: the entry must be committed together
                # with its audit row (see below).
                commit=False,
            )
            created_ids.append(str(entry.id))

        # Audit log the transaction confirmation — one row per created
        # journal entry. audit_logs.resource_id is varchar(36), sized for a
        # single resource ID, so a multi-transaction confirm must never
        # comma-join the IDs into one row (that overflows the column and
        # aborts the request with StringDataRightTruncation). Every created
        # entry keeps its own full, untruncated ID, and the batch summary
        # (count, descriptions and the complete ID list) is preserved in
        # new_value, so no audit information is lost.
        #
        # commit=False keeps every audit row in the same transaction as the
        # journal entries: the single db.commit() below persists journal
        # entries + audit rows (+ the conversation success message) together.
        audit_new_value = json.dumps({
            "count": len(created_ids),
            "ids": created_ids,
            "descriptions": [a.description or "" for a in actions if a.description],
        })
        for entry_id in created_ids:
            _audit_log(
                db=db,
                user=user,
                business=business,
                action="transaction_confirm",
                resource_type="transaction",
                resource_id=entry_id,
                previous_value=None,
                new_value=audit_new_value,
                metadata={"ip": user.id, "action": "financial_mutation"},
                commit=False,
            )

        # Persist a success message in the conversation, in the user's language
        # (detected from the action description wording).
        sample_text = " ".join((a.description or "") for a in actions if a.description)
        language = detect_language(sample_text) if sample_text else "en"
        if len(created_ids) == 1:
            success_message = "Transaction recorded successfully." if language == "en" else "تراکنش با موفقیت ثبت شد."
        else:
            success_message = f"{len(created_ids)} transactions recorded successfully." if language == "en" else f"{len(created_ids)} تراکنش با موفقیت ثبت شد."

        if data.conversation_id:
            conversation = (
                db.query(ChatConversation).filter(ChatConversation.id == data.conversation_id).first()
            )
            if conversation:
                _persist_message(db, conversation.id, "assistant", "success", success_message)
                conversation.updated_at = datetime.utcnow()

        # Atomic commit: journal entries, their audit rows and the success
        # message either all persist or (on any failure above, including an
        # audit insert error) none of them do. This is the ONLY commit in
        # this financial confirmation path.
        db.commit()

        return {
            "success": True,
            "message": success_message,
            "transaction_ids": created_ids,
            "transaction_id": created_ids[0] if len(created_ids) == 1 else None,
        }

    except ValueError as error:
        # Roll back any partially-created (uncommitted) journal entries from
        # this batch BEFORE writing the error message. Without this, the
        # db.commit() below would persist a partial confirmation whose audit
        # rows were never written.
        db.rollback()
        if data.conversation_id:
            _verify_action_conversation(db, user, business, data.conversation_id)
            _persist_message(db, data.conversation_id, "assistant", "error", str(error))
            db.commit()
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        # Any non-validation failure (e.g. an audit row could not be written)
        # must leave NO financial records behind.
        db.rollback()
        raise


# ---------------------------------------------------------------------------
# Report export
# ---------------------------------------------------------------------------

@app.post("/api/businesses/{business_id}/reports/export")
def export_business_report(
    business_id: str,
    data: ReportExportRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Generate and download a financial report (CSV / XLSX / PDF).

    Deterministic backend calculation only — the AI never computes these
    numbers. The authenticated user must own the business.
    """
    business = _owned_business(db, user, business_id, Permission.EXPORT_REPORTS)

    report_key = resolve_report_key(data.report)
    if not report_key:
        raise HTTPException(status_code=422, detail=f"Unknown report: {data.report}")

    fmt = (data.format or "pdf").lower()
    if fmt not in {"csv", "xlsx", "pdf"}:
        raise HTTPException(status_code=422, detail=f"Unsupported format: {fmt}")

    period = parse_period(data.period) if data.period else default_period()

    try:
        report_data = build_report_data(
            db=db,
            report_key=report_key,
            business_id=business.id,
            business_name=business.name,
            base_currency=business.base_currency,
            period=period,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))

    try:
        data_bytes, content_type = export_report(report_data, fmt)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))

    filename = default_filename(report_data, fmt)

    return Response(
        content=data_bytes,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/businesses/{business_id}/reports/export/{report_key}")
def export_business_report_get(
    business_id: str,
    report_key: str,
    period: str | None = None,
    format: str = "pdf",
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """GET variant of report export — enables AI tool download links.

    Query params: period (natural-language string), format (csv/xlsx/pdf).
    """
    business = _owned_business(db, user, business_id, Permission.EXPORT_REPORTS)

    resolved_key = resolve_report_key(report_key)
    if not resolved_key:
        raise HTTPException(status_code=422, detail=f"Unknown report: {report_key}")

    fmt = (format or "pdf").lower()
    if fmt not in {"csv", "xlsx", "pdf"}:
        raise HTTPException(status_code=422, detail=f"Unsupported format: {fmt}")

    resolved_period = parse_period(period) if period else default_period()

    try:
        report_data = build_report_data(
            db=db,
            report_key=resolved_key,
            business_id=business.id,
            business_name=business.name,
            base_currency=business.base_currency,
            period=resolved_period,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))

    try:
        data_bytes, content_type = export_report(report_data, fmt)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))

    filename = default_filename(report_data, fmt)

    return Response(
        content=data_bytes,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


if __name__ == "__main__":
    # Console entry point.
    #
    # Without this block `python main.py` imported the app, printed nothing and
    # exited 0 without binding a port, which looked like "the backend is not
    # starting". Always launch through the project venv interpreter; the default
    # interpreter on this machine (Anaconda) has none of the dependencies.
    import uvicorn

    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        reload=os.getenv("RELOAD", "false").lower() == "true",
    )
