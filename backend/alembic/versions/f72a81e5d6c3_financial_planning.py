"""Add persisted budgets, savings goals, and debt repayment records."""
from alembic import op
import sqlalchemy as sa

revision = "f72a81e5d6c3"
down_revision = "c9dd413fa726"


def common():
    return [sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("business_id", sa.String(36), sa.ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False),
            sa.Column("name", sa.String(120), nullable=False),
            sa.Column("revision", sa.Integer(), nullable=False)]


def money(name):
    return sa.Column(name, sa.Numeric(20, 2), nullable=False)


def upgrade():
    op.create_table("planning_budgets", *common(),
                    sa.Column("account_id", sa.String(36), sa.ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False),
                    sa.Column("start_date", sa.Date(), nullable=False), sa.Column("end_date", sa.Date(), nullable=False),
                    money("limit_amount"), sa.CheckConstraint("limit_amount > 0 AND end_date >= start_date", name="ck_planning_budget_valid"))
    op.create_table("planning_goals", *common(),
                    sa.Column("description", sa.Text(), nullable=False), sa.Column("category", sa.String(24), nullable=False),
                    money("target_amount"), money("starting_amount"), sa.Column("start_date", sa.Date(), nullable=False),
                    sa.Column("target_date", sa.Date()), sa.Column("status", sa.String(12), nullable=False),
                    sa.Column("milestones", sa.Text(), nullable=False),
                    sa.CheckConstraint("target_amount > 0 AND starting_amount >= 0", name="ck_planning_goal_amounts"))
    op.create_table("planning_debts", *common(),
                    sa.Column("creditor", sa.String(120), nullable=False), sa.Column("category", sa.String(24), nullable=False),
                    money("principal"), money("starting_balance"), sa.Column("start_date", sa.Date(), nullable=False),
                    sa.Column("interest_rate", sa.Numeric(7, 3), nullable=False), money("minimum_payment"),
                    sa.Column("frequency", sa.String(12), nullable=False), sa.Column("due_date", sa.Date()),
                    sa.CheckConstraint("principal > 0 AND starting_balance >= 0 AND starting_balance <= principal AND minimum_payment >= 0 AND interest_rate >= 0", name="ck_planning_debt_amounts"))
    op.create_table("planning_goal_events", sa.Column("id", sa.String(36), primary_key=True),
                    sa.Column("goal_id", sa.String(36), sa.ForeignKey("planning_goals.id", ondelete="CASCADE"), nullable=False),
                    sa.Column("date", sa.Date(), nullable=False), money("amount"), sa.Column("note", sa.Text(), nullable=False),
                    sa.CheckConstraint("amount != 0", name="ck_planning_goal_event_amount"))
    op.create_table("planning_debt_payments", sa.Column("id", sa.String(36), primary_key=True),
                    sa.Column("debt_id", sa.String(36), sa.ForeignKey("planning_debts.id", ondelete="CASCADE"), nullable=False),
                    sa.Column("date", sa.Date(), nullable=False), money("principal_amount"), money("interest_amount"),
                    sa.Column("note", sa.Text(), nullable=False), sa.CheckConstraint("principal_amount >= 0 AND interest_amount >= 0 AND principal_amount + interest_amount > 0", name="ck_planning_debt_payment_amount"))
    for table in ("planning_budgets", "planning_goals", "planning_debts"):
        op.create_index(f"ix_{table}_business_id", table, ["business_id"])
    op.create_index("ix_planning_goal_events_goal_id", "planning_goal_events", ["goal_id"])
    op.create_index("ix_planning_debt_payments_debt_id", "planning_debt_payments", ["debt_id"])


def downgrade():
    for table in ("planning_debt_payments", "planning_goal_events", "planning_debts", "planning_goals", "planning_budgets"):
        op.drop_table(table)
