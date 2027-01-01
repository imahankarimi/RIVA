"""Optional offline design preview. No Resend keys, calls, sends or external URLs.

Install WeasyPrint (and Pango/fontconfig dependencies) in a separate preview
virtual environment. This renderer is a generic CSS/PDF simulation, NOT a
Gmail/Outlook/Apple Mail engine or compatibility certification.
"""
from argparse import ArgumentParser
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from email_templates import (
    APP_URL, verification_email, password_reset_email, payment_confirmation,
    payment_failure, subscription_renewal, security_alert,
)


def local_assets():
    """Block all remote fetches. Map only the two exact local logo pairs."""
    from weasyprint.urls import URLFetcher
    assets = {}
    for kind in ("light", "dark"):
        assets[f"https://theriva.ir/brand/riva-email-logo-{kind}.png"] = ROOT / "frontend/public/brand" / f"riva-email-logo-{kind}.png"
        assets[f"https://raw.githubusercontent.com/imahankarimi/RIVA/main/RIVA-Brand-Assets/01-Primary-Logo/{kind.title()}/riva-logo-{kind}.png"] = ROOT / "RIVA-Brand-Assets/01-Primary-Logo" / kind.title() / f"riva-logo-{kind}.png"
    class LocalOnly(URLFetcher):
        def fetch(self, url, headers=None):
            if url not in assets:
                raise ValueError("Remote resource intentionally blocked in email preview")
            return super().fetch(assets[url].as_uri(), headers=headers)
    return LocalOnly(allowed_protocols=("file",), fail_on_errors=True)


def simulated_rules(value, width, dark=False):
    import tinycss2
    rules = []
    for stylesheet in re.findall(r"<style>(.*?)</style>", value, re.S | re.I):
        for rule in tinycss2.parse_stylesheet(stylesheet, skip_comments=True, skip_whitespace=True):
            if rule.type != "at-rule" or rule.lower_at_keyword != "media" or rule.content is None:
                continue
            query = tinycss2.serialize(rule.prelude).strip()
            if ("max-width:620px" in query.replace(" ", "") and width <= 620) or ("prefers-color-scheme:dark" in query.replace(" ", "") and dark):
                rules.append(tinycss2.serialize(rule.content))
    return "\n".join(rules)


def render(value, target, width, mode, height):
    from weasyprint import HTML, CSS
    if mode == "inline":
        value = re.sub(r"<style>.*?</style>", "", value, flags=re.S | re.I)
    else:
        # WeasyPrint does not present OS theme/viewport media features; apply
        # the corresponding author rules explicitly for a labeled simulation.
        css = simulated_rules(value, width, dark=mode == "dark")
        value = value.replace("</head>", f"<style>{css}</style></head>", 1)
    doc = HTML(string=value, url_fetcher=local_assets(), media_type="screen").render(stylesheets=[CSS(string=f"@page {{size:{width}px {height}px; margin:0}}")])
    if len(doc.pages) != 1:
        raise RuntimeError(f"Preview did not fit one page: {target}: {len(doc.pages)} pages")
    doc.write_pdf(target)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--baseline-welcome", type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    token="FIXTURE-NOT-A-VALID-TOKEN"
    items = {
        "welcome": (ROOT / "emails/riva-welcome.html").read_text(),
        "verify": verification_email(APP_URL,token).html,
        "reset": password_reset_email(APP_URL,token).html,
        "verify-fa": verification_email(APP_URL,token,"fa").html,
        "payment-confirmation": payment_confirmation(APP_URL,amount_label="FIXTURE USD 10.00",reference="FIXTURE-001",paid_at="2026-01-02").html,
        "payment-failure": payment_failure(APP_URL,reference="FIXTURE-002",occurred_at="2026-01-03").html,
        "renewal": subscription_renewal(APP_URL,plan_name="FIXTURE plan",renewal_date="2026-01-04").html,
        "security": security_alert(APP_URL,event_summary="FIXTURE account security event",occurred_at="2026-01-05").html,
    }
    if args.baseline_welcome:
        items["welcome-before"]=args.baseline_welcome.read_text()
    for name,value in items.items():
        for width in (375, 640):
            for mode in ("light","dark","inline"):
                height = 2700 if name.startswith("welcome") else 1500
                target=args.out / f"{name}-{width}-{mode}.pdf"
                render(value,target,width,mode,height)
                print(f"Rendered {target.name} (generic simulation, no network)")


if __name__ == "__main__":
    main()
