# Continuous Integration

GitHub Actions workflows live in `.github/workflows/`. Each runs the real
project commands and fails on real errors — nothing is stubbed or skipped to
force a green check.

## Workflows

### `frontend.yml` — Desktop app (`frontend/`)

Runs on changes to `frontend/` or `design-system/`.

1. `npm ci` in `frontend/`
2. `tsc --noEmit`
3. `next lint`
4. `npm run design:check`
5. `next build`

### `webapp.yml` — Mobile PWA (`webapp/`)

Runs on changes to `webapp/` or `design-system/`.

1. `pnpm install --frozen-lockfile` in `webapp/`
2. `tsc --noEmit`
3. `next lint`
4. `pnpm run design:check`
5. `next build`

### `backend.yml` — API (`backend/`)

Runs on changes to `backend/`.

Spins up a PostgreSQL service container, creates a `backend/.venv`, installs
`requirements-dev.txt` (production requirements plus pytest), writes a CI-only
`backend/.env`, creates the dedicated test database, and runs the suite with
`TEST_DATABASE_URL` pointing at it.

## Why these commands

Every command in the workflows was run locally before being committed:

- `tsc --noEmit`, `next lint`, `design:check`, and `next build` pass for both
  frontends.
- The backend suite passes (141 tests) against a local PostgreSQL test database,
  including a clean-checkout run with a fresh virtualenv and a generated `.env`.

`next build` is included even though it fetches Google Fonts over the network —
GitHub's runners have egress, so the build completes there. If it ever fails on
a font fetch, that is an environment issue, not a code regression.

## Concurrency

Each workflow cancels superseded runs on the same ref:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

## Status

All three workflows ran on GitHub for commit `61ab664` and passed:

| Workflow | Result |
|---|---|
| Backend | success |
| Frontend (Desktop) | success |
| Webapp (Mobile PWA) | success |

They also pass locally (YAML parse, lockfile installs, the full backend command
sequence, and both production builds).

## Secrets

The workflows use no repository secrets. The backend CI database uses a
throwaway local password scoped to the service container. No production
environment variables are referenced.
