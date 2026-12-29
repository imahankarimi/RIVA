"""Validated planning writes and deterministic, ledger-backed financial calculations.

All dates are Gregorian UTC calendar days, with inclusive budget endpoints.
Money stays in the business's immutable ledger currency and uses Decimal.
Goal contributions and debt payments are manual planning records only.
"""
from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP, ROUND_CEILING
import json
from typing import Annotated, Literal
from uuid import UUID

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from models import Account, Business, JournalEntry, JournalLine
from planning_models import Budget, Goal, GoalEvent, Debt, DebtPayment

Money = Annotated[Decimal, Field(ge=0, max_digits=20, decimal_places=2)]
PositiveMoney = Annotated[Decimal, Field(gt=0, max_digits=20, decimal_places=2)]
Kind = Literal["budgets", "goals", "debts"]
MODELS = {"budgets": Budget, "goals": Goal, "debts": Debt}
ZERO = Decimal("0")


def today():
    return datetime.now(timezone.utc).date()


def percent(value, total):
    return str((value * 100 / total).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)) if total else "0"


class RecordInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=120)
    revision: int | None = Field(default=None, ge=1)


class BudgetInput(RecordInput):
    account_id: UUID
    start_date: date
    end_date: date
    limit_amount: PositiveMoney

    @model_validator(mode="after")
    def valid_period(self):
        if self.end_date < self.start_date or (self.end_date - self.start_date).days > 366 or self.end_date == date.max:
            raise ValueError("Choose a budget period of up to 367 days.")
        return self


class GoalInput(RecordInput):
    description: str = Field(default="", max_length=2000)
    category: Literal["emergency", "savings", "purchase", "investment", "debt", "custom"]
    target_amount: PositiveMoney
    starting_amount: Money
    start_date: date
    target_date: date | None = None
    status: Literal["active", "paused"] = "active"
    milestones: list[PositiveMoney] = Field(default_factory=list, max_length=12)

    @model_validator(mode="after")
    def valid_goal(self):
        if self.start_date > today() or self.target_date and self.target_date < self.start_date:
            raise ValueError("Invalid goal dates.")
        if len(set(self.milestones)) != len(self.milestones) or any(m >= self.target_amount for m in self.milestones):
            raise ValueError("Milestones must be unique amounts below the target.")
        return self


class DebtInput(RecordInput):
    creditor: str = Field(default="", max_length=120)
    category: Literal["credit_card", "personal", "business", "mortgage", "other"]
    principal: PositiveMoney
    starting_balance: Money
    start_date: date
    interest_rate: Annotated[Decimal, Field(ge=0, le=1000, decimal_places=3)] = ZERO
    minimum_payment: Money = ZERO
    frequency: Literal["weekly", "monthly", "quarterly", "yearly", "custom"]
    due_date: date | None = None

    @model_validator(mode="after")
    def valid_debt(self):
        if self.starting_balance > self.principal or self.start_date > today():
            raise ValueError("Invalid opening balance or date.")
        if self.due_date and self.due_date < self.start_date:
            raise ValueError("Due date must be on or after the opening date.")
        return self


