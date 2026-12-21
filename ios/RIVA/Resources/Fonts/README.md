# iOS Fonts — required assets and licences

**Status: NOT YET BUNDLED.** This directory is intentionally empty of font
binaries. The typography *layer* is implemented and tested; the font *files*
must be added before any UI renders text in the correct typeface.

## Why the files are not here

The repository does not contain usable iOS font assets, and this phase was
explicitly barred from installing dependencies or downloading from the network
into the project. Verified state of the repo:

| Family | Present in repo? | Format | Usable on iOS? |
|---|---|---|---|
| Vazirmatn | Yes — `frontend/public/fonts/Vazirmatn-{Regular,Medium,SemiBold,Bold}.woff2` | WOFF2 | **No.** iOS does not load WOFF2. Needs TTF/OTF. |
| IBM Plex Sans | **No.** Loaded at build time by `next/font/google` in both web apps. | — | No file exists to copy. |
| JetBrains Mono | **No.** Same — `next/font/google`. | — | No file exists to copy. |

Also verified: **no licence file exists anywhere in the repository** for any of
the three families. `find . -iname "*license*"` outside `node_modules` and the
legacy directories returns nothing.

## What must be added

Drop these into `ios/RIVA/Resources/Fonts/`, then add them to the Xcode target
(and to `UIAppFonts` in Info.plist if not using the Xcode font resource step).

| File | PostScript name (must match exactly) | Weight |
|---|---|---|
| `IBMPlexSans-Regular.ttf` | `IBMPlexSans` | 400 |
| `IBMPlexSans-Medium.ttf` | `IBMPlexSans-Medium` | 500 |
| `IBMPlexSans-SemiBold.ttf` | `IBMPlexSans-SemiBold` | 600 |
| `IBMPlexSans-Bold.ttf` | `IBMPlexSans-Bold` | 700 |
| `JetBrainsMono-Regular.ttf` | `JetBrainsMono-Regular` | 400 |
| `JetBrainsMono-Medium.ttf` | `JetBrainsMono-Medium` | 500 |
| `JetBrainsMono-SemiBold.ttf` | `JetBrainsMono-SemiBold` | 600 |
| `Vazirmatn-Regular.ttf` | `Vazirmatn-Regular` | 400 |
| `Vazirmatn-Medium.ttf` | `Vazirmatn-Medium` | 500 |
| `Vazirmatn-SemiBold.ttf` | `Vazirmatn-SemiBold` | 600 |
| `Vazirmatn-Bold.ttf` | `Vazirmatn-Bold` | 700 |

The PostScript names above are what `RIVAFontFamily` in
`RIVA/DesignSystem/Typography/RIVATypography.swift` expects. `Font.custom(_:size:)`
requires the PostScript name; passing the display name silently falls back to
the system font, which is why these are asserted in a test.

## Licences

All three families are published under the **SIL Open Font License 1.1**, which
permits bundling in a commercial application provided the licence text ships
with the fonts and the fonts are not sold on their own.

**This has not been verified against files in this repository, because none
exist.** Confirm the OFL text from the upstream release of each family and place
it alongside the fonts as `OFL-IBMPlexSans.txt`, `OFL-JetBrainsMono.txt`,
`OFL-Vazirmatn.txt`. Do not ship without them.

Upstream sources:
- IBM Plex Sans — https://github.com/IBM/plex
- JetBrains Mono — https://github.com/JetBrains/JetBrainsMono
- Vazirmatn — https://github.com/rastikerdar/vazirmatn

## Why IBM Plex Sans and not Inter/Manrope

`docs/DESIGN_SYSTEM.md` §3.1 claims Inter (UI) and Manrope (display). **Both
shipping web apps actually load IBM Plex Sans** — verified at
`webapp/app/layout.tsx:2` and `frontend/app/layout.tsx:2`, both of which do
`import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google"`. Neither
Inter nor Manrope appears anywhere in the tree.

The iOS client matches what the web actually renders. This is recorded in the
documentation corrections in `docs/DESIGN_SYSTEM.md` §3.1.

## Verification

Until the files are present, `RIVAFontFamily.allPostScriptNames` will not
resolve and text falls back to the system font. The typography *scale* (sizes,
weights, line heights, tracking) is still correct, because it is token-driven
and independent of the family. Add a runtime assertion in Phase 2:

```swift
#if DEBUG
for name in RIVAFontFamily.allPostScriptNames {
    assert(UIFont(name: name, size: 12) != nil, "Missing font: \(name)")
}
#endif
```
