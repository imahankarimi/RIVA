"""Offline email HTML/link/contrast regression tests; not client emulation."""
from html.parser import HTMLParser
from pathlib import Path
import struct
import unittest
from unittest.mock import patch

from email_templates import (
    APP_URL, auth_link, trusted_origin, verification_email, password_reset_email,
    payment_confirmation, payment_failure, subscription_renewal, security_alert,
)

ROOT = Path(__file__).resolve().parents[1]
TOKEN = "fixture-not-a-real-token_4"


class Document(HTMLParser):
    def __init__(self, value):
        super().__init__()
        self.tags = []
        self.feed(value)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def get(self, tag):
        return [attrs for name, attrs in self.tags if name == tag]


def _contrast(a, b):
    def lum(h):
        rgb = [int(h[i:i+2],16)/255 for i in (0,2,4)]
        c = [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in rgb]
        return sum(x*y for x,y in zip(c,(.2126,.7152,.0722)))
    l1,l2=sorted((lum(a),lum(b)),reverse=True)
    return (l1+.05)/(l2+.05)


class TemplateTests(unittest.TestCase):
    def assert_hardened(self, value):
        doc = Document(value)
        schemes = {m.get("name"): m.get("content") for m in doc.get("meta")}
        self.assertEqual(schemes["color-scheme"], "light only")
        self.assertEqual(schemes["supported-color-schemes"], "light only")
        for name in ("table", "tr", "td"):
            for attrs in doc.get(name):
                self.assertIn("bgcolor", attrs, attrs)
                self.assertIn("background-color:",attrs.get("style", ""), attrs)
        self.assertTrue(doc.get("img"))
        for attrs in doc.get("img"):
            self.assertIn(attrs["src"], ("https://theriva.ir/brand/riva-email-logo-dark.png", "https://theriva.ir/brand/riva-email-logo-light.png"))
            self.assertEqual(attrs.get("alt"), "RIVA")
        self.assertNotIn("u + #body a { color: inherit", value)
        self.assertNotIn("dm-logo-light", value)
        self.assertNotIn("dm-logo-dark", value)
        self.assertLess(len(value.encode()), 70_000)
        # Avoid Gmail's documented 16,384 combined head-style-character cap.
        import re
        self.assertLess(sum(len(s) for s in re.findall(r'<style>(.*?)</style>', value, re.S)), 16_384)
        cta = [a for a in doc.get("a") if a.get("class") in {"dm-cta","dm-btn-link"}]
        self.assertEqual(len(cta), 1)
        self.assertIn("background-color:#101C2C", cta[0]["style"])
        self.assertIn("color:#F7F7F3", cta[0]["style"])
        self.assertTrue(cta[0]["href"].startswith("https://"))

    def test_existing_welcome_keeps_layout_copy_and_logo(self):
        value = (ROOT / "emails/riva-welcome.html").read_text()
        self.assert_hardened(value)
        for copy in ("See beyond the numbers.", "What that means", "Understand your position", "Find what matters", "Decide with confidence", "OPEN RIVA", "Your business. Understood."):
            self.assertIn(copy, value)
        self.assertIn('href="https://app.theriva.ir"', value)
        self.assertIn('max-width:600px', value)

    def test_opaque_logo_assets_preserve_official_dimensions(self):
        for suffix in ("dark", "light"):
            p = ROOT / "frontend/public/brand" / f"riva-email-logo-{suffix}.png"
            source = ROOT / "RIVA-Brand-Assets/01-Primary-Logo" / suffix.title() / f"riva-logo-{suffix}.png"
            # Standard PNG header: width, height, bit depth, color type.
            width,height,depth,color = struct.unpack(">IIBB", p.read_bytes()[16:26])
            orig_dimensions = struct.unpack(">II", source.read_bytes()[16:24])
            self.assertEqual((width,height),orig_dimensions)
            self.assertEqual(width,4*height)
            self.assertEqual((depth,color),(8,2))  # RGB, deliberately no alpha

    def test_auth_renderers_localized_and_with_text_alternative(self):
        for renderer, path, hours in ((verification_email,"verify-email",24),(password_reset_email,"reset-password",2)):
            for language in ("en", "fa"):
                email = renderer(APP_URL,TOKEN,language)
                self.assert_hardened(email.html)
                self.assertIn(f"{APP_URL}/{path}?token={TOKEN}",email.text)
                self.assertIn(f"{APP_URL}/{path}?token={TOKEN}",email.html)
                self.assertIn(email.preheader,email.html)
                self.assertIn(f'lang="{language}" dir="'+("rtl" if language=="fa" else "ltr")+'"',email.html)
                if language == "en": self.assertIn(f"{hours} hours",email.text)

    def test_billing_and_alert_render_only_fixture_data_safely(self):
        events = [
            payment_confirmation(APP_URL,amount_label="USD 10.00",reference="event-1",paid_at="2026-01-02"),
            payment_failure(APP_URL,reference="event-2",occurred_at="2026-01-03"),
            subscription_renewal(APP_URL,plan_name="<script>unsafe</script>",renewal_date="2026-01-04"),
            security_alert(APP_URL,event_summary="Password updated",occurred_at="2026-01-05"),
        ]
        for email in events: self.assert_hardened(email.html)
        self.assertIn("&lt;script&gt;unsafe&lt;/script&gt;",events[2].html)
        self.assertNotIn("<script>",events[2].html)
        with self.assertRaises(ValueError):
            payment_confirmation(APP_URL,amount_label="",reference="ref",paid_at="2026-01-02")
        with self.assertRaises(ValueError):
            security_alert(APP_URL,event_summary="",occurred_at="2026-01-02")

    def test_links_reject_untrusted_hosts_paths_and_tokens(self):
        for bad in ("https://app.theriva.ir.evil.test", "https://app.theriva.ir@evil.test", "https://app.theriva.ir:8443", "https://app.theriva.ir/?redirect=evil", "https://app.theriva.ir/a", "http://app.theriva.ir", "https://app.theriva.ir/\nX"):
            with self.subTest(bad=bad), self.assertRaises(ValueError): trusted_origin(bad)
        with self.assertRaises(ValueError): auth_link(APP_URL,"evil",TOKEN)
        with self.assertRaises(ValueError): auth_link(APP_URL,"verify-email",'x" onclick="evil')
        with patch.dict("os.environ", {"DEVELOPMENT":"false"}):
            with self.assertRaises(ValueError): trusted_origin("http://localhost:3000")
        with patch.dict("os.environ", {"DEVELOPMENT":"true"}):
            self.assertEqual(trusted_origin("http://localhost:3000/"),"http://localhost:3000")
        self.assertEqual(trusted_origin("https://theriva.ir/"),"https://theriva.ir")

    def test_key_light_dark_pairs_meet_wcag_normal_text_threshold(self):
        # Test specified pairs, not Gmail's proprietary transformed palette.
        for fg,bg in (("101C2C","F7F7F3"),("3F4A56","F7F7F3"),("52687A","F7F7F3"),("5C6774","FFFFFF"),("52687A","FFFFFF"),("F7F7F3","101C2C"),("A9BAC8","101C2C"),("C2CCD6","111923"),("F7F7F3","0D141C"),("A2B0BE","111923"),("101C2C","F7F7F3")):
            self.assertGreaterEqual(_contrast(fg,bg),4.5,(fg,bg))


if __name__ == "__main__":
    unittest.main()