class GoalChange(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    id: UUID
    date: date
    amount: Annotated[Decimal, Field(max_digits=20, decimal_places=2)]
    note: str = Field(default="", max_length=500)


class PaymentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    id: UUID
    date: date
    principal_amount: Money
    interest_amount: Money = ZERO
    note: str = Field(default="", max_length=500)


def lock_business(db, business):
    db.query(Business.id).filter_by(id=business.id).with_for_update().one()


def record(db, business, kind, record_id):
    row = db.query(MODELS[kind]).filter_by(id=record_id, business_id=business.id).first()
    if not row:
        raise HTTPException(404, "Planning record not found.")
    return row


def check_money(business, *values):
    if business.base_currency in ("IRR", "TOMAN") and any(v != v.to_integral_value() for v in values):
        raise HTTPException(422, "This currency requires whole-unit amounts.")


def goal_history(opening, changes):
    daily = defaultdict(lambda: ZERO)
    for event in changes:
        daily[event.date] += event.amount
    balance = opening
    for day in sorted(daily):
        balance += daily[day]
        if balance < 0:
            raise HTTPException(422, "A withdrawal exceeds the recorded savings on that date.")
    return balance


def debt_balance(opening, payments):
    value = opening - sum((event.principal_amount for event in payments), ZERO)
    if value < 0:
        raise HTTPException(422, "Principal payments exceed the outstanding balance.")
    return value


def save_record(db: Session, business: Business, kind: Kind, data, record_id=None):
    lock_business(db, business)
    row = record(db, business, kind, record_id) if record_id else None
    if row and row.revision != data.revision:
        raise HTTPException(409, "Record changed. Reload and try again.")
    fields = data.model_dump(exclude={"revision"})
    if kind == "budgets":
        check_money(business, data.limit_amount)
        account = db.query(Account).filter_by(id=str(data.account_id), business_id=business.id, account_type="expense").first()
        if not account:
            raise HTTPException(422, "Choose an expense account from this business.")
        overlap = db.query(Budget).filter(Budget.business_id == business.id, Budget.account_id == account.id,
                                          Budget.start_date <= data.end_date, Budget.end_date >= data.start_date)
        if row:
            overlap = overlap.filter(Budget.id != row.id)
        if overlap.first():
            raise HTTPException(409, "An allocation already covers this expense account and period.")
        fields["account_id"] = account.id
    elif kind == "goals":
        check_money(business, data.target_amount, data.starting_amount, *data.milestones)
        goal_history(data.starting_amount, row.events if row else [])
        fields["milestones"] = json.dumps([str(m) for m in sorted(data.milestones)])
    else:
        check_money(business, data.principal, data.starting_balance, data.minimum_payment)
        debt_balance(data.starting_balance, row.events if row else [])
    if row and kind != "budgets" and any(event.date < data.start_date for event in row.events):
        raise HTTPException(422, "The opening date cannot follow recorded activity.")
    if row:
        for key, value in fields.items():
            setattr(row, key, value)
        row.revision += 1
    else:
        row = MODELS[kind](business_id=business.id, **fields)
        db.add(row)
    db.commit()
    return {"id": row.id}


def delete_record(db, business, kind, record_id, revision):
    lock_business(db, business)
    row = record(db, business, kind, record_id)
    if row.revision != revision:
        raise HTTPException(409, "Record changed. Reload and try again.")
    db.delete(row)
    db.commit()


def add_event(db, business, kind, record_id, data):
    lock_business(db, business)
    row = record(db, business, kind, record_id)
    model, parent_field = (GoalEvent, "goal_id") if kind == "goals" else (DebtPayment, "debt_id")
    fields = data.model_dump()
    fields["id"] = str(data.id)
    existing = db.get(model, fields["id"])
    if existing:
        if getattr(existing, parent_field) == row.id and all(getattr(existing, k) == v for k, v in fields.items()):
            return {"id": existing.id}
        raise HTTPException(409, "Activity identifier already used.")
    if data.date < row.start_date or data.date > today():
        raise HTTPException(422, "Activity must be between the opening date and today.")
    event = model(**fields, **{parent_field: row.id})
    if kind == "goals":
        check_money(business, data.amount)
        if not data.amount:
            raise HTTPException(422, "Enter a nonzero contribution or withdrawal.")
        goal_history(row.starting_amount, [*row.events, event])
    else:
        check_money(business, data.principal_amount, data.interest_amount)
        if not data.principal_amount + data.interest_amount:
            raise HTTPException(422, "Enter a payment amount.")
        debt_balance(row.starting_balance, [*row.events, event])
    db.add(event)
    row.revision += 1
    db.commit()
    return {"id": event.id}


def remove_event(db, business, kind, record_id, event_id, revision):
    lock_business(db, business)
    row = record(db, business, kind, record_id)
    if row.revision != revision:
        raise HTTPException(409, "Record changed. Reload and try again.")
    event = next((e for e in row.events if e.id == event_id), None)
    if not event:
        raise HTTPException(404, "Activity not found.")
    if kind == "goals":
        goal_history(row.starting_amount, [e for e in row.events if e.id != event_id])
    row.events.remove(event)
    row.revision += 1
    db.commit()


def fields(row, names):
    return {name: getattr(row, name) for name in ("id", "name", "revision", *names)}


def event_fields(event, names):
    return {name: getattr(event, name) for name in ("id", "date", "note", *names)}


def goals_snapshot(rows, currency):
    items = []
    for goal in rows:
        balance = goal_history(goal.starting_amount, goal.events)
        remaining = max(ZERO, goal.target_amount - balance)
        days = (goal.target_date - today()).days if goal.target_date else None
        milestone_amounts = [Decimal(m) for m in json.loads(goal.milestones)] + [goal.target_amount]
        reached_on = {amount: goal.start_date for amount in milestone_amounts if goal.starting_amount >= amount}
        daily = defaultdict(lambda: ZERO)
        for event in goal.events:
            daily[event.date] += event.amount
        running = goal.starting_amount
        for day, change in sorted(daily.items()):
            running += change
            for amount in milestone_amounts:
                if running >= amount:
                    reached_on.setdefault(amount, day)
                else:
                    reached_on.pop(amount, None)
        items.append({**fields(goal, ("description", "category", "target_amount", "starting_amount", "start_date", "target_date", "status")),
                      "balance": balance, "remaining": remaining, "progress": percent(balance, goal.target_amount),
                      "complete": remaining == 0, "milestones": json.loads(goal.milestones),
                      "milestone_details": [{"amount": amount, "reached_on": reached_on.get(amount)} for amount in milestone_amounts],
                      "required_per_day": (remaining / days).quantize(Decimal("1") if currency in ("IRR", "TOMAN") else Decimal("0.01"), rounding=ROUND_CEILING) if days and days > 0 else None,
                      "events": [event_fields(e, ("amount",)) for e in goal.events]})
    return {"items": items, "summary": {"saved": sum((i["balance"] for i in items), ZERO),
            "target": sum((i["target_amount"] for i in items), ZERO),
            "completed": sum(i["complete"] for i in items)}}


def debts_snapshot(rows):
    items = []
    for debt in rows:
        balance = debt_balance(debt.starting_balance, debt.events)
        history = []
        running = debt.starting_balance
        for event in debt.events:
            running -= event.principal_amount
            history.append({**event_fields(event, ("principal_amount", "interest_amount")), "balance_after": running,
                            "total": event.principal_amount + event.interest_amount})
        items.append({**fields(debt, ("creditor", "category", "principal", "starting_balance", "start_date", "interest_rate", "minimum_payment", "frequency", "due_date")),
                      "balance": balance, "repaid": debt.principal - balance, "progress": percent(debt.principal - balance, debt.principal),
                      "interest_paid": sum((e.interest_amount for e in debt.events), ZERO), "complete": balance == 0,
                      "events": history})
    outstanding = sum((i["balance"] for i in items), ZERO)
    principal = sum((i["principal"] for i in items), ZERO)
    for item in items:
        item["share"] = percent(item["balance"], outstanding)
    return {"items": items, "summary": {"outstanding": outstanding, "principal": principal,
            "repaid": principal - outstanding, "progress": percent(principal - outstanding, principal)}}


def budget_snapshot(db, business, rows, start, end):
    now = today()
    current_start = now.replace(day=1)
    current_end = (current_start.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
    start = start or current_start
    end = end or current_end
    period_rows = [r for r in rows if r.start_date == start and r.end_date == end]
    accounts = db.query(Account).filter_by(business_id=business.id, account_type="expense").order_by(Account.name).all()
    names = {a.id: a.name for a in accounts}
    # Date buckets come directly from posted journal lines. Credits reduce net spending.
    day = func.date(JournalEntry.transaction_date)
    postings = (db.query(Account.id, Account.account_type, day, func.sum(JournalLine.debit - JournalLine.credit))
                .select_from(JournalLine).join(JournalEntry).join(Account)
                .filter(JournalEntry.business_id == business.id, Account.business_id == business.id,
                        JournalEntry.currency == business.base_currency, Account.account_type.in_(["expense", "revenue"]),
                        JournalEntry.transaction_date >= datetime.combine(start, time.min),
                        JournalEntry.transaction_date < datetime.combine(min(end, now) + timedelta(days=1), time.min))
                .group_by(Account.id, Account.account_type, day).order_by(day).all())
    net = defaultdict(lambda: ZERO)
    daily_spending = defaultdict(lambda: ZERO)
    revenue = ZERO
    budgeted_accounts = {r.account_id for r in period_rows}
    for account_id, account_type, bucket, amount in postings:
        if account_type == "revenue":
            revenue -= amount
        else:
            net[account_id] += amount
            if account_id in budgeted_accounts:
                daily_spending[str(bucket)] += amount
    allocated = sum((r.limit_amount for r in period_rows), ZERO)
    spent = sum((net[r.account_id] for r in period_rows), ZERO)
    items = [{**fields(r, ("account_id", "start_date", "end_date", "limit_amount")),
              "category": names[r.account_id], "spent": net[r.account_id], "remaining": r.limit_amount - net[r.account_id],
              "allocation": percent(r.limit_amount, allocated), "progress": percent(net[r.account_id], r.limit_amount)}
             for r in period_rows]
    cumulative = ZERO
    series = []
    for offset in range(max(0, (min(end, now) - start).days + 1)):
        bucket = start + timedelta(days=offset)
        cumulative += daily_spending[bucket.isoformat()]
        series.append({"date": bucket, "spent": cumulative})
    return {"items": items, "accounts": [{"id": a.id, "name": a.name} for a in accounts],
            "periods": [{"start_date": s, "end_date": e} for s, e in sorted({(r.start_date, r.end_date) for r in rows} | {(start, end), (current_start, current_end)}, reverse=True)],
            "start_date": start, "end_date": end, "series": series,
            "summary": {"allocated": allocated, "spent": spent, "remaining": allocated - spent,
                        "actual_expenses": sum(net.values(), ZERO), "income": revenue,
                        "progress": percent(spent, allocated)}}


def snapshot(db, business, kind, start=None, end=None):
    model = MODELS[kind]
    query = db.query(model).filter_by(business_id=business.id).order_by(model.name, model.id)
    if kind != "budgets":
        query = query.options(selectinload(model.events))
    rows = query.all()
    if kind == "budgets":
        if (start is None) != (end is None) or start and (end < start or (end - start).days > 366 or end == date.max):
            raise HTTPException(422, "Choose a valid budget period.")
        return budget_snapshot(db, business, rows, start, end)
    return goals_snapshot(rows, business.base_currency) if kind == "goals" else debts_snapshot(rows)
