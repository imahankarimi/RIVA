# Data Model

Core domain entities in `backend/models.py`. All financial data is scoped to a
business, which is the tenancy boundary.

## Entities

### User
Email and bcrypt password hash. A user may belong to many businesses.

### Business
The tenancy boundary. Fields include `name`, `language`, `base_currency`,
`context_text` (free-text background the AI uses), and `owner_id`.

- `base_currency` is **immutable after creation** — the backend rejects changes.
- Supported currencies: IRR, TOMAN, USD, EUR, GBP.

### BusinessMember
Join between user and business with a `role` of `owner`, `accountant`, or
`viewer`. Enforced through `permissions.py`.

### Account
A chart-of-accounts node with `account_type` and a `code`. Default accounts are
seeded by `create_default_accounts` (Cash 1000, Bank 1010, A/R 1100, A/P 2000,
Equity 3000, Sales 4000, expense 5000s).

### JournalEntry / JournalLine
The heart of the ledger. A "transaction" in the UI is a journal entry, typically
two lines (debit + credit).

Invariants:
- Σ debits = Σ credits for every entry.
- Each line has exactly one of debit or credit greater than zero.
- Currency equals the business `base_currency` (no FX translation exists).

### AuditLog
Append-only who/what/when record for sensitive writes.

### ChatConversation / ChatMessageRow
Persisted assistant conversations (`role`, `msg_type`, `content`, `action_json`).

### UserSession
Refresh-token session records backing the JWT refresh flow.

## Money and currency rules

- Money is stored as `Numeric(20, 2)`. Never use floats for money.
- **Toman and Rial are the same unit scaled 10:1**, not an FX rate.
  `ai_service.normalize_amount` converts spoken Toman ↔ ledger IRR at exactly
  10:1. The UI convention is to display IRR amounts as Toman (÷10).
- Negative values are meaningful (expenses, negative cash flow) and use
  dedicated semantic colour tokens.

## Migrations

Schema changes are managed with Alembic in `backend/alembic/`. The application
does not auto-migrate; run migrations explicitly.
