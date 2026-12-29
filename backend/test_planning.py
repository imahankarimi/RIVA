"""Planning API integration tests with an isolated, in-memory database."""
import os
import unittest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

os.environ.setdefault("JWT_SECRET_KEY", "x" * 40)
os.environ.setdefault("OPENAI_API_KEY", "sk-test-placeholder")

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient
from database import Base, get_db
from main import app
from models import Account, Business, BusinessMember, JournalEntry, JournalLine, User
from auth import get_current_user


class PlanningTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine, autoflush=False)
        self.today = datetime.now(timezone.utc).date()
        with self.sessions() as db:
            self.business = str(uuid4()); self.other = str(uuid4())
            self.owner = str(uuid4()); self.viewer = str(uuid4()); self.stranger = str(uuid4())
            db.add_all([Business(id=self.business, name="Planning", base_currency="USD"), Business(id=self.other, name="Other", base_currency="IRR")]); db.flush()
            db.add_all([User(id=uid, email=f"{uid}@example.com", password_hash="unused", business_id=bid) for uid,bid in [(self.owner,self.business),(self.viewer,self.business),(self.stranger,self.other)]]); db.flush()
            db.add_all([BusinessMember(user_id=self.owner,business_id=self.business,role="owner"), BusinessMember(user_id=self.viewer,business_id=self.business,role="viewer"), BusinessMember(user_id=self.stranger,business_id=self.other,role="owner")]); db.flush()
            self.expense = str(uuid4()); self.cash = str(uuid4()); self.foreign_account = str(uuid4()); self.revenue = str(uuid4())
            db.add_all([Account(id=aid, business_id=bid, name=name, account_type=typ) for aid,bid,name,typ in [(self.expense,self.business,"Rent","expense"),(self.cash,self.business,"Cash","asset"),(self.foreign_account,self.other,"Rent","expense"),(self.revenue,self.business,"Sales","revenue")]]); db.commit()
        self.actor = self.owner
        def get_session():
            with self.sessions() as db:
                yield db
        def get_user():
            with self.sessions() as db:
                return db.get(User,self.actor)
        app.dependency_overrides[get_db] = get_session
        app.dependency_overrides[get_current_user] = get_user
        self.client = TestClient(app)
        self.base = f"/api/businesses/{self.business}/planning"

    def tearDown(self):
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)
        self.client.close()
        self.engine.dispose()

    def _create(self, kind, body):
        response = self.client.post(f"{self.base}/{kind}",json=body)
        self.assertEqual(response.status_code,201,response.text)
        return response.json()["id"]

    def _get(self, kind, params=None):
        response = self.client.get(f"{self.base}/{kind}", params=params)
        self.assertEqual(response.status_code,200,response.text)
        self.assertEqual(response.headers["cache-control"],"private, no-store")
        return response.json()

    def _post_ledger(self, day, debit_account, credit_account, amount):
        with self.sessions() as db:
            entry = JournalEntry(business_id=self.business,description="posted",currency="USD",transaction_date=datetime.combine(day,datetime.min.time()))
            db.add(entry); db.flush()
            db.add_all([JournalLine(journal_entry_id=entry.id,account_id=debit_account,debit=Decimal(amount),credit=0), JournalLine(journal_entry_id=entry.id,account_id=credit_account,debit=0,credit=Decimal(amount))]); db.commit()

    def test_budget_period_net_expenses_and_isolation(self):
        start = self.today-timedelta(days=5); end = self.today+timedelta(days=5)
        body={"name":"Rent plan","account_id":self.expense,"start_date":start.isoformat(),"end_date":end.isoformat(),"limit_amount":"100.25"}
        record=self._create("budgets",body)
        self._post_ledger(start,self.expense,self.cash,"95.75")
        self._post_ledger(self.today,self.cash,self.expense,"5.25")
        self._post_ledger(self.today,self.cash,self.revenue,"250.00")
        self._post_ledger(start-timedelta(days=1),self.expense,self.cash,"500")
        self._post_ledger(self.today+timedelta(days=1),self.expense,self.cash,"999")
        data=self._get("budgets",{"start":str(start),"end":str(end)})
        self.assertEqual(Decimal(data["summary"]["spent"]),Decimal("90.50"))
        self.assertEqual(Decimal(data["summary"]["remaining"]),Decimal("9.75"))
        self.assertEqual(Decimal(data["summary"]["income"]),Decimal("250"))
        self.assertEqual(Decimal(data["series"][-1]["spent"]),Decimal("90.50"))
        self.assertEqual(self.client.post(f"{self.base}/budgets",json=body).status_code,409)
        self.assertEqual(self.client.post(f"{self.base}/budgets",json={**body,"account_id":self.foreign_account}).status_code,422)
        self.assertEqual(self.client.post(f"{self.base}/budgets",json={**body,"account_id":self.cash}).status_code,422)
        self.assertEqual(self.client.get(f"{self.base}/budgets",params={"start":str(end),"end":str(start)}).status_code,422)
        self.actor=self.viewer
        self.assertFalse(self._get("budgets")["can_write"])
        self.assertEqual(self.client.delete(f"{self.base}/budgets/{record}?revision=1").status_code,403)
        self.actor=self.stranger
        self.assertEqual(self.client.get(f"{self.base}/budgets").status_code,404)
        self.actor=self.owner
        self.assertEqual(self.client.put(f"{self.base}/budgets/{record}",json={**body,"limit_amount":"75","revision":1}).status_code,200)
        self.assertEqual(self.client.put(f"{self.base}/budgets/{record}",json={**body,"revision":1}).status_code,409)
        self.assertEqual(self.client.delete(f"{self.base}/budgets/{record}?revision=2").status_code,204)
        self.assertEqual(self._get("budgets",{"start":str(start),"end":str(end)})["items"],[])

    def test_goals_activity_and_rollback(self):
        body={"name":"Reserve","category":"emergency","description":"Cash buffer","start_date":str(self.today),"target_date":str(self.today+timedelta(days=100)),"target_amount":"1000.00","starting_amount":"100.25","milestones":["250","500"]}
        record=self._create("goals",body); path=f"{self.base}/goals/{record}/events"
        event={"id":str(uuid4()),"date":str(self.today),"amount":"900.00","note":"Deposit"}
        self.assertEqual(self.client.post(path,json=event).status_code,201)
        self.assertEqual(self.client.post(path,json=event).status_code,201)
        goal=self._get("goals")["items"][0]
        self.assertTrue(goal["complete"]); self.assertEqual(len(goal["events"]),1)
        self.assertEqual(Decimal(goal["balance"]),Decimal("1000.25"))
        self.assertEqual(self.client.post(path,json={**event,"id":str(uuid4()),"amount":"-1000.26"}).status_code,422)
        withdrawal={**event,"id":str(uuid4()),"amount":"-500"}
        self.assertEqual(self.client.post(path,json=withdrawal).status_code,201)
        goal=self._get("goals")["items"][0]
        self.assertFalse(goal["complete"]); self.assertEqual(Decimal(goal["remaining"]),Decimal("499.75"))
        self.assertEqual(self.client.delete(f"{path}/{event['id']}?revision={goal['revision']}").status_code,422)
        self.assertEqual(self.client.delete(f"{path}/{withdrawal['id']}?revision={goal['revision']}").status_code,204)
        self.assertTrue(self._get("goals")["items"][0]["complete"])
        with self.sessions() as db:
            self.assertEqual(db.query(JournalEntry).count(),0)

    def test_debt_payments_and_membership(self):
        body={"name":"Loan","creditor":"Bank","category":"business","principal":"1000","starting_balance":"800.25","start_date":str(self.today),"interest_rate":"5.25","minimum_payment":"100","frequency":"monthly","due_date":str(self.today)}
        record=self._create("debts",body); path=f"{self.base}/debts/{record}/events"
        payment={"id":str(uuid4()),"date":str(self.today),"principal_amount":"80.25","interest_amount":"19.75","note":"Statement"}
        self.assertEqual(self.client.post(path,json=payment).status_code,201)
        self.assertEqual(self.client.post(path,json=payment).status_code,201)
        debt=self._get("debts")["items"][0]
        self.assertEqual(Decimal(debt["balance"]),Decimal("720")); self.assertEqual(Decimal(debt["interest_paid"]),Decimal("19.75"))
        self.assertEqual(self.client.post(path,json={**payment,"id":str(uuid4()),"principal_amount":"720.01"}).status_code,422)
        self.assertEqual(self.client.post(path,json={**payment,"id":str(uuid4()),"principal_amount":"720"}).status_code,201)
        self.assertTrue(self._get("debts")["items"][0]["complete"])
        self.actor=self.viewer; self.assertEqual(self.client.post(path,json=payment).status_code,403)
        self.actor=self.stranger; self.assertEqual(self.client.post(path,json=payment).status_code,404)
        member=self.client.get("/api/membership").json()
        self.assertEqual(member["email"],f"{self.stranger}@example.com"); self.assertFalse(member["billing_configured"]); self.assertIsNone(member["plan"])
        with self.sessions() as db:
            self.assertEqual(db.query(JournalEntry).count(),0)

if __name__ == "__main__":
    unittest.main()
