"""Pure, reusable RIVA transactional email renderers (no provider I/O).

Welcome stays on its existing published Resend template ID; the replacement
HTML lives in emails/riva-welcome.html. The renderers below supply HTML and
plain text for verification/reset and prepare billing/security copy without
inventing or triggering any business events.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from html import escape
import os
import re
from urllib.parse import urlencode, urlsplit, urlunsplit

SITE_URL = "https://theriva.ir"
APP_URL = "https://app.theriva.ir"
LOGO_URL = SITE_URL + "/brand/riva-email-logo-dark.png"


@dataclass(frozen=True)
class RenderedEmail:
    subject: str
    preheader: str
    text: str
    html: str


def trusted_origin(base_url: str) -> str:
    """Only a canonical RIVA origin (or explicit development loopback).

    Never derive mail links from request Host or user input. An invalid
    deployment setting is a configuration error, not a link to send.
    """
    if not isinstance(base_url, str) or not base_url or any(c.isspace() for c in base_url):
        raise ValueError("invalid_email_origin")
    p = urlsplit(base_url)
    if p.username or p.password or p.query or p.fragment or p.path not in ("", "/"):
        raise ValueError("invalid_email_origin")
    try:
        port = p.port
    except ValueError:
        raise ValueError("invalid_email_origin") from None
    if p.scheme == "https" and p.hostname in {"theriva.ir", "app.theriva.ir"} and port in (None, 443):
        return f"https://{p.hostname}"
    development = os.getenv("DEVELOPMENT", "false").lower() == "true"
    if development and p.scheme == "http" and p.hostname in {"localhost", "127.0.0.1", "::1"} and port in {3000, 3001, 3002}:
        return urlunsplit((p.scheme, p.netloc, "", "", ""))
    raise ValueError("invalid_email_origin")


def auth_link(base_url: str, action: str, token: str) -> str:
    if action not in {"verify-email", "reset-password"} or not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", token or ""):
        raise ValueError("invalid_email_token_or_action")
    return f"{trusted_origin(base_url)}/{action}?{urlencode({'token': token})}"


def _required(value: str) -> str:
    """Callers must supply actual event data, not sample prices or dates."""
    if not isinstance(value, str) or not value.strip() or len(value) > 400:
        raise ValueError("missing_email_event_detail")
    return value.strip()


# Email clients do not import application CSS or reliably honor custom fonts,
# media queries, or dark-scheme metadata. Give every critical layout cell its
# own paired inline colors and retain supported dark overlays as enhancements.
_HEAD = """
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<style>
html,body{margin:0!important;padding:0!important;width:100%!important} body{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt} img{border:0;outline:none;text-decoration:none;display:block;-ms-interpolation-mode:bicubic}
@media screen and (max-width:620px){.email-pad{padding-left:24px!important;padding-right:24px!important}.email-title{font-size:30px!important;line-height:38px!important}.email-logo{width:176px!important;height:auto!important}}
</style>
<style>
@media (prefers-color-scheme: dark){
.dm-page{background-color:#0A0F15!important;color:#F7F7F3!important}.dm-navy{background-color:#101C2C!important;color:#F7F7F3!important}
.dm-warm{background-color:#0D141C!important;color:#F7F7F3!important}.dm-card{background-color:#111923!important;color:#C2CCD6!important}
.dm-title{color:#F7F7F3!important}.dm-body{color:#C2CCD6!important}.dm-label{color:#A9BAC8!important}.dm-link{color:#C2CCD6!important}
.dm-cta{background-color:#F7F7F3!important;color:#101C2C!important;border-color:#A9BAC8!important}.dm-divider{border-color:#3A4C5E!important}
}
</style>
<style>
[data-ogsc] .dm-page,[data-ogsb] .dm-page{background-color:#0A0F15!important;color:#F7F7F3!important}
[data-ogsc] .dm-navy,[data-ogsb] .dm-navy{background-color:#101C2C!important;color:#F7F7F3!important}
[data-ogsc] .dm-warm,[data-ogsb] .dm-warm{background-color:#0D141C!important;color:#F7F7F3!important}
[data-ogsc] .dm-card,[data-ogsb] .dm-card{background-color:#111923!important;color:#C2CCD6!important}
[data-ogsc] .dm-title{color:#F7F7F3!important}[data-ogsc] .dm-body{color:#C2CCD6!important}[data-ogsc] .dm-label{color:#A9BAC8!important}[data-ogsc] .dm-link{color:#C2CCD6!important}
[data-ogsc] .dm-cta,[data-ogsb] .dm-cta{background-color:#F7F7F3!important;color:#101C2C!important;border-color:#A9BAC8!important}
[data-ogsc] .dm-divider{border-color:#3A4C5E!important}
</style>
<style>a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}</style>
"""


def _shell(*, subject: str, preheader: str, label: str, title: str, body: list[str],
           cta: str, url: str, note: str, language: str = "en") -> RenderedEmail:
    fa = language == "fa"
    lang, direction = ("fa", "rtl") if fa else ("en", "ltr")
    brand = "هوش مالی برای کسب‌وکارها" if fa else "AI-powered Financial Intelligence OS"
    tagline = "کسب‌وکار شما، به‌درستی درک شده." if fa else "Your business. Understood."
    copyright_text = f"© {datetime.now(timezone.utc).year} RIVA"
    if fa:
        copyright_text += " — تمامی حقوق محفوظ است."
        alternative = "اگر دکمه باز نمی‌شود، از این پیوند استفاده کنید:"
        footer = "این یک پیام عملیاتی از ریوا است."
    else:
        copyright_text += " · All rights reserved."
        alternative = "If the button does not open, use this link:"
        footer = "This is a transactional message from RIVA."
    body_html = "".join(f'<p class="dm-body" style="margin:0 0 16px;font:15px/26px Arial,Helvetica,sans-serif;color:#3F4A56;">{escape(line)}</p>' for line in body)
    # The official artwork is composited, unmodified and proportion-preserving,
    # over its intended navy backing to avoid invisible transparent marks.
    html = f'''<!DOCTYPE html>
<html lang="{lang}" dir="{direction}"><head>{_HEAD}<title>{escape(subject)}</title></head>
<body class="dm-page" bgcolor="#E9E7DF" style="margin:0;padding:0;background-color:#E9E7DF;color:#10131A;">
<div style="display:none!important;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;">{escape(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#E9E7DF" class="dm-page" style="background-color:#E9E7DF;color:#10131A;"><tr bgcolor="#E9E7DF" class="dm-page" style="background-color:#E9E7DF;color:#10131A;"><td align="center" bgcolor="#E9E7DF" class="dm-page" style="padding:28px 8px;background-color:#E9E7DF;color:#10131A;">
<!--[if mso]><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFFFF" class="dm-card" style="width:100%;max-width:600px;background-color:#FFFFFF;color:#10131A;">
<tr bgcolor="#101C2C" class="dm-navy" style="background-color:#101C2C;color:#F7F7F3;"><td align="center" bgcolor="#101C2C" class="dm-navy email-pad" style="padding:38px 44px;background-color:#101C2C;color:#F7F7F3;border-top:2px solid #71879B;">
<a href="{SITE_URL}" style="display:inline-block;text-decoration:none;" target="_blank"><img class="email-logo" src="{LOGO_URL}" width="212" height="53" alt="RIVA" style="display:block;width:212px;max-width:100%;height:auto;margin:0 auto;"></a>
<p style="margin:20px 0 0;font:11px/18px Arial,Helvetica,sans-serif;letter-spacing:{'0' if fa else '1.8px'};color:#A9BAC8;">{escape(brand)}</p>
</td></tr>
<tr bgcolor="#F7F7F3" class="dm-warm" style="background-color:#F7F7F3;color:#101C2C;"><td bgcolor="#F7F7F3" class="dm-warm email-pad" style="padding:44px 48px;background-color:#F7F7F3;color:#101C2C;">
<p class="dm-label" style="margin:0 0 14px;font:bold 11px/18px Arial,Helvetica,sans-serif;letter-spacing:{'0' if fa else '1.6px'};color:#52687A;">{escape(label)}</p>
<h1 class="email-title dm-title" style="margin:0 0 24px;font:normal 37px/46px {'Arial,Helvetica,sans-serif' if fa else "Georgia,'Times New Roman',serif"};color:#101C2C;">{escape(title)}</h1>
{body_html}
<table role="presentation" cellspacing="0" cellpadding="0" border="0" bgcolor="#101C2C" class="dm-cta" style="background-color:#101C2C;color:#F7F7F3;margin:24px 0 22px;"><tr bgcolor="#101C2C" class="dm-cta" style="background-color:#101C2C;color:#F7F7F3;"><td align="center" bgcolor="#101C2C" class="dm-cta" style="background-color:#101C2C;color:#F7F7F3;border:1px solid #71879B;border-radius:4px;mso-padding-alt:16px 30px;"><a href="{escape(url,quote=True)}" class="dm-cta" target="_blank" style="display:inline-block;padding:16px 30px;background-color:#101C2C;color:#F7F7F3;border-radius:4px;text-decoration:none;font:bold 14px/20px Arial,Helvetica,sans-serif;">{escape(cta)}</a></td></tr></table>
<p class="dm-body" style="margin:0 0 6px;font:13px/21px Arial,Helvetica,sans-serif;color:#5C6774;">{escape(alternative)}</p>
<p style="margin:0;word-break:break-all;overflow-wrap:anywhere;font:13px/21px Arial,Helvetica,sans-serif;" dir="ltr"><a href="{escape(url,quote=True)}" class="dm-link" style="color:#52687A;text-decoration:underline;">{escape(url)}</a></p>
</td></tr>
<tr bgcolor="#FFFFFF" class="dm-card" style="background-color:#FFFFFF;color:#10131A;"><td bgcolor="#FFFFFF" class="dm-card email-pad dm-divider" style="padding:30px 48px;background-color:#FFFFFF;color:#10131A;border-top:1px solid #D8D5CA;">
<p class="dm-body" style="margin:0;font:14px/24px Arial,Helvetica,sans-serif;color:#3F4A56;">{escape(note)}</p>
</td></tr>
<tr bgcolor="#FFFFFF" class="dm-card" style="background-color:#FFFFFF;color:#10131A;"><td align="center" bgcolor="#FFFFFF" class="dm-card email-pad dm-divider" style="padding:25px 48px;background-color:#FFFFFF;color:#10131A;border-top:1px solid #D8D5CA;">
<p class="dm-label" style="margin:0 0 9px;font:italic 16px/24px {'Arial,Helvetica,sans-serif' if fa else 'Georgia,serif'};color:#52687A;">{escape(tagline)}</p>
<p class="dm-body" style="margin:0 0 8px;font:12px/20px Arial,Helvetica,sans-serif;color:#5C6774;">{escape(footer)} <a href="{SITE_URL}" class="dm-link" style="color:#52687A;text-decoration:underline;">theriva.ir</a></p>
<p class="dm-body" style="margin:0;font:11px/18px Arial,Helvetica,sans-serif;color:#5C6774;">{escape(copyright_text)}</p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>'''
    text = "\n\n".join([title, *body, f"{cta}: {url}", note, brand, tagline, SITE_URL, copyright_text])
    return RenderedEmail(subject=subject, preheader=preheader, text=text, html=html)


def verification_email(base_url: str, token: str, language: str = "en") -> RenderedEmail:
    url = auth_link(base_url, "verify-email", token)
    if language == "fa":
        return _shell(subject="تأیید حساب ریوا", preheader="نشانی ایمیل حساب ریوا را تأیید کنید.", label="امنیت حساب", title="ایمیل خود را تأیید کنید.", body=["به ریوا خوش آمدید. برای تأیید نشانی ایمیل حساب خود، دکمه زیر را انتخاب کنید."], cta="تأیید ایمیل", url=url, note="این پیوند تا ۲۴ ساعت معتبر است. اگر حسابی در ریوا ایجاد نکرده‌اید، این پیام را نادیده بگیرید.", language=language)
    return _shell(subject="Verify your RIVA account", preheader="Confirm your email address to secure your RIVA account.", label="ACCOUNT SECURITY", title="Verify your email.", body=["Welcome to RIVA. Confirm your email address to verify the identity associated with your account."], cta="Verify email", url=url, note="This link expires in 24 hours. If you did not create a RIVA account, you can safely ignore this email.")


def password_reset_email(base_url: str, token: str, language: str = "en") -> RenderedEmail:
    url = auth_link(base_url, "reset-password", token)
    if language == "fa":
        return _shell(subject="بازنشانی رمز عبور ریوا", preheader="درخواست بازنشانی رمز عبور حساب ریوا.", label="امنیت حساب", title="رمز عبور خود را بازنشانی کنید.", body=["برای حساب ریوا درخواست بازنشانی رمز عبور ثبت شده است. برای انتخاب رمز عبور جدید از پیوند زیر استفاده کنید."], cta="بازنشانی رمز عبور", url=url, note="این پیوند تا ۲ ساعت معتبر است. اگر شما این درخواست را ثبت نکرده‌اید، پیام را نادیده بگیرید. رمز عبور بدون اقدام شما تغییر نمی‌کند.", language=language)
    return _shell(subject="Reset your RIVA password", preheader="Use your secure, time-limited password reset link.", label="ACCOUNT SECURITY", title="Reset your password.", body=["A password reset was requested for your RIVA account. Use the link below to choose a new password."], cta="Reset password", url=url, note="This link expires in 2 hours. If you did not request a reset, ignore this email. Your password will not change unless you complete the reset.")


# Dormant render-only templates: callers must provide verified event details.
# Do NOT wire them to signup, membership views, demo or heuristic events.
def payment_confirmation(base_url: str, *, amount_label: str, reference: str, paid_at: str, language: str = "en") -> RenderedEmail:
    amount_label, reference, paid_at = map(_required, (amount_label, reference, paid_at))
    url = trusted_origin(base_url) + "/subscriptions"
    if language == "fa":
        return _shell(subject="تأیید پرداخت ریوا", preheader="پرداخت ثبت‌شده حساب ریوا تأیید شد.", label="پرداخت", title="پرداخت شما تأیید شد.", body=[f"مبلغ: {amount_label}", f"شناسه پیگیری: {reference}", f"زمان پرداخت: {paid_at}"], cta="مشاهده حساب", url=url, note="جزئیات پرداخت در حساب کاربری شما قرار دارد. هیچ اطلاعات کارت بانکی در این پیام نمایش داده نمی‌شود.", language=language)
    return _shell(subject="Your RIVA payment is confirmed", preheader="Your verified RIVA payment has been recorded.", label="PAYMENT", title="Payment confirmed.", body=[f"Amount: {amount_label}", f"Reference: {reference}", f"Paid on: {paid_at}"], cta="View your account", url=url, note="This message does not contain card information. Review your account for payment details.")


def payment_failure(base_url: str, *, reference: str, occurred_at: str, language: str = "en") -> RenderedEmail:
    reference, occurred_at = map(_required, (reference, occurred_at))
    url = trusted_origin(base_url) + "/subscriptions"
    if language == "fa":
        return _shell(subject="پرداخت ریوا انجام نشد", preheader="وضعیت پرداخت حساب ریوا نیاز به بررسی دارد.", label="پرداخت", title="پرداخت کامل نشد.", body=[f"شناسه پیگیری: {reference}", f"زمان رویداد: {occurred_at}"], cta="بررسی وضعیت حساب", url=url, note="برای بررسی وضعیت، مستقیماً وارد حساب ریوا شوید. اطلاعات کارت یا رمز عبور را از طریق ایمیل ارسال نکنید.", language=language)
    return _shell(subject="Your RIVA payment could not be completed", preheader="Review the status of your payment in your account.", label="PAYMENT", title="Payment needs attention.", body=[f"Reference: {reference}", f"Event time: {occurred_at}"], cta="Review your account", url=url, note="Open RIVA to review the payment status. Never send card details or passwords by email.")


def subscription_renewal(base_url: str, *, plan_name: str, renewal_date: str, language: str = "en") -> RenderedEmail:
    plan_name, renewal_date = map(_required, (plan_name, renewal_date))
    url = trusted_origin(base_url) + "/subscriptions"
    if language == "fa":
        return _shell(subject="اطلاع‌رسانی تمدید اشتراک ریوا", preheader="زمان تمدید اشتراک ثبت‌شده خود را بررسی کنید.", label="اشتراک", title="اطلاعات تمدید اشتراک.", body=[f"طرح: {plan_name}", f"تاریخ تمدید: {renewal_date}"], cta="مشاهده اشتراک", url=url, note="برای وضعیت فعلی، جزئیات اشتراک را در حساب ریوا بررسی کنید.", language=language)
    return _shell(subject="Your RIVA subscription renewal", preheader="Review the recorded renewal date for your subscription.", label="SUBSCRIPTION", title="Subscription renewal.", body=[f"Plan: {plan_name}", f"Renewal date: {renewal_date}"], cta="View subscription", url=url, note="Review your account for the current subscription status.")


def security_alert(base_url: str, *, event_summary: str, occurred_at: str, language: str = "en") -> RenderedEmail:
    event_summary, occurred_at = map(_required, (event_summary, occurred_at))
    url = trusted_origin(base_url) + "/settings"
    if language == "fa":
        return _shell(subject="هشدار امنیتی ریوا", preheader="یک رویداد امنیتی حساب ریوا ثبت شد.", label="امنیت حساب", title="رویداد امنیتی حساب.", body=[event_summary, f"زمان رویداد: {occurred_at}"], cta="بررسی حساب", url=url, note="اگر این رویداد را نمی‌شناسید، وارد ریوا شوید و تنظیمات امنیتی خود را بررسی کنید. رمز عبور خود را برای کسی ارسال نکنید.", language=language)
    return _shell(subject="RIVA account security alert", preheader="Review a verified security event on your RIVA account.", label="ACCOUNT SECURITY", title="Account security notice.", body=[event_summary, f"Event time: {occurred_at}"], cta="Review your account", url=url, note="If you do not recognize this activity, open RIVA directly and review your account security. Never share your password.")
