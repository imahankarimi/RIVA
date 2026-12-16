# Release Process

RIVA follows [Semantic Versioning](https://semver.org/) and documents changes in
[`CHANGELOG.md`](../../CHANGELOG.md) using
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) conventions.

## Versioning

| Change | Version bump |
|---|---|
| Backwards-incompatible API or data change | MAJOR |
| New capability, backwards compatible | MINOR |
| Bug fix or documentation-only change | PATCH |

While the product is pre-1.0 (`0.x`), minor releases may still include
breaking changes; these are called out explicitly in the changelog.

## Current state

No versioned release has been published. `frontend/package.json` and
`webapp/package.json` both declare `0.1.0`. The changelog tracks work under
`[Unreleased]` until the first tag is cut.

## Release checklist

1. Confirm CI is green on `main` for the commit being released.
2. Move `[Unreleased]` entries in `CHANGELOG.md` under a new version heading
   with the release date.
3. Update the version in `frontend/package.json` and `webapp/package.json` if
   the release changes them.
4. Tag the commit: `git tag -a vX.Y.Z -m "vX.Y.Z"`.
5. Push the tag: `git push origin vX.Y.Z`.
6. Create the GitHub release from the tag using the template below.

## Release notes template

```markdown
## vX.Y.Z — YYYY-MM-DD

### Added
- …

### Changed
- …

### Fixed
- …

### Verification
- CI: Backend, Frontend (Desktop), Webapp (Mobile PWA) — all passing on <sha>
- Backend: 141 tests
- Frontend: typecheck, lint, design check, production build
- Webapp: typecheck, lint, design check, production build
```

## What not to do

- Do not publish a release whose CI has not passed on the tagged commit.
- Do not list unreleased or planned features as shipped.
- Do not rewrite a published changelog entry; add a correction instead.
