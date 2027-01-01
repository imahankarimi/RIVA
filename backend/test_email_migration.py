"""Exercise the incremental email migration against a disposable SQLite DB."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import unittest

import sqlalchemy as sa
from alembic.migration import MigrationContext
from alembic.operations import Operations

VERSIONS = Path(__file__).parent / "alembic/versions"


def migration(filename):
    spec = spec_from_file_location(filename, VERSIONS / filename)
    mod = module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class MigrationTests(unittest.TestCase):
    def test_existing_welcome_preserved_and_distinct_auth_events_supported(self):
        previous = migration("e1a4c7d9b220_add_email_deliveries.py")
        current = migration("f0a1e2d3c4b5_email_event_tracking.py")
        engine = sa.create_engine("sqlite://")
        with engine.begin() as conn:
            conn.execute(sa.text("CREATE TABLE users (id VARCHAR(36) PRIMARY KEY)"))
            conn.execute(sa.text("INSERT INTO users (id) VALUES ('fixture-user')"))
            context = MigrationContext.configure(conn)
            with Operations.context(context):
                previous.upgrade()
                conn.execute(sa.text("INSERT INTO email_deliveries (id,user_id,email_type,status,provider,created_at) VALUES ('existing','fixture-user','welcome','accepted','resend','2026-01-01')"))
                current.upgrade()
                self.assertEqual(conn.execute(sa.text("SELECT event_key FROM email_deliveries WHERE id='existing'")).scalar_one(),"account")
                for n in ("1","2"):
                    conn.execute(sa.text("INSERT INTO email_deliveries (id,user_id,email_type,event_key,status,provider,created_at) VALUES (:id,'fixture-user','verification',:event,'accepted','resend','2026-01-01')"),{"id":n,"event":"token-"+n})
                self.assertEqual(conn.execute(sa.text("SELECT COUNT(*) FROM email_deliveries")).scalar_one(),3)
                self.assertIn("email_delivery_events",sa.inspect(conn).get_table_names())
                with self.assertRaises(RuntimeError): current.downgrade()
                # Simulate explicit operator review of conflicting records.
                conn.execute(sa.text("DELETE FROM email_deliveries WHERE id='2'"))
                current.downgrade()
                self.assertNotIn("email_delivery_events",sa.inspect(conn).get_table_names())
                self.assertEqual(conn.execute(sa.text("SELECT COUNT(*) FROM email_deliveries")).scalar_one(),2)
        engine.dispose()
