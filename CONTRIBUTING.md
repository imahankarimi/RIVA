# Contributing to RIVA

RIVA is proprietary software. This repository is public for demonstration,
development history, and portfolio purposes — it is not open source, and no
open-source license is granted. See [`SECURITY.md`](SECURITY.md) and the
proprietary notice in [`README.md`](README.md).

External contributions are not accepted by default. If you are working on this
repository with the author's authorization, the guidance below applies.

## Before you start

Read [`AGENT.md`](AGENT.md). It is the operating guide: product context,
architecture, feature status (implemented vs planned), conventions, and known
traps. For UI work, also read [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

## Ground rules

- Do not modify application business logic, backend behavior, APIs, database
  schemas, or authentication unless the task requires it.
- Do not invent features, test results, or deployment status. If something is
  not implemented, label it as planned.
- Shared primitives (`lib/`, `components/ui/`, `components/motion/`) exist in
  both `frontend/` and `webapp/` as physical copies. Apply the same change to
  both and keep their public APIs in sync.
- Never commit `.env`, `.env.local`, `node_modules/`, `.next/`, `.venv/`, or the
  legacy `frontend-backup/`, `frontend_old/`, `frontend-before-final/` trees.
- Do not edit the legacy frontend copies.

## Development setup

See [`docs/development/setup.md`](docs/development/setup.md).

## Verification

Run the checks for the area you changed. See
[`docs/development/testing.md`](docs/development/testing.md) for the full list.

```bash
# backend (install test deps once: pip install -r requirements-dev.txt)
cd backend && .venv/bin/python -m pytest -q

# frontend
cd frontend && ./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/next lint && npm run design:check

# webapp
cd webapp && ./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/next lint && npm run design:check
```

## Branches and commits

- Work on a feature branch off `main`; do not commit directly to `main` unless
  you are the maintainer making a repository-level change.
- Use conventional commit prefixes, lowercase and imperative:
  `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- One logical change per commit. Keep the subject under ~72 characters and put
  the reason in the body.
- Never force push. Never rewrite published history.

## Pull requests

- Keep changes focused and describe what changed and why.
- Use the pull request template.
- Confirm the relevant checks pass before requesting review.
- Note any migration, environment variable, or known gap in the PR description.
- CI runs the backend tests and both frontend checks on every pull request; a
  red check blocks review.

## Dependencies

- Backend production pins live in `backend/requirements.txt`; test tooling lives
  in `backend/requirements-dev.txt`, which references the production file.
- `frontend/` uses npm (`package-lock.json`); `webapp/` uses pnpm
  (`pnpm-lock.yaml`). Do not mix package managers.
- Do not upgrade dependencies without a reason. When you do, say why in the PR
  and update the lockfile in the same commit.
- Dependabot opens monthly dependency PRs (`.github/dependabot.yml`); review
  them like any other change and let CI run before merging.

## Reporting bugs and requesting features

Use the issue templates in `.github/ISSUE_TEMPLATE/`. Security issues go through
[`SECURITY.md`](SECURITY.md), never a public issue.

## Documentation

- Durable engineering knowledge belongs in `docs/` or `AGENT.md`.
- Historical session notes belong in `docs/archive/`, not the repository root.
- Update [`docs/README.md`](docs/README.md) when you add a document.
