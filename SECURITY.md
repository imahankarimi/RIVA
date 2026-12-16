# Security Policy

RIVA is proprietary software. This repository is public for demonstration and
portfolio purposes, but the source is not open source.

## Reporting a vulnerability

Do not open a public issue for security problems.

Report privately through GitHub's security advisory feature:

**https://github.com/imahankarimi/RIVA/security/advisories/new**

Please include:

- A description of the issue and its impact.
- Steps to reproduce.
- Affected component (backend, desktop app, mobile PWA, iOS).
- Any suggested remediation.

You will receive an acknowledgement, and the report will be handled
confidentially.

## Scope

In scope:

- The FastAPI backend (`backend/`)
- The desktop application (`frontend/`)
- The mobile PWA (`webapp/`)
- The iOS client (`ios/`)

Out of scope:

- The legacy copies under `frontend-backup/`, `frontend_old/`, and
  `frontend-before-final/` (not maintained).
- Vulnerabilities in third-party dependencies with no exploitable path in RIVA.

## Secrets

- Never commit `.env`, `.env.local`, keys, tokens, or credentials.
- Environment templates (`.env.example`) contain placeholders only.
- If you discover a committed secret, report it privately rather than opening a
  public issue.

## Supported versions

RIVA is under active development on `main`. Security fixes target the current
`main` branch.
