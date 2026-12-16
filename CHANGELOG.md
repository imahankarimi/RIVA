# Changelog

All notable changes to RIVA are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

RIVA has not yet cut a versioned release. Entries appear under
`[Unreleased]` until a release is tagged. See
[`docs/development/releases.md`](docs/development/releases.md) for the release
process.

## [Unreleased]

### Added

- Repository documentation structure under `docs/` — architecture, API,
  development, audits, and an archive for historical fix reports.
- Documentation index at `docs/README.md`.
- GitHub Actions CI for the backend, desktop app, and mobile PWA.
- `CONTRIBUTING.md`, `SECURITY.md`, issue templates, and a pull request
  template.
- `backend/requirements-dev.txt` for test dependencies.
- Release process documentation and this changelog.
- Documentation link checker (`scripts/check-docs-links.py`) and a
  `Documentation` CI workflow that runs it on Markdown changes.

### Changed

- Root `README.md` rewritten as a product overview with accurate feature
  status.
- `frontend/README.md` rewritten against the actual implementation.
- Historical fix reports moved from the repository root into
  `docs/archive/fix-reports/`.
- Engineering audits moved into `docs/audits/`.
- CI workflows now use least-privilege token permissions and concurrency
  controls.

### Fixed

- Broken relative links in archived reports after the documentation move.
- Documentation that described the iOS client as part of this repository; the
  SwiftUI client is in development and not yet tracked here.

## Release history

No versioned releases have been published yet.
