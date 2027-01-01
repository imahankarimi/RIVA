"""Resend integration tests.

Covers:
- ResendService config gating (no key / no template -> no call)
- Request shape (from, template id, variables) and error handling
- Signup triggers exactly one Welcome send, in the background
- Duplicate suppression (email_deliveries unique constraint)
- A Resend failure does not break registration
- Webhook signature verification and event application

Run: python -m pytest test_resend_integration.py -q
"""

import base64
import hashlib
import hmac
import json
import os
import time
import unittest
import uuid
from unittest.mock import patch

os.environ.setdefault("OPENAI_API_KEY", "sk-test-placeholder")
os.environ.setdefault("JWT_SECRET_KEY", "x" * 40)
os.environ.setdefault("DEVELOPMENT", "true")


class _FakeResponse:
    def __init__(self, status_code=200, body=None):
        self.status_code = status_code
        self._body = body or {"id": "msg_test_123"}

    def json(self):
        return self._body


class ResendServiceTests(unittest.TestCase):
    def test_unconfigured_service_does_not_call_resend(self):
        from resend_service import ResendService

        svc = ResendService(api_key="", from_email="RIVA <noreply@theriva.ir>",
                            welcome_template_id="tmpl_x")
        with patch("resend_service.httpx.post") as post:
            result = svc.send_welcome("a@example.com", {"first_name": "A"})
        self.assertFalse(result.ok)
        self.assertEqual(result.error, "welcome_not_configured")
        post.assert_not_called()

    def test_welcome_requires_template_id(self):
        from resend_service import ResendService

        svc = ResendService(api_key="re_test", from_email="RIVA <noreply@theriva.ir>",
                            welcome_template_id="")
        self.assertFalse(svc.is_welcome_configured())
        self.assertTrue(svc.is_configured())

    def test_welcome_payload_shape(self):
        from resend_service import ResendService

        svc = ResendService(api_key="re_test", from_email="RIVA <noreply@theriva.ir>",
                            welcome_template_id="tmpl_real")
        with patch("resend_service.httpx.post", return_value=_FakeResponse()) as post:
            result = svc.send_welcome(
                "mahan@example.com",
                {"first_name": "Mahan", "business_name": "RIVA", "app_url": "https://app.theriva.ir"},
            )

        self.assertTrue(result.ok)
        self.assertEqual(result.email_id, "msg_test_123")
        _, kwargs = post.call_args
        payload = kwargs["json"]
        self.assertEqual(payload["from"], "RIVA <noreply@theriva.ir>")
        self.assertEqual(payload["to"], ["mahan@example.com"])
        self.assertEqual(payload["template"]["id"], "tmpl_real")
        self.assertEqual(payload["template"]["variables"]["first_name"], "Mahan")
        self.assertEqual(kwargs["headers"]["Authorization"], "Bearer re_test")

    def test_invalid_recipient_is_rejected_before_network(self):
        from resend_service import ResendService

        svc = ResendService(api_key="re_test", from_email="RIVA <noreply@theriva.ir>",
                            welcome_template_id="tmpl_real")
        with patch("resend_service.httpx.post") as post:
            result = svc.send_welcome("not-an-email", {})
        self.assertFalse(result.ok)
        self.assertEqual(result.error, "invalid_recipient")
        post.assert_not_called()

    def test_retryable_error_is_retried_then_succeeds(self):
        from resend_service import ResendService

        svc = ResendService(api_key="re_test", from_email="RIVA <noreply@theriva.ir>",
                            welcome_template_id="tmpl_real")
        responses = [_FakeResponse(429, {"name": "rate_limit_exceeded"}), _FakeResponse()]
        with patch("resend_service.httpx.post", side_effect=responses) as post, \
                patch("resend_service.time.sleep"):
            result = svc.send_welcome("a@example.com", {})
        self.assertTrue(result.ok)
        self.assertEqual(post.call_count, 2)

    def test_auth_error_is_not_retried(self):
        from resend_service import ResendService

        svc = ResendService(api_key="re_bad", from_email="RIVA <noreply@theriva.ir>",
                            welcome_template_id="tmpl_real")
        body = {"name": "validation_error", "message": "API key is invalid"}
        with patch("resend_service.httpx.post", return_value=_FakeResponse(401, body)) as post:
            result = svc.send_welcome("a@example.com", {})
        self.assertFalse(result.ok)
        self.assertEqual(post.call_count, 1)
        self.assertIn("http_401", result.error)

    def test_retry_uses_the_same_idempotency_header_and_reply_to_is_opt_in(self):
        from resend_service import ResendService
        svc = ResendService(api_key="re_test", welcome_template_id="tmpl_test", reply_to="")
        with patch("resend_service.httpx.post", side_effect=[_FakeResponse(500, {"name":"internal_server_error"}), _FakeResponse()]) as post, patch("resend_service.time.sleep"):
            result = svc.send_welcome("a@example.com", {}, idempotency_key="riva-mail/fixture")
        self.assertTrue(result.ok)
        self.assertEqual([x.kwargs["headers"]["Idempotency-Key"] for x in post.call_args_list],["riva-mail/fixture"]*2)
        self.assertNotIn("reply_to", post.call_args.kwargs["json"])
        svc = ResendService(api_key="re_test", welcome_template_id="tmpl_test", reply_to="support@theriva.ir")
        with patch("resend_service.httpx.post", return_value=_FakeResponse()) as post:
            self.assertTrue(svc.send_html("a@example.com","Hello","<p>Hello</p>","Hello").ok)
        self.assertEqual(post.call_args.kwargs["json"]["reply_to"],"support@theriva.ir")

    def test_only_concurrent_idempotency_conflict_is_retryable(self):
        from resend_service import ResendService
        svc = ResendService(api_key="re_test", welcome_template_id="tmpl_test")
        with patch("resend_service.httpx.post", side_effect=[_FakeResponse(409, {"name":"concurrent_idempotent_requests"}),_FakeResponse()]) as post, patch("resend_service.time.sleep"):
            self.assertTrue(svc.send_welcome("a@example.com",{}).ok)
            self.assertEqual(post.call_count,2)
        with patch("resend_service.httpx.post", return_value=_FakeResponse(409,{"name":"invalid_idempotent_request"})) as post:
            self.assertFalse(svc.send_welcome("a@example.com",{}).ok)
            self.assertEqual(post.call_count,1)

    def test_provider_error_prose_is_never_returned(self):
        from resend_service import ResendService
        svc = ResendService(api_key="re_test", welcome_template_id="tmpl_test")
        with patch("resend_service.httpx.post", return_value=_FakeResponse(422, {"message":"Sensitive recipient token fixture", "name":"a@example.com"})):
            result = svc.send_welcome("a@example.com",{})
        self.assertEqual(result.error,"http_422:provider_error")

    def test_ambiguous_success_retries_safely_and_requires_message_id(self):
        from resend_service import ResendService
        svc = ResendService(api_key="re_test", welcome_template_id="tmpl_test")
        with patch("resend_service.httpx.post", return_value=_FakeResponse(200, {"unexpected":True})) as post, patch("resend_service.time.sleep"):
            result = svc.send_welcome("a@example.com",{})
        self.assertFalse(result.ok)
        self.assertEqual(result.error,"invalid_provider_response")
        self.assertEqual(len({x.kwargs["headers"]["Idempotency-Key"] for x in post.call_args_list}),1)


class SignupWelcomeFlowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        from sqlalchemy.pool import StaticPool

        import models  # noqa: F401
        import token_models  # noqa: F401
        import email_delivery  # noqa: F401  (registers email_deliveries)
        from database import Base, get_db

        cls.engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        Base.metadata.create_all(cls.engine)
        cls.Session = sessionmaker(bind=cls.engine, autoflush=False)

        def _test_get_db():
            db = cls.Session()
            try:
                yield db
            finally:
                db.close()

        import main as main_mod
        from fastapi.testclient import TestClient

        cls.app = main_mod.app
        cls.app.dependency_overrides[get_db] = _test_get_db
        cls.client = TestClient(cls.app)

        import email_service
        cls._orig_factory = email_service._session_factory
        email_service._session_factory = cls.Session

    @classmethod
    def tearDownClass(cls):
        import email_service
        email_service._session_factory = cls._orig_factory

    def setUp(self):
        self.email = f"resend-test-{uuid.uuid4().hex[:10]}@example.com"
        import rate_limiter
        rate_limiter._limiter._buckets.clear()
        # Reset the email provider singleton so provider selection is per-test.
        import email_provider
        email_provider._provider = None

    def _signup(self, email):
        return self.client.post(
            "/api/auth/signup",
            json={
                "email": email,
                "password": "Str0ng!Password2026",
                "business_name": "Resend Test Co",
                "base_currency": "USD",
            },
        )

    def test_signup_sends_welcome_template_once(self):
        import email_service

        with patch.dict(os.environ, {
            "RESEND_API_KEY": "re_test",
            "RESEND_FROM_EMAIL": "RIVA <noreply@theriva.ir>",
            "RESEND_WELCOME_TEMPLATE_ID": "tmpl_real",
        }), patch("resend_service.httpx.post", return_value=_FakeResponse()) as post:
            response = self._signup(self.email)

        self.assertEqual(response.status_code, 201, response.text)
        # Starlette runs BackgroundTasks before the response is fully returned
        # by TestClient, so the send has already happened here.
        self.assertEqual(post.call_count, 1)
        payload = post.call_args.kwargs["json"]
        self.assertEqual(payload["to"], [self.email])
        self.assertEqual(payload["template"]["id"], "tmpl_real")
        self.assertEqual(payload["template"]["variables"]["email"], self.email)
        self.assertEqual(payload["template"]["variables"]["business_name"], "Resend Test Co")

        db = self.Session()
        try:
            from email_delivery import EmailDelivery
            from models import User

            user = db.query(User).filter(User.email == self.email).first()
            rows = db.query(EmailDelivery).filter(EmailDelivery.user_id == user.id).all()
            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0].email_type, "welcome")
            self.assertEqual(rows[0].status, "accepted")
            self.assertEqual(rows[0].provider_message_id, "msg_test_123")
        finally:
            db.close()

    def test_duplicate_welcome_is_suppressed(self):
        import email_service

        with patch.dict(os.environ, {
            "RESEND_API_KEY": "re_test",
            "RESEND_WELCOME_TEMPLATE_ID": "tmpl_real",
        }), patch("resend_service.httpx.post", return_value=_FakeResponse()):
            self.assertEqual(self._signup(self.email).status_code, 201)

        # Second attempt for the same account must be a no-op.
        with patch.dict(os.environ, {
            "RESEND_API_KEY": "re_test",
            "RESEND_WELCOME_TEMPLATE_ID": "tmpl_real",
        }), patch("resend_service.httpx.post", return_value=_FakeResponse()) as post:
            db = self.Session()
            try:
                from models import Business, User
                user = db.query(User).filter(User.email == self.email).first()
                business = db.query(Business).filter(Business.id == user.business_id).first()
                result = email_service.send_welcome_email(db, user, business)
            finally:
                db.close()

        self.assertFalse(result.ok)
        self.assertEqual(result.error, "already_sent")
        post.assert_not_called()

    def test_resend_failure_does_not_break_registration(self):
        with patch.dict(os.environ, {
            "RESEND_API_KEY": "re_bad_key",
            "RESEND_WELCOME_TEMPLATE_ID": "tmpl_real",
        }), patch("resend_service.httpx.post",
                  return_value=_FakeResponse(401, {"name": "validation_error"})):
            response = self._signup(self.email)

        self.assertEqual(response.status_code, 201, response.text)

        db = self.Session()
        try:
            from email_delivery import EmailDelivery
            from models import User

            user = db.query(User).filter(User.email == self.email).first()
            row = db.query(EmailDelivery).filter(EmailDelivery.user_id == user.id).first()
            self.assertEqual(row.status, "failed")
            self.assertIn("http_401", row.error)
        finally:
            db.close()

    def test_no_resend_config_means_no_network_call(self):
        with patch.dict(os.environ, {"RESEND_API_KEY": "", "DEVELOPMENT": "true"}):
            import email_provider
            email_provider._provider = None
            with patch("resend_service.httpx.post") as post:
                response = self._signup(self.email)
            self.assertEqual(response.status_code, 201, response.text)
            post.assert_not_called()

    def test_verification_and_reset_track_distinct_token_events(self):
        from email_delivery import EmailDelivery
        from models import User
        from token_models import VerificationToken, PasswordResetToken
        import email_provider
        config = {"RESEND_API_KEY":"re_test","RESEND_WELCOME_TEMPLATE_ID":"tmpl_test","FRONTEND_BASE_URL":"https://app.theriva.ir"}
        def fake_send(*args, **kwargs):
            return _FakeResponse(body={"id":"msg_"+uuid.uuid4().hex})
        with patch.dict(os.environ, config), patch("resend_service.httpx.post", side_effect=fake_send) as post:
            response = self._signup(self.email)
            self.assertEqual(response.status_code,201,response.text)
            headers={"Authorization":"Bearer "+response.json()["access_token"]}
            # Both requests create independent, committed single-use tokens.
            for _ in range(2):
                self.assertEqual(self.client.post("/api/auth/resend-verification",headers=headers).status_code,200)
            known=self.client.post("/api/auth/request-password-reset",json={"email":self.email})
            unknown=self.client.post("/api/auth/request-password-reset",json={"email":"missing-"+uuid.uuid4().hex+"@example.com"})
            self.assertEqual(known.json(),unknown.json())
            self.assertEqual(post.call_count,4)
            self.assertEqual(len({x.kwargs["headers"]["Idempotency-Key"] for x in post.call_args_list}),4)
            self.assertIn("verify-email?token=",post.call_args_list[1].kwargs["json"]["html"])
            self.assertIn("reset-password?token=",post.call_args_list[3].kwargs["json"]["html"])
        email_provider._provider=None
        db=self.Session()
        try:
            user=db.query(User).filter(User.email==self.email).one()
            rows=db.query(EmailDelivery).filter(EmailDelivery.user_id==user.id).all()
            verification={r.event_key for r in rows if r.email_type=="verification"}
            reset={r.event_key for r in rows if r.email_type=="password_reset"}
            self.assertEqual(verification,{r.id for r in db.query(VerificationToken).filter_by(user_id=user.id)})
            self.assertEqual(reset,{r.id for r in db.query(PasswordResetToken).filter_by(user_id=user.id)})
            self.assertEqual(len(verification),2)
            self.assertEqual(len(reset),1)
            self.assertTrue(all(r.status=="accepted" for r in rows))
        finally:
            db.close()


class WebhookTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        from sqlalchemy.pool import StaticPool

        import models  # noqa: F401
        import token_models  # noqa: F401
        import email_delivery  # noqa: F401
        from database import Base, get_db

        cls.engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        Base.metadata.create_all(cls.engine)
        cls.Session = sessionmaker(bind=cls.engine, autoflush=False)

        import main as main_mod
        from fastapi.testclient import TestClient
        from database import SessionLocal

        cls.main_mod = main_mod
        cls.client = TestClient(main_mod.app)

        def _test_get_db():
            db = cls.Session()
            try:
                yield db
            finally:
                db.close()

        cls.app = main_mod.app
        cls.app.dependency_overrides[get_db] = _test_get_db

        import resend_webhook
        cls._orig_session = resend_webhook._session_factory
        resend_webhook._session_factory = cls.Session

    @classmethod
    def tearDownClass(cls):
        import resend_webhook
        resend_webhook._session_factory = cls._orig_session

    def _sign(self, payload: bytes, secret: str, ts: int | None = None, svix_id: str = "msg_1"):
        raw = base64.b64decode(secret.replace("whsec_", ""))
        ts = ts or int(time.time())
        signed = f"{svix_id}.{ts}.".encode() + payload
        sig = base64.b64encode(hmac.new(raw, signed, hashlib.sha256).digest()).decode()
        return {
            "svix-id": svix_id,
            "svix-timestamp": str(ts),
            "svix-signature": f"v1,{sig}",
        }

    def test_unsigned_request_is_rejected(self):
        payload = json.dumps({"type": "email.delivered", "data": {"email_id": "x"}}).encode()
        with patch.dict(os.environ, {"RESEND_WEBHOOK_SECRET": ""}):
            r = self.client.post("/api/webhooks/resend", content=payload)
        self.assertEqual(r.status_code, 401)

    def test_bad_signature_is_rejected(self):
        payload = json.dumps({"type": "email.delivered", "data": {"email_id": "x"}}).encode()
        with patch.dict(os.environ, {"RESEND_WEBHOOK_SECRET": "whsec_" + base64.b64encode(b"secret").decode()}):
            r = self.client.post(
                "/api/webhooks/resend",
                content=payload,
                headers={
                    "svix-id": "msg_1",
                    "svix-timestamp": str(int(time.time())),
                    "svix-signature": "v1,deadbeef",
                },
            )
        self.assertEqual(r.status_code, 401)

    def test_valid_signature_updates_delivery_status(self):
        from email_delivery import EmailDelivery
        from models import User

        secret = "whsec_" + base64.b64encode(b"webhook-secret-key-1").decode()
        SessionLocal = self.Session

        # Seed a user + accepted delivery row.
        db = SessionLocal()
        try:
            from models import Business
            b = Business(name="WH Co", language="en", base_currency="USD")
            db.add(b)
            db.flush()
            user = User(email="wh-" + uuid.uuid4().hex + "@example.com", password_hash="x", business_id=b.id)
            db.add(user)
            db.commit()
            row = EmailDelivery(
                user_id=user.id,
                email_type="welcome",
                status="accepted",
                provider="resend",
                provider_message_id="msg_wh_1",
            )
            db.add(row)
            db.commit()
            row_id = row.id
        finally:
            db.close()

        payload = json.dumps({
            "type": "email.delivered",
            "data": {"email_id": "msg_wh_1"},
        }).encode()
        headers = self._sign(payload, secret)
        with patch.dict(os.environ, {"RESEND_WEBHOOK_SECRET": secret}):
            r = self.client.post("/api/webhooks/resend", content=payload, headers=headers)
        self.assertEqual(r.status_code, 200, r.text)

        db = SessionLocal()
        try:
            row = db.query(EmailDelivery).filter(EmailDelivery.id == row_id).first()
            self.assertEqual(row.status, "delivered")
        finally:
            db.close()

        # Replaying the same event is harmless.
        with patch.dict(os.environ, {"RESEND_WEBHOOK_SECRET": secret}):
            r2 = self.client.post("/api/webhooks/resend", content=payload, headers=headers)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.json()["action"], "duplicate")

    def test_signature_helper_accepts_multiple_candidates(self):
        import resend_webhook

        secret = "whsec_" + base64.b64encode(b"key-two-x").decode()
        payload = b'{"type":"email.sent"}'
        ts = int(time.time())
        raw = base64.b64decode(secret.replace("whsec_", ""))
        signed = f"msg_9.{ts}.".encode() + payload
        sig = base64.b64encode(hmac.new(raw, signed, hashlib.sha256).digest()).decode()

        with patch.dict(os.environ, {"RESEND_WEBHOOK_SECRET": secret}):
            ok = resend_webhook.verify_signature(
                payload, "msg_9", str(ts), f"v1,AAAA v1,{sig}"
            )
            self.assertTrue(ok)

            stale = resend_webhook.verify_signature(
                payload, "msg_9", str(ts - 3600), f"v1,{sig}"
            )
            self.assertFalse(stale)

    def test_oversized_unauthenticated_webhook_body_rejected(self):
        from resend_webhook import MAX_WEBHOOK_BODY_BYTES
        with patch("resend_webhook.handle_event") as handler:
            r=self.client.post("/api/webhooks/resend",content=b"x"*(MAX_WEBHOOK_BODY_BYTES+1))
        self.assertEqual(r.status_code,413)
        handler.assert_not_called()

    def test_wrong_signature_version_and_transient_storage_failure(self):
        secret="whsec_"+base64.b64encode(b"mock-secret-key").decode()
        payload=json.dumps({"type":"email.sent","data":{"email_id":"fixture"}}).encode()
        headers=self._sign(payload,secret,svix_id="fixture-wrong-version")
        headers["svix-signature"]=headers["svix-signature"].replace("v1,","v9,")
        with patch.dict(os.environ,{"RESEND_WEBHOOK_SECRET":secret}):
            self.assertEqual(self.client.post("/api/webhooks/resend",content=payload,headers=headers).status_code,401)
            with patch("resend_webhook.handle_event", return_value="error"):
                self.assertEqual(self.client.post("/api/webhooks/resend",content=payload,headers=self._sign(payload,secret,svix_id="fixture-transient")).status_code,503)

    def test_early_and_out_of_order_receipts_are_reconciled_without_downgrade(self):
        from email_delivery import EmailDelivery, EmailDeliveryEvent
        from email_service import _finish
        from resend_service import SendResult
        from models import User, Business
        secret="whsec_"+base64.b64encode(b"mock-secret-key").decode()
        provider_id="fixture-"+uuid.uuid4().hex
        def emit(event_type):
            payload=json.dumps({"type":event_type,"data":{"email_id":provider_id,"to":["private@example.com"]}}).encode()
            with patch.dict(os.environ,{"RESEND_WEBHOOK_SECRET":secret}):
                return self.client.post("/api/webhooks/resend",content=payload,headers=self._sign(payload,secret,svix_id="event-"+uuid.uuid4().hex))
        early=emit("email.delivered")
        self.assertEqual(early.json()["action"],"unknown_message")
        db=self.Session()
        try:
            business=Business(name="WH early",language="en",base_currency="USD")
            db.add(business);db.flush()
            user=User(email="wh-early-"+uuid.uuid4().hex+"@example.com",password_hash="x",business_id=business.id)
            db.add(user);db.flush()
            row=EmailDelivery(user_id=user.id,email_type="welcome",status="pending",provider="resend")
            db.add(row);db.commit();row_id=row.id
            _finish(db,row,SendResult(ok=True,email_id=provider_id))
            self.assertEqual(db.get(EmailDelivery,row_id).status,"delivered")
        finally: db.close()
        self.assertEqual(emit("email.sent").json()["action"],"unchanged")
        self.assertEqual(emit("email.delivery_delayed").json()["action"],"unchanged")
        self.assertEqual(emit("email.complained").json()["action"],"updated")
        self.assertEqual(emit("email.delivered").json()["action"],"unchanged")
        db=self.Session()
        try:
            self.assertEqual(db.get(EmailDelivery,row_id).status,"complained")
            events=db.query(EmailDeliveryEvent).filter_by(provider_message_id=provider_id).all()
            self.assertEqual(len(events),5)
            self.assertTrue(all(e.delivery_id==row_id for e in events))
            self.assertNotIn("to", EmailDeliveryEvent.__table__.columns.keys())
        finally: db.close()


if __name__ == "__main__":
    unittest.main()
