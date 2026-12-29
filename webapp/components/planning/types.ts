import type { BackendCurrency } from "@/lib/currency";
export type Kind = "budgets" | "goals" | "debts";
export type Money = string;
export interface RecordBase {
  id: string;
  name: string;
  revision: number;
}
export interface Period {
  start_date: string;
  end_date: string;
}
export interface Budget extends RecordBase, Period {
  account_id: string;
  category: string;
  limit_amount: Money;
  spent: Money;
  remaining: Money;
  allocation: string;
  progress: string;
}
export interface GoalEvent {
  id: string;
  date: string;
  amount: Money;
  note: string;
}
export interface DebtEvent {
  id: string;
  date: string;
  principal_amount: Money;
  interest_amount: Money;
  balance_after: Money;
  total: Money;
  note: string;
}
export interface Goal extends RecordBase {
  description: string;
  category: string;
  target_amount: Money;
  starting_amount: Money;
  start_date: string;
  target_date: string | null;
  status: "active" | "paused";
  milestones: Money[];
  milestone_details: { amount: Money; reached_on: string | null }[];
  balance: Money;
  remaining: Money;
  progress: string;
  complete: boolean;
  required_per_day: Money | null;
  events: GoalEvent[];
}
export interface Debt extends RecordBase {
  creditor: string;
  category: string;
  principal: Money;
  starting_balance: Money;
  start_date: string;
  interest_rate: string;
  minimum_payment: Money;
  frequency: string;
  due_date: string | null;
  balance: Money;
  share: string;
  repaid: Money;
  progress: string;
  complete: boolean;
  interest_paid: Money;
  events: DebtEvent[];
}
export type PlanRecord = Budget | Goal | Debt;
interface SnapshotBase {
  currency: BackendCurrency;
  as_of: string;
  can_write: boolean;
}
export interface BudgetSnapshot extends SnapshotBase, Period {
  items: Budget[];
  accounts: { id: string; name: string }[];
  periods: Period[];
  series: { date: string; spent: Money }[];
  summary: {
    allocated: Money;
    spent: Money;
    remaining: Money;
    actual_expenses: Money;
    income: Money;
    progress: string;
  };
}
export interface GoalSnapshot extends SnapshotBase {
  items: Goal[];
  summary: { saved: Money; target: Money; completed: number };
}
export interface DebtSnapshot extends SnapshotBase {
  items: Debt[];
  summary: {
    outstanding: Money;
    principal: Money;
    repaid: Money;
    progress: string;
  };
}
export type Snapshot = BudgetSnapshot | GoalSnapshot | DebtSnapshot;
export interface Membership {
  email: string;
  member_since: string;
  email_verified: boolean;
  billing_configured: boolean;
  plan: null;
  subscription_status: null;
  plans: [];
  invoices: null;
}
