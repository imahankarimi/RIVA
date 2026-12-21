# RIVA iOS

Native SwiftUI client for RIVA. **Phase 1: foundation only.** No product screens
yet — those begin in Phase 2.

- Minimum target: **iOS 17**
- Framework: **native SwiftUI**, no third-party runtime dependencies
- Location: `ios/`, an independent project. No workspace tooling was introduced.

---

## Status

| Area | State |
|---|---|
| Design tokens (generated from `design-system/tokens.css`) | **Done** — 102 colour + 37 scalar tokens |
| Typography scale and locale seam | **Done** — font *files* not yet bundled (see below) |
| Liquid Glass material (navigation only) | **Done** |
| Currency formatting (`Decimal`, en/fa) | **Done** |
| Date decoding (naive UTC) | **Done** |
| Codable models | **Done** |
| `APIClient` / `APIError` | **Done** |
| `KeychainStore` / `SessionManager` / `RefreshCoordinator` | **Done** |
| Localization catalogue (559 keys, en + fa) | **Done** — generated from the web dictionaries |
| Tests | **82 tests, 9 suites, all passing** |
| Xcode app build | **Not verified — Xcode is not installed on this machine** |
| Font binaries | **Not bundled** — see `RIVA/Resources/Fonts/README.md` |

---

## Layout

```
ios/
├── RIVA.xcodeproj
├── Package.swift              ← lets the foundation be tested from the CLI
├── RIVA/
│   ├── App/                   RIVAApp.swift (composition root), RootView.swift
│   ├── DesignSystem/
│   │   ├── Colors/            GeneratedTokens.swift (generated), RIVAColors.swift
│   │   ├── Typography/        RIVATypography.swift, RIVALayout.swift
│   │   ├── Materials/         RIVAGlass.swift
│   │   └── Components/        (empty — Phase 2)
│   ├── Core/
│   │   ├── Networking/        APIClient.swift, APIError.swift
│   │   ├── Authentication/    RefreshCoordinator.swift, SessionManager.swift
│   │   ├── Storage/           KeychainStore.swift
│   │   ├── Models/            Models.swift, RIVADateDecoding.swift
│   │   ├── Formatting/        CurrencyFormatter.swift
│   │   └── Localization/      RIVALocale.swift
│   └── Resources/             Localizable.xcstrings, Assets.xcassets, Fonts/
├── RIVATests/                 5 test files
└── scripts/                   generate-tokens.mjs, generate-strings.mjs, test.sh
```

---

## Generated files — do not edit by hand

Two files are projections of the web source of truth. Regenerate, never patch.

| File | Source | Regenerate |
|---|---|---|
| `RIVA/DesignSystem/Colors/GeneratedTokens.swift` | `design-system/tokens.css` | `node ios/scripts/generate-tokens.mjs` |
| `RIVA/Resources/Localizable.xcstrings` | `webapp/lib/i18n/dictionaries/{en,fa}.ts` | `node ios/scripts/generate-strings.mjs` |

Both support `--check`, which exits non-zero if the generated file is stale. Wire
that into CI so the iOS layer cannot silently drift from the design system.

**Why generated rather than hand-written:** `tokens.css` has 157 tokens and the
dictionaries have 559 keys. Hand-copying either guarantees drift the first time
the web changes. The generator also *enforces* invariants — it fails the build if
a colour token has no `.dark` counterpart, which is exactly the rule
`design-system/validate.mjs` enforces for the web.

---

## Running the tests

```bash
./ios/scripts/test.sh
```

Expected output: `Test run with 82 tests in 9 suites passed`.

The script exists because this machine has only the Command Line Tools, not
Xcode. Two consequences, both handled inside the script:

1. **XCTest is not shipped with CLT**, so the suites use **swift-testing**
   (`import Testing`), which is present. The same tests run unchanged in Xcode.
2. `import Testing` + `import Foundation` triggers the swift-testing/Foundation
   cross-import overlay, and the CLT copy of `_Testing_Foundation` has no module
   map. `-disable-cross-import-overlays` turns that off; the tests do not need it.

With full Xcode installed, plain `swift test` works.

---

## The one correctness requirement that matters most

`RefreshCoordinator` must guarantee **single-flight refresh**.

The backend rotates refresh tokens and treats reuse as an attack: presenting an
already-rotated token revokes the entire session
(`backend/auth.py:305-369`, `401 "Refresh token reuse detected"`). If two requests
both 401 and both refresh, the second presents a rotated token and the user is
signed out.

`RefreshCoordinatorTests` proves this with five (and twenty) simultaneous
callers asserting exactly one network refresh. **Do not "simplify" this actor
into a plain async function.** The actor is what makes the check-and-set of the
in-flight task atomic.

---

## Known gaps and blockers

1. **Xcode is not installed.** `xcodebuild` fails with *"requires Xcode, but
   active developer directory is a Command Line Tools instance"*. The app target
   has therefore **not been built**. What *was* verified:
   - `swift build` — the `RIVACore` package compiles clean, no warnings.
   - `swift test` — 82 tests pass.
   - `swiftc -typecheck` over every app-target source (including `RIVAApp.swift`
     and `RootView.swift`) — clean.
   - `project.pbxproj` — braces balanced, all 79 object references defined.
   Opening the project in Xcode and pressing Build is the first Phase 2 step.

2. **Font binaries are not bundled.** The repo has Vazirmatn only as WOFF2
   (iOS cannot load WOFF2), and IBM Plex Sans / JetBrains Mono exist only as
   `next/font/google` build-time fetches — no files to copy. No licence file
   exists anywhere in the repo for any of the three families. See
   `RIVA/Resources/Fonts/README.md` for the exact files and PostScript names
   required. Until then text falls back to the system font; the type *scale* is
   still correct because it is token-driven.

3. **`GET /api/businesses/{id}/transactions` is unpaginated.** It returns every
   journal entry for the business. Fine for the foundation; a real constraint for
   the transactions screen in Phase 2.

4. **Reports have no backend endpoint.** The web derives all analytics
   client-side. Phase 2 must decide whether to port `webapp/lib/analytics.ts` to
   Swift or add backend endpoints. Porting is the lower-risk option because it
   does not touch a backend both shipping apps depend on.

---

## Next steps (Phase 2)

1. Install Xcode, open `RIVA.xcodeproj`, build for an iOS 17 simulator. Fix
   anything the real toolchain surfaces that `swiftc -typecheck` did not.
2. Bundle the three font families and add the debug assertion from
   `Resources/Fonts/README.md`.
3. Tab bar (native glass) + guest shell + auth screens.
4. Dashboard, transactions, accounts.
5. Assistant (preview → confirm state machine).
6. Reports (port the analytics engine).
