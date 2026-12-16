# Testing

## Backend

The backend test suite lives in `backend/test_*.py`. It runs with pytest:

```bash
cd backend
.venv/bin/python -m pytest -q
```

**Verified state (2026-12-16): 141 tests pass.**

### Test database requirement

The suite is **fail-closed** about which database it touches. `test_support.py`
reads `TEST_DATABASE_URL` from the environment or from `backend/.env.test`
(gitignored). It refuses to run unless:

1. `TEST_DATABASE_URL` is set — there is no fallback to `DATABASE_URL`.
2. The URL targets PostgreSQL.
3. The database name contains `test`.
4. It is not the same database `DATABASE_URL` points at.

Set it up once:

```bash
createdb ledgerai_test
```

Then either export `TEST_DATABASE_URL` or create `backend/.env.test`:

```
TEST_DATABASE_URL=postgresql+psycopg://localhost/ledgerai_test
```

The suite drops and recreates the schema per test class and holds a PostgreSQL
advisory lock so two runs cannot race.

`DATABASE_URL` must also be set in the environment (or `backend/.env`) because
`database.py` reads it at import time.

### Installing test dependencies

`pytest` is not listed in `backend/requirements.txt` (production only). Install
the development requirements, which reference the production file and add the
test runner:

```bash
.venv/bin/python -m pip install -r requirements-dev.txt
```

The suite was verified with pytest 9.1.1.

## Frontend and webapp

There is no unit-test suite for either Next.js app. Validation is static:

```bash
# frontend
cd frontend
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/next lint
npm run design:check

# webapp
cd webapp
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/next lint
npm run design:check
```

**Verified state (2026-12-16):** typecheck, lint, `design:check`, and
`next build` all pass for both apps.

`design:check` runs `design-system/validate.mjs` and fails if the shared token
wiring is broken or a colour token lost its dark-mode counterpart.

## iOS

`ios/scripts/test.sh` runs the Swift foundation test suite. It requires a
Swift toolchain; the Xcode app build was not verified (Xcode is not installed on
the development machine). See `ios/README.md`.

## What is not covered

- No end-to-end browser tests.
- No frontend unit tests.
- Authenticated visual QA requires the real backend and a login.
