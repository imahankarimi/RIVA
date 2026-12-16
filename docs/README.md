# RIVA Documentation

Index of the documentation in this repository. Everything here describes the
product as it exists in the code today. Where a feature is planned or only
partially implemented, it is labelled as such.

## Start here

| Document | What it covers |
|---|---|
| [`../README.md`](../README.md) | Product overview, stack, repository layout, quick start |
| [`../CHANGELOG.md`](../CHANGELOG.md) | Notable changes, Keep a Changelog format |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Contribution process, branch/commit conventions, verification |
| [`../SECURITY.md`](../SECURITY.md) | Vulnerability reporting and scope |
| [`../AGENT.md`](../AGENT.md) | Operating guide for contributors: architecture, feature status, conventions, traps |
| [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) | The complete design system specification (tokens, components, RTL, accessibility) |

## Architecture

| Document | What it covers |
|---|---|
| [`architecture/overview.md`](architecture/overview.md) | System components, data flow, the two frontends, backend modules |
| [`architecture/data-model.md`](architecture/data-model.md) | Core domain entities and the double-entry ledger model |

## API

| Document | What it covers |
|---|---|
| [`api/README.md`](api/README.md) | Backend HTTP surface: route groups, auth, conventions |

## Development

| Document | What it covers |
|---|---|
| [`development/setup.md`](development/setup.md) | Local environment setup for backend, frontend and webapp |
| [`development/testing.md`](development/testing.md) | Test suites, what they require, and how to run them |
| [`development/ci.md`](development/ci.md) | GitHub Actions workflows and what each one validates |
| [`development/releases.md`](development/releases.md) | Versioning, release checklist, and release notes template |

## Audits

Engineering and production-readiness audits, in reverse-chronological order.

| Document | Date | Scope |
|---|---|---|
| [`audits/AUDIT-FINAL-REPORT.md`](audits/AUDIT-FINAL-REPORT.md) | 2026-11-10 | Comprehensive audit — final report |
| [`audits/COMPREHENSIVE-AUDIT-REPORT.md`](audits/COMPREHENSIVE-AUDIT-REPORT.md) | 2026-11-10 | Full-stack engineering and quality audit |
| [`audits/VALIDATION-PHASE-1-RESULTS.md`](audits/VALIDATION-PHASE-1-RESULTS.md) | 2026-11-10 | Phase 1 validation results |
| [`audits/FIXES-IMPLEMENTATION-REPORT.md`](audits/FIXES-IMPLEMENTATION-REPORT.md) | 2026-11-11 | Webapp corrective fixes |
| [`audits/WEBAPP-FEATURE-PARITY-DISCOVERY.md`](audits/WEBAPP-FEATURE-PARITY-DISCOVERY.md) | 2026-11-11 | Frontend ↔ webapp feature parity matrix |
| [`audits/WEBAPP-FEATURE-PARITY-GAP-ANALYSIS.md`](audits/WEBAPP-FEATURE-PARITY-GAP-ANALYSIS.md) | 2026-11-11 | Feature-by-feature gap analysis |
| [`audits/WEBAPP-FEATURE-PARITY-PROGRESS.md`](audits/WEBAPP-FEATURE-PARITY-PROGRESS.md) | 2026-11-11 | Parity progress tracker |
| [`audits/WEBAPP-OVERVIEW-PARITY-REPORT.md`](audits/WEBAPP-OVERVIEW-PARITY-REPORT.md) | 2026-11-11 | Overview dashboard parity |
| [`audits/RIVA-Production-Readiness-Report.md`](audits/RIVA-Production-Readiness-Report.md) | 2026-09-21 | Production scalability audit (~1,000 concurrent users) |

## Archive

| Location | Contents |
|---|---|
| [`archive/fix-reports/`](archive/fix-reports/) | Historical session fix and verification notes, moved out of the repository root |
| [`archive/fix-reports/backend/`](archive/fix-reports/backend/) | Backend-specific historical notes (migrations, CORS, database) |
| [`archive/fix-reports/webapp/`](archive/fix-reports/webapp/) | Webapp-specific historical notes (UI, Glisse, login) |

Archived notes describe a point-in-time state. They are kept for history and
should not be treated as current instructions — verify against the code.

## Other documentation in the repository

| Location | Contents |
|---|---|
| [`../design-system/README.md`](../design-system/README.md) | How the shared design tokens are consumed and validated |
| [`../frontend/README.md`](../frontend/README.md) | Desktop application notes |
| [`../frontend/DESIGN.md`](../frontend/DESIGN.md) | Pointer to the design system (superseded by `docs/DESIGN_SYSTEM.md`) |
| [`../RIVA-Brand-Assets/README.md`](../RIVA-Brand-Assets/README.md) | Brand asset inventory |
| [`../scripts/README.md`](../scripts/README.md) | One-off maintenance scripts (historical) |
