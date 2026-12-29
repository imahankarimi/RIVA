"""Financial plans and manually recorded progress, independent of posted journal entries."""
from datetime import date
from decimal import Decimal
from uuid import uuid4

from sqlalchemy import Date, ForeignKey, Numeric, String, Text, CheckConstraint, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base


def new_id():
    return str(uuid4())


class PlanningRecord:
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    business_id: Mapped[str] = mapped_column(ForeignKey("businesses.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    revision: Mapped[int] = mapped_column(Integer, default=1)


class Budget(PlanningRecord, Base):
    __tablename__ = "planning_budgets"
    account_id: Mapped[str] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"))
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    limit_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    __table_args__ = (CheckConstraint("limit_amount > 0 AND end_date >= start_date", name="ck_planning_budget_valid"),)


class Goal(PlanningRecord, Base):
    __tablename__ = "planning_goals"
    description: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(24))
    target_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    starting_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    start_date: Mapped[date] = mapped_column(Date)
    target_date: Mapped[date | None] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(12))
    milestones: Mapped[str] = mapped_column(Text)
    events: Mapped[list["GoalEvent"]] = relationship(cascade="all, delete-orphan", order_by="GoalEvent.date, GoalEvent.id")
    __table_args__ = (CheckConstraint("target_amount > 0 AND starting_amount >= 0", name="ck_planning_goal_amounts"),)


class GoalEvent(Base):
    __tablename__ = "planning_goal_events"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    goal_id: Mapped[str] = mapped_column(ForeignKey("planning_goals.id", ondelete="CASCADE"), index=True)
    date: Mapped[date] = mapped_column(Date)
    amount: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    note: Mapped[str] = mapped_column(Text)
    __table_args__ = (CheckConstraint("amount != 0", name="ck_planning_goal_event_amount"),)


class Debt(PlanningRecord, Base):
    __tablename__ = "planning_debts"
    creditor: Mapped[str] = mapped_column(String(120))
    category: Mapped[str] = mapped_column(String(24))
    principal: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    starting_balance: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    start_date: Mapped[date] = mapped_column(Date)
    interest_rate: Mapped[Decimal] = mapped_column(Numeric(7, 3))
    minimum_payment: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    frequency: Mapped[str] = mapped_column(String(12))
    due_date: Mapped[date | None] = mapped_column(Date)
    events: Mapped[list["DebtPayment"]] = relationship(cascade="all, delete-orphan", order_by="DebtPayment.date, DebtPayment.id")
    __table_args__ = (CheckConstraint("principal > 0 AND starting_balance >= 0 AND starting_balance <= principal AND minimum_payment >= 0 AND interest_rate >= 0", name="ck_planning_debt_amounts"),)


class DebtPayment(Base):
    __tablename__ = "planning_debt_payments"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    debt_id: Mapped[str] = mapped_column(ForeignKey("planning_debts.id", ondelete="CASCADE"), index=True)
    date: Mapped[date] = mapped_column(Date)
    principal_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    interest_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2))
    note: Mapped[str] = mapped_column(Text)
    __table_args__ = (CheckConstraint("principal_amount >= 0 AND interest_amount >= 0 AND principal_amount + interest_amount > 0", name="ck_planning_debt_payment_amount"),)
