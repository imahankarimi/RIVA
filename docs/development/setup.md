# Local Development Setup

Three services run locally: the backend on port 8000, the desktop app on port
3000, and the mobile PWA on port 3001.

## Prerequisites

- Node.js 22 (verified with v22.23.2)
- Python 3.14 (verified with 3.14.2)
- PostgreSQL (local instance)
- npm for `frontend/`, pnpm for `webapp/`

## Backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env        # fill in DATABASE_URL, JWT secrets, etc.
# to run the test suite, also install the dev requirements:
# .venv/bin/python -m pip install -r requirements-dev.txt
./run-backend.sh            # uvicorn on 0.0.0.0:8000
```

`run-backend.sh` uses `.venv/bin/python` directly and runs a preflight import
check before starting. Required environment variables are documented in
`backend/.env.example`; the minimum to boot is `DATABASE_URL` and
`JWT_SECRET_KEY`.

Run migrations with Alembic from `backend/`:

```bash
.venv/bin/alembic upgrade head
```

## Desktop app (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm run dev                 # http://localhost:3000
```

## Mobile PWA (`webapp/`)

```bash
cd webapp
pnpm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://localhost:8000
pnpm dev                    # http://localhost:3001
```

## Running everything at once

`./start-riva.sh` opens three terminals (backend, frontend, webapp) on macOS.

## Environment variables

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | both frontends | Base URL of the backend. Missing in production breaks login. |
| `DATABASE_URL` | backend | PostgreSQL connection string. Required to boot. |
| `JWT_SECRET_KEY` | backend | At least 32 characters. |
| `JWT_REFRESH_SECRET_KEY` | backend | Separate signing key for refresh tokens. |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | backend | AI provider. Optional — AI degrades gracefully when unset. |

See `backend/.env.example`, `frontend/.env.example`, and `webapp/.env.example`
for the full list.

## Verification commands

Use the local binaries rather than `npx` (which may try to fetch from npm):

```bash
# frontend
cd frontend && ./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/next lint
cd frontend && npm run design:check

# webapp
cd webapp && ./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/next lint
cd webapp && npm run design:check
```
