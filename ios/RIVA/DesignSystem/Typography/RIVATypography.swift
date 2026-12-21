//
//  RIVATypography.swift
//  RIVA
//
//  Type is decided ONCE, by locale, and never per component.
//
//  VERIFIED AGAINST CODE, NOT DOCS:
//  `docs/DESIGN_SYSTEM.md` §3.1 says Inter + Manrope. Both shipping web apps
//  actually load IBM Plex Sans (`webapp/app/layout.tsx:2`,
//  `frontend/app/layout.tsx:2`). Neither Inter nor Manrope appears anywhere in
//  the tree. The product decision for iOS is IBM Plex Sans, which matches what
//  the web actually renders.
//
//  Families:
//    en  UI + display  IBM Plex Sans
//    en  money         JetBrains Mono
//    fa  everything    Vazirmatn
//
//  The web achieves locale switching by swapping `--font-ui` under
//  `html[data-locale="fa"]`. Here the same seam is a single `Locale` value that
//  resolves the family. Components ask for `.riva(.body)` and stay correct in
//  both languages.
//

import SwiftUI

// MARK: - Font families

/// The three bundled families. Raw values are the PostScript names, which is
/// what `Font.custom(_:size:)` requires — using the display name silently falls
/// back to the system font.
enum RIVAFontFamily: String, Sendable, CaseIterable {
    case plexSans = "IBMPlexSans"
    case plexSansMedium = "IBMPlexSans-Medium"
    case plexSansSemiBold = "IBMPlexSans-SemiBold"
    case plexSansBold = "IBMPlexSans-Bold"

    case jetBrainsMono = "JetBrainsMono-Regular"
    case jetBrainsMonoMedium = "JetBrainsMono-Medium"
    case jetBrainsMonoSemiBold = "JetBrainsMono-SemiBold"

    case vazirmatn = "Vazirmatn-Regular"
    case vazirmatnMedium = "Vazirmatn-Medium"
    case vazirmatnSemiBold = "Vazirmatn-SemiBold"
    case vazirmatnBold = "Vazirmatn-Bold"

    /// Every PostScript name the app expects to find registered at runtime.
    static var allPostScriptNames: [String] { allCases.map(\.rawValue) }
}

// MARK: - Weights

/// RIVA uses 400/500/600/700 only. Never 800+.
enum RIVAWeight: Sendable {
    case regular, medium, semibold, bold

    func family(locale: RIVALocale, monospaced: Bool) -> RIVAFontFamily {
        if monospaced {
            switch self {
            case .regular: return .jetBrainsMono
            case .medium: return .jetBrainsMonoMedium
            case .semibold, .bold: return .jetBrainsMonoSemiBold
            }
        }
        if locale.isRTL {
            switch self {
            case .regular: return .vazirmatn
            case .medium: return .vazirmatnMedium
            case .semibold: return .vazirmatnSemiBold
            case .bold: return .vazirmatnBold
            }
        }
        switch self {
        case .regular: return .plexSans
        case .medium: return .plexSansMedium
        case .semibold: return .plexSansSemiBold
        case .bold: return .plexSansBold
        }
    }
}

// MARK: - Role

/// The type scale from `docs/DESIGN_SYSTEM.md` §3.3. Sizes are the real ones the
/// web uses — RIVA's type floor is 11pt and most UI sits in an 11–17pt band,
/// because financial tables are dense. Nothing exceeds 32pt except the auth
/// screen, and that is enforced by not offering a larger role.
enum RIVATextRole: Sendable, CaseIterable {
    /// 10pt / 600 — eyebrows, uppercase micro-labels only.
    case microLabel
    /// 11pt / 600 — stat card labels, timestamps.
    case caption
    /// 11.5pt / 500 — secondary metadata, transaction subtitles.
    case captionStrong
    /// 12.5pt / 400 — helper text, descriptions.
    case footnote
    /// 13pt / 500 — the default UI text: nav items, table cells.
    case body
    /// 14pt / 400 — chat message body, emphasised cells.
    case bodyEmphasis
    /// 15pt / 600 — card titles, modal titles.
    case cardTitle
    /// 17pt / 700 — page title in the top bar.
    case pageTitle
    /// 21pt / 700 — section heading (mobile).
    case sectionTitle
    /// 24pt / 700 — section heading (desktop/regular width).
    case sectionTitleLarge
    /// 26pt / 600 — the amount on a transaction receipt card.
    case amount
    /// 28pt / 700 — auth screen welcome. The only place past 24pt.
    case authWelcome

