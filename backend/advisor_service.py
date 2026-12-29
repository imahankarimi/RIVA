"""Read-only ledger evidence and versioned, user-private Advisor decisions."""
from datetime import datetime, date, timezone
from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import Account, AdvisorWorkspace, JournalEntry, JournalLine


class PlanItem(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    id: UUID
    kind: Literal["goal", "action", "memory"]
    title: str = Field(min_length=1, max_length=300)
    due: date | None = None
    goal: UUID | None = None
    status: Literal["open", "active", "done"] = "open"
    metric: Literal["revenue", "expenses", "profit"] | None = None
    target: Decimal | None = Field(default=None, gt=0, max_digits=20, decimal_places=2)
    evidence: str | None = Field(default=None, max_length=90)


class Scenario(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=60)
    sales: int = Field(ge=-100, le=100)
    cost: int = Field(ge=-100, le=100)


class Workspace(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(default=0, ge=0, lt=2147483647)
    items: list[PlanItem] = Field(default_factory=list, max_length=250)
    dismissed: list[str] = Field(default_factory=list, max_length=100)
    alerts: bool = True
    scenarios: list[Scenario] = Field(default_factory=list, max_length=12)

    @model_validator(mode="after")
    def valid_links(self):
        if len(set(s.name for s in self.scenarios)) != len(self.scenarios):
            raise ValueError("Duplicate scenario name")
        goals = {item.id for item in self.items if item.kind == "goal"}
        if len(set(item.id for item in self.items)) != len(self.items):
            raise ValueError("Duplicate item")
        for item in self.items:
            if item.goal and (item.kind != "action" or item.goal not in goals):
                raise ValueError("Unknown goal")
            if (item.target is None) != (item.metric is None):
                raise ValueError("Target and metric must be supplied together")
        if any(len(key) > 90 for key in self.dismissed):
            raise ValueError("Invalid finding")
        return self


def save_workspace(db: Session, business_id: str, user_id: str, value: Workspace):
    """Compare and swap also protects two tabs racing to create revision one."""
    updated = value.model_copy(update={"revision": value.revision + 1})
    fields = dict(revision=updated.revision, payload=updated.model_dump_json())
    conflict = HTTPException(409, "Workspace changed. Reload before editing.")
    try:
        if not value.revision:
            db.add(AdvisorWorkspace(business_id=business_id, user_id=user_id, **fields))
        else:
            changed = db.query(AdvisorWorkspace).filter_by(
                business_id=business_id, user_id=user_id, revision=value.revision
            ).update(fields, synchronize_session=False)
            if not changed:
                db.rollback()
                raise conflict
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise conflict from exc
    return updated


def evidence(db: Session, business_id: str, user_id: str):
    """One bounded result set. Journal timestamps are naive UTC, as in posting."""
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    start = now.replace(year=now.year - 1, day=1, hour=0, minute=0, second=0, microsecond=0)
    stamp = JournalEntry.transaction_date
    month = sa.extract("year", stamp) * 100 + sa.extract("month", stamp)
    net = JournalLine.debit - JournalLine.credit
    count = sa.func.count(sa.distinct(JournalEntry.id))
    revenue = sa.func.sum(sa.case((Account.account_type == "revenue", -net), else_=0))
    expenses = sa.func.sum(sa.case((Account.account_type == "expense", net), else_=0))
    query = (db.query(month, count, revenue, expenses)
             .select_from(JournalEntry).join(JournalEntry.lines).join(JournalLine.account)
             .filter(JournalEntry.business_id == business_id, Account.business_id == business_id,
                     stamp >= start, stamp <= now)
             .group_by(month).order_by(month))
    months = []
    for key, entries, income, cost in query:
        year, number = divmod(int(key), 100)
        months.append(dict(period=f"{year}-{number:02}", entries=entries, revenue=str(income),
                           expenses=str(cost), profit=str(income - cost)))
    saved = db.get(AdvisorWorkspace, (business_id, user_id))
    return dict(as_of=now.isoformat() + "Z", months=months,
                workspace=Workspace.model_validate_json(saved.payload) if saved else Workspace())