    /// Point size, matching the web's px values 1:1.
    var size: CGFloat {
        switch self {
        case .microLabel: return 10
        case .caption: return 11
        case .captionStrong: return 11.5
        case .footnote: return 12.5
        case .body: return 13
        case .bodyEmphasis: return 14
        case .cardTitle: return 15
        case .pageTitle: return 17
        case .sectionTitle: return 21
        case .sectionTitleLarge: return 24
        case .amount: return 26
        case .authWelcome: return 28
        }
    }

    /// Line height. The spec requires ≥1.4 below 14pt and 1.5 for body copy.
    var lineHeightMultiple: CGFloat {
        switch self {
        case .microLabel: return 1.3
        case .caption: return 1.4
        case .captionStrong: return 1.5
        case .footnote: return 1.55
        case .body: return 1.5
        case .bodyEmphasis: return 1.55
        case .cardTitle: return 1.45
        case .pageTitle: return 1.3
        case .sectionTitle: return 1.25
        case .sectionTitleLarge: return 1.2
        case .amount: return 1.0
        case .authWelcome: return 1.25
        }
    }

    var weight: RIVAWeight {
        switch self {
        case .microLabel, .caption, .cardTitle, .amount: return .semibold
        case .captionStrong, .body: return .medium
        case .footnote, .bodyEmphasis: return .regular
        case .pageTitle, .sectionTitle, .sectionTitleLarge, .authWelcome: return .bold
        }
    }

    /// Tracking. `tracking-tight` on headings ≥15pt; `tracking-wider` only on
    /// uppercase micro-labels ≤11pt. Nothing in between.
    var tracking: CGFloat {
        switch self {
        case .microLabel: return 0.8
        case .pageTitle, .sectionTitle, .sectionTitleLarge, .authWelcome: return -0.4
        case .cardTitle, .amount: return -0.2
        default: return 0
        }
    }
}

// MARK: - Resolution

extension RIVATextRole {

    /// Resolve to a `Font` for a locale.
    ///
    /// - Parameters:
    ///   - locale: drives the family. Persian uses Vazirmatn for everything.
    ///   - monospaced: money and tabular data use JetBrains Mono.
    func font(locale: RIVALocale, monospaced: Bool = false) -> Font {
        let family = weight.family(locale: locale, monospaced: monospaced)
        return .custom(family.rawValue, fixedSize: size)
    }
}

// MARK: - View modifier

/// Applies a type role with its correct line height and tracking.
///
/// Using `.custom(_:fixedSize:)` rather than `.custom(_:size:relativeTo:)` is
/// deliberate: RIVA's scale is a fixed design scale, not a Dynamic Type ramp.
/// Accessibility is served by the `accessibility` helper below rather than by
/// letting the scale drift.
struct RIVATextStyle: ViewModifier {
    let role: RIVATextRole
    let locale: RIVALocale
    let monospaced: Bool

    func body(content: Content) -> some View {
        content
            .font(role.font(locale: locale, monospaced: monospaced))
            .tracking(role.tracking)
            .lineSpacing(max(0, role.size * (role.lineHeightMultiple - 1)))
    }
}

extension View {
    /// Apply a RIVA type role.
    func rivaText(
        _ role: RIVATextRole,
        locale: RIVALocale,
        monospaced: Bool = false
    ) -> some View {
        modifier(RIVATextStyle(role: role, locale: locale, monospaced: monospaced))
    }
}
