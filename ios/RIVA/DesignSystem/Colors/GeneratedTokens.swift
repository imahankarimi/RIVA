// swiftlint:disable all
//
//  GeneratedTokens.swift
//  RIVA
//
//  GENERATED FILE — DO NOT EDIT BY HAND.
//  Source of truth: design-system/tokens.css
//  Regenerate:      node ios/scripts/generate-tokens.mjs
//  Verify:          node ios/scripts/generate-tokens.mjs --check
//
//  102 colour tokens (light + dark) and 37 theme-independent tokens.
//

import SwiftUI

/// Every colour token from `design-system/tokens.css`, with its light and dark
/// value preserved exactly as declared. Values are RGB triplets in the CSS; here
/// they are 0...1 `Double` components, which is what SwiftUI wants.
///
/// A token is a *meaning*, not a pigment. Views should reach for the semantic
/// names (`text`, `surface1`, `finPositive`) rather than the foundation ramp.
enum RIVAColorToken: String, CaseIterable, Sendable {
    case cPaper = "--c-paper"
    case cSurface = "--c-surface"
    case cSurfaceMuted = "--c-surface-muted"
    case cSurfaceRaised = "--c-surface-raised"
    case cInk = "--c-ink"
    case cInkSoft = "--c-ink-soft"
    case cInkFaint = "--c-ink-faint"
    case cLine = "--c-line"
    case cLineSoft = "--c-line-soft"
    case cSignal50 = "--c-signal-50"
    case cSignal100 = "--c-signal-100"
    case cSignal300 = "--c-signal-300"
    case cSignal400 = "--c-signal-400"
    case cSignal500 = "--c-signal-500"
    case cSignal600 = "--c-signal-600"
    case cSignal700 = "--c-signal-700"
    case cSignal900 = "--c-signal-900"
    case cOnSignal = "--c-on-signal"
    case cAmber100 = "--c-amber-100"
    case cAmber500 = "--c-amber-500"
    case cAmber700 = "--c-amber-700"
    case cRose100 = "--c-rose-100"
    case cRose500 = "--c-rose-500"
    case cRose700 = "--c-rose-700"
    case cMoss100 = "--c-moss-100"
    case cMoss500 = "--c-moss-500"
    case cMoss700 = "--c-moss-700"
    case cChart1 = "--c-chart-1"
    case cChart2 = "--c-chart-2"
    case cChart3 = "--c-chart-3"
    case cChart4 = "--c-chart-4"
    case cChart5 = "--c-chart-5"
    case cScrollbar = "--c-scrollbar"
    case cReceiptPunch = "--c-receipt-punch"
    case cBg = "--c-bg"
    case cSurface1 = "--c-surface-1"
    case cSurface2 = "--c-surface-2"
    case cSurface3 = "--c-surface-3"
    case cSurfaceSunken = "--c-surface-sunken"
    case cOverlayScrim = "--c-overlay-scrim"
    case cText = "--c-text"
    case cTextSoft = "--c-text-soft"
    case cTextFaint = "--c-text-faint"
    case cTextInverse = "--c-text-inverse"
    case cBorder = "--c-border"
    case cBorderSubtle = "--c-border-subtle"
    case cBorderStrong = "--c-border-strong"
    case cPrimary = "--c-primary"
    case cPrimaryHover = "--c-primary-hover"
    case cPrimaryActive = "--c-primary-active"
    case cPrimaryFg = "--c-primary-fg"
    case cPrimarySoft = "--c-primary-soft"
    case cPrimarySoftFg = "--c-primary-soft-fg"
    case cRing = "--c-ring"
    case cAccent = "--c-accent"
    case cAccentFg = "--c-accent-fg"
    case cSidebar = "--c-sidebar"
    case cSidebarForeground = "--c-sidebar-foreground"
    case cSidebarAccent = "--c-sidebar-accent"
    case cSidebarAccentForeground = "--c-sidebar-accent-foreground"
    case cSidebarBorder = "--c-sidebar-border"
    case cSuccess = "--c-success"
    case cSuccessFill = "--c-success-fill"
    case cSuccessSurface = "--c-success-surface"
    case cSuccessFg = "--c-success-fg"
    case cWarning = "--c-warning"
    case cWarningFill = "--c-warning-fill"
    case cWarningSurface = "--c-warning-surface"
    case cWarningFg = "--c-warning-fg"
    case cDanger = "--c-danger"
    case cDangerFill = "--c-danger-fill"
    case cDangerSurface = "--c-danger-surface"
    case cDangerFg = "--c-danger-fg"
    case cInfo = "--c-info"
    case cInfoFill = "--c-info-fill"
    case cInfoSurface = "--c-info-surface"
    case cInfoFg = "--c-info-fg"
    case cFinPositive = "--c-fin-positive"
    case cFinPositiveFill = "--c-fin-positive-fill"
    case cFinPositiveSurface = "--c-fin-positive-surface"
    case cFinNegative = "--c-fin-negative"
    case cFinNegativeFill = "--c-fin-negative-fill"
    case cFinNegativeSurface = "--c-fin-negative-surface"
    case cFinCaution = "--c-fin-caution"
    case cFinCautionFill = "--c-fin-caution-fill"
    case cFinCautionSurface = "--c-fin-caution-surface"
    case cFinNeutral = "--c-fin-neutral"
    case cFinRevenue = "--c-fin-revenue"
    case cFinExpense = "--c-fin-expense"
    case cFinCash = "--c-fin-cash"
    case cFinDebt = "--c-fin-debt"
    case cAdvisorInsight = "--c-advisor-insight"
    case cAdvisorInsightSurface = "--c-advisor-insight-surface"
    case cAdvisorInsightFg = "--c-advisor-insight-fg"
    case cAdvisorRecommendation = "--c-advisor-recommendation"
    case cAdvisorRecommendationSurface = "--c-advisor-recommendation-surface"
    case cAdvisorForecast = "--c-advisor-forecast"
    case cAdvisorForecastSurface = "--c-advisor-forecast-surface"
    case cAdvisorRisk = "--c-advisor-risk"
    case cAdvisorRiskSurface = "--c-advisor-risk-surface"
    case cAdvisorCritical = "--c-advisor-critical"
    case cAdvisorCriticalSurface = "--c-advisor-critical-surface"

    /// The light/dark pair for this token.
    var pair: RIVAColor {
        switch self {
        case .cPaper:
            return RIVAColor(light: .init(247, 247, 243), dark: .init(16, 19, 26))
        case .cSurface:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 28, 44))
        case .cSurfaceMuted:
            return RIVAColor(light: .init(244, 244, 240), dark: .init(24, 36, 51))
        case .cSurfaceRaised:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(31, 43, 58))
        case .cInk:
            return RIVAColor(light: .init(16, 19, 26), dark: .init(247, 247, 243))
        case .cInkSoft:
            return RIVAColor(light: .init(79, 106, 126), dark: .init(169, 188, 204))
        case .cInkFaint:
            return RIVAColor(light: .init(107, 128, 147), dark: .init(129, 149, 166))
        case .cLine:
            return RIVAColor(light: .init(217, 223, 228), dark: .init(41, 54, 70))
        case .cLineSoft:
            return RIVAColor(light: .init(231, 235, 238), dark: .init(31, 43, 58))
        case .cSignal50:
            return RIVAColor(light: .init(238, 241, 244), dark: .init(27, 40, 57))
        case .cSignal100:
            return RIVAColor(light: .init(220, 227, 233), dark: .init(38, 54, 74))
        case .cSignal300:
            return RIVAColor(light: .init(169, 184, 198), dark: .init(95, 120, 137))
        case .cSignal400:
            return RIVAColor(light: .init(126, 147, 167), dark: .init(126, 151, 173))
        case .cSignal500:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cSignal600:
            return RIVAColor(light: .init(27, 43, 62), dark: .init(228, 230, 225))
        case .cSignal700:
            return RIVAColor(light: .init(38, 59, 81), dark: .init(207, 212, 208))
        case .cSignal900:
            return RIVAColor(light: .init(10, 18, 28), dark: .init(247, 247, 243))
        case .cOnSignal:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cAmber100:
            return RIVAColor(light: .init(247, 235, 211), dark: .init(58, 47, 24))
        case .cAmber500:
            return RIVAColor(light: .init(198, 138, 46), dark: .init(217, 160, 76))
        case .cAmber700:
            return RIVAColor(light: .init(150, 106, 34), dark: .init(235, 191, 122))
        case .cRose100:
            return RIVAColor(light: .init(245, 225, 222), dark: .init(56, 30, 28))
        case .cRose500:
            return RIVAColor(light: .init(181, 67, 58), dark: .init(214, 100, 90))
        case .cRose700:
            return RIVAColor(light: .init(143, 51, 44), dark: .init(232, 140, 131))
        case .cMoss100:
            return RIVAColor(light: .init(222, 238, 226), dark: .init(24, 45, 33))
        case .cMoss500:
            return RIVAColor(light: .init(62, 154, 109), dark: .init(88, 181, 133))
        case .cMoss700:
            return RIVAColor(light: .init(46, 119, 82), dark: .init(133, 202, 165))
        case .cChart1:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cChart2:
            return RIVAColor(light: .init(62, 154, 109), dark: .init(88, 181, 133))
        case .cChart3:
            return RIVAColor(light: .init(126, 147, 167), dark: .init(126, 151, 173))
        case .cChart4:
            return RIVAColor(light: .init(198, 138, 46), dark: .init(217, 160, 76))
        case .cChart5:
            return RIVAColor(light: .init(181, 67, 58), dark: .init(214, 100, 90))
        case .cScrollbar:
            return RIVAColor(light: .init(201, 209, 214), dark: .init(54, 70, 89))
        case .cReceiptPunch:
            return RIVAColor(light: .init(247, 247, 243), dark: .init(16, 19, 26))
        case .cBg:
            return RIVAColor(light: .init(247, 247, 243), dark: .init(16, 19, 26))
        case .cSurface1:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 28, 44))
        case .cSurface2:
            return RIVAColor(light: .init(244, 244, 240), dark: .init(24, 36, 51))
        case .cSurface3:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(31, 43, 58))
        case .cSurfaceSunken:
            return RIVAColor(light: .init(242, 242, 237), dark: .init(12, 14, 19))
        case .cOverlayScrim:
            return RIVAColor(light: .init(16, 19, 26), dark: .init(0, 0, 0))
        case .cText:
            return RIVAColor(light: .init(16, 19, 26), dark: .init(247, 247, 243))
        case .cTextSoft:
            return RIVAColor(light: .init(79, 106, 126), dark: .init(169, 188, 204))
        case .cTextFaint:
            return RIVAColor(light: .init(107, 128, 147), dark: .init(129, 149, 166))
        case .cTextInverse:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cBorder:
            return RIVAColor(light: .init(217, 223, 228), dark: .init(41, 54, 70))
        case .cBorderSubtle:
            return RIVAColor(light: .init(231, 235, 238), dark: .init(31, 43, 58))
        case .cBorderStrong:
            return RIVAColor(light: .init(169, 184, 198), dark: .init(95, 120, 137))
        case .cPrimary:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cPrimaryHover:
            return RIVAColor(light: .init(27, 43, 62), dark: .init(228, 230, 225))
        case .cPrimaryActive:
            return RIVAColor(light: .init(38, 59, 81), dark: .init(207, 212, 208))
        case .cPrimaryFg:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cPrimarySoft:
            return RIVAColor(light: .init(238, 241, 244), dark: .init(27, 40, 57))
        case .cPrimarySoftFg:
            return RIVAColor(light: .init(27, 43, 62), dark: .init(169, 188, 204))
        case .cRing:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cAccent:
            return RIVAColor(light: .init(238, 241, 244), dark: .init(27, 40, 57))
        case .cAccentFg:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cSidebar:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 28, 44))
        case .cSidebarForeground:
            return RIVAColor(light: .init(16, 19, 26), dark: .init(247, 247, 243))
        case .cSidebarAccent:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(247, 247, 243))
        case .cSidebarAccentForeground:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(16, 19, 26))
        case .cSidebarBorder:
            return RIVAColor(light: .init(217, 223, 228), dark: .init(41, 54, 70))
        case .cSuccess:
            return RIVAColor(light: .init(46, 119, 82), dark: .init(133, 202, 165))
        case .cSuccessFill:
            return RIVAColor(light: .init(62, 154, 109), dark: .init(88, 181, 133))
        case .cSuccessSurface:
            return RIVAColor(light: .init(222, 238, 226), dark: .init(24, 45, 33))
        case .cSuccessFg:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cWarning:
            return RIVAColor(light: .init(150, 106, 34), dark: .init(235, 191, 122))
        case .cWarningFill:
            return RIVAColor(light: .init(198, 138, 46), dark: .init(217, 160, 76))
        case .cWarningSurface:
            return RIVAColor(light: .init(247, 235, 211), dark: .init(58, 47, 24))
        case .cWarningFg:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cDanger:
            return RIVAColor(light: .init(143, 51, 44), dark: .init(232, 140, 131))
        case .cDangerFill:
            return RIVAColor(light: .init(181, 67, 58), dark: .init(214, 100, 90))
        case .cDangerSurface:
            return RIVAColor(light: .init(245, 225, 222), dark: .init(56, 30, 28))
        case .cDangerFg:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cInfo:
            return RIVAColor(light: .init(79, 106, 126), dark: .init(169, 188, 204))
        case .cInfoFill:
            return RIVAColor(light: .init(113, 135, 155), dark: .init(126, 151, 173))
        case .cInfoSurface:
            return RIVAColor(light: .init(238, 241, 244), dark: .init(27, 40, 57))
        case .cInfoFg:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cFinPositive:
            return RIVAColor(light: .init(46, 119, 82), dark: .init(133, 202, 165))
        case .cFinPositiveFill:
            return RIVAColor(light: .init(62, 154, 109), dark: .init(88, 181, 133))
        case .cFinPositiveSurface:
            return RIVAColor(light: .init(222, 238, 226), dark: .init(24, 45, 33))
        case .cFinNegative:
            return RIVAColor(light: .init(143, 51, 44), dark: .init(232, 140, 131))
        case .cFinNegativeFill:
            return RIVAColor(light: .init(181, 67, 58), dark: .init(214, 100, 90))
        case .cFinNegativeSurface:
            return RIVAColor(light: .init(245, 225, 222), dark: .init(56, 30, 28))
        case .cFinCaution:
            return RIVAColor(light: .init(150, 106, 34), dark: .init(235, 191, 122))
        case .cFinCautionFill:
            return RIVAColor(light: .init(198, 138, 46), dark: .init(217, 160, 76))
        case .cFinCautionSurface:
            return RIVAColor(light: .init(247, 235, 211), dark: .init(58, 47, 24))
        case .cFinNeutral:
            return RIVAColor(light: .init(79, 106, 126), dark: .init(169, 188, 204))
        case .cFinRevenue:
            return RIVAColor(light: .init(46, 119, 82), dark: .init(133, 202, 165))
        case .cFinExpense:
            return RIVAColor(light: .init(143, 51, 44), dark: .init(232, 140, 131))
        case .cFinCash:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cFinDebt:
            return RIVAColor(light: .init(150, 106, 34), dark: .init(235, 191, 122))
        case .cAdvisorInsight:
            return RIVAColor(light: .init(16, 28, 44), dark: .init(247, 247, 243))
        case .cAdvisorInsightSurface:
            return RIVAColor(light: .init(238, 241, 244), dark: .init(27, 40, 57))
        case .cAdvisorInsightFg:
            return RIVAColor(light: .init(255, 255, 255), dark: .init(16, 19, 26))
        case .cAdvisorRecommendation:
            return RIVAColor(light: .init(46, 119, 82), dark: .init(133, 202, 165))
        case .cAdvisorRecommendationSurface:
            return RIVAColor(light: .init(222, 238, 226), dark: .init(24, 45, 33))
        case .cAdvisorForecast:
            return RIVAColor(light: .init(126, 147, 167), dark: .init(126, 151, 173))
        case .cAdvisorForecastSurface:
            return RIVAColor(light: .init(238, 241, 244), dark: .init(27, 40, 57))
        case .cAdvisorRisk:
            return RIVAColor(light: .init(150, 106, 34), dark: .init(235, 191, 122))
        case .cAdvisorRiskSurface:
            return RIVAColor(light: .init(247, 235, 211), dark: .init(58, 47, 24))
        case .cAdvisorCritical:
            return RIVAColor(light: .init(143, 51, 44), dark: .init(232, 140, 131))
        case .cAdvisorCriticalSurface:
            return RIVAColor(light: .init(245, 225, 222), dark: .init(56, 30, 28))
        }
    }
}

/// An sRGB colour pair. Both components are always present: `tokens.css`
/// guarantees every colour token has a `.dark` counterpart, and the generator
/// fails the build if one is missing.
struct RIVAColor: Sendable, Equatable {
    let light: RGBComponents
    let dark: RGBComponents

    func components(for scheme: ColorScheme) -> RGBComponents {
        scheme == .dark ? dark : light
    }

    /// Resolves to a SwiftUI `Color` that follows the environment colour scheme.
    ///
    /// Built from a dynamic `UIColor` on iOS so the value is resolved by the
    /// system at draw time (correct in both themes, and correct inside
    /// snapshots). On macOS, where the package also compiles for the test host,
    /// `UIColor` does not exist, so the light value is used directly.
    var color: Color {
        #if canImport(UIKit)
        Color(UIColor { traits in
            let c = components(for: traits.userInterfaceStyle == .dark ? .dark : .light)
            return UIColor(red: c.red, green: c.green, blue: c.blue, alpha: 1)
        })
        #else
        Color(.sRGB, red: light.red, green: light.green, blue: light.blue, opacity: 1)
        #endif
    }
}

/// 0...1 sRGB components. Kept separate from `Color` so tests can assert exact
/// values without round-tripping through UIColor's colour space conversions.
struct RGBComponents: Sendable, Equatable {
    let red: Double
    let green: Double
    let blue: Double

    init(_ r: Int, _ g: Int, _ b: Int) {
        self.red = Double(r) / 255.0
        self.green = Double(g) / 255.0
        self.blue = Double(b) / 255.0
    }

    /// 0...255 integer channels, for assertions against tokens.css.
    var bytes: (r: Int, g: Int, b: Int) {
        (
            Int((red * 255).rounded()),
            Int((green * 255).rounded()),
            Int((blue * 255).rounded())
        )
    }
}

// MARK: - Theme-independent tokens

/// Radius, spacing, motion and layout values. Declared once in `:root` and
/// deliberately identical in both themes — `validate.mjs` forbids re-declaring
/// these under `.dark`, and so does this generator.
enum RIVAScalarToken: String, CaseIterable, Sendable {
    case glassBgLightAlpha = "--glass-bg-light-alpha"
    case glassBgDarkAlpha = "--glass-bg-dark-alpha"
    case glassBorderLightAlpha = "--glass-border-light-alpha"
    case glassBorderDarkAlpha = "--glass-border-dark-alpha"
    case glassBlur = "--glass-blur"
    case glassBlurTopbar = "--glass-blur-topbar"
    case glassSpecularLightAlpha = "--glass-specular-light-alpha"
    case glassSpecularDarkAlpha = "--glass-specular-dark-alpha"
    case rXs = "--r-xs"
    case rSm = "--r-sm"
    case rMd = "--r-md"
    case rLg = "--r-lg"
    case rXl = "--r-xl"
    case r2xl = "--r-2xl"
    case rPill = "--r-pill"
    case space1 = "--space-1"
    case space2 = "--space-2"
    case space3 = "--space-3"
    case space4 = "--space-4"
    case space5 = "--space-5"
    case space6 = "--space-6"
    case space8 = "--space-8"
    case space10 = "--space-10"
    case space12 = "--space-12"
    case space16 = "--space-16"
    case gutter = "--gutter"
    case sectionGap = "--section-gap"
    case touchMin = "--touch-min"
    case durFast = "--dur-fast"
    case durBase = "--dur-base"
    case durModerate = "--dur-moderate"
    case durSlow = "--dur-slow"
    case contentMax = "--content-max"
    case topbarH = "--topbar-h"
    case sidebarW = "--sidebar-w"
    case sidebarWCollapsed = "--sidebar-w-collapsed"
    case mobileNavH = "--mobile-nav-h"

    /// Numeric value in points (px and ms are both unitless numbers in SwiftUI
    /// once you use them as `CGFloat` / `TimeInterval`).
    var number: Double? {
        switch self {
        case .glassBgLightAlpha: return 0.65
        case .glassBgDarkAlpha: return 0.52
        case .glassBorderLightAlpha: return 0.5
        case .glassBorderDarkAlpha: return 0.1
        case .glassBlur: return 20
        case .glassBlurTopbar: return 18
        case .glassSpecularLightAlpha: return 0.45
        case .glassSpecularDarkAlpha: return 0.15
        case .rXs: return 6
        case .rSm: return 8
        case .rMd: return 12
        case .rLg: return 16
        case .rXl: return 20
        case .r2xl: return 28
        case .rPill: return 9999
        case .space1: return 4
        case .space2: return 8
        case .space3: return 12
        case .space4: return 16
        case .space5: return 20
        case .space6: return 24
        case .space8: return 32
        case .space10: return 40
        case .space12: return 48
        case .space16: return 64
        case .gutter: return 16
        case .sectionGap: return 24
        case .touchMin: return 44
        case .durFast: return 120
        case .durBase: return 180
        case .durModerate: return 240
        case .durSlow: return 320
        case .contentMax: return 1120
        case .topbarH: return 64
        case .sidebarW: return 248
        case .sidebarWCollapsed: return 76
        case .mobileNavH: return 72
        default: return nil
        }
    }

    /// Raw string for values that are not plain numbers (easing curves).
    var rawValue_: String? {
        switch self {

        default: return nil
        }
    }
}

// MARK: - Composite tokens (shadows, gradients)

/// Values that are CSS expressions rather than single colours. Emitted verbatim
/// so the native layer can translate them deliberately (a box-shadow becomes a
/// SwiftUI `.shadow`, a radial-gradient becomes a `RadialGradient`) instead of
/// silently dropping them.
enum RIVACompositeToken: String, CaseIterable, Sendable {
    case shadowSubtle = "--shadow-subtle"
    case shadowCard = "--shadow-card"
    case shadowRaised = "--shadow-raised"
    case shadowNav = "--shadow-nav"
    case shadowFloat = "--shadow-float"
    case glassBgLight = "--glass-bg-light"
    case glassBgDark = "--glass-bg-dark"
    case lensGradientLight = "--lens-gradient-light"
    case lensGradientDark = "--lens-gradient-dark"
    case lensBaseGradientLight = "--lens-base-gradient-light"
    case lensBaseGradientDark = "--lens-base-gradient-dark"
    case lensInnerLight = "--lens-inner-light"
    case lensInnerDark = "--lens-inner-dark"
    case liquidBgDark1 = "--liquid-bg-dark-1"
    case liquidBgDark2 = "--liquid-bg-dark-2"
    case liquidBgDark3 = "--liquid-bg-dark-3"
    case easeRiva = "--ease-riva"
    case easeStandard = "--ease-standard"

    var lightValue: String {
        switch self {
        case .shadowSubtle: return "0 1px 2px rgba(16, 28, 44, 0.04), 0 1px 1px rgba(16, 28, 44, 0.03)"
        case .shadowCard: return "0 1px 2px rgba(16, 28, 44, 0.05), 0 8px 24px -12px rgba(16, 28, 44, 0.1)"
        case .shadowRaised: return "0 12px 32px -16px rgba(16, 28, 44, 0.2)"
        case .shadowNav: return "0 16px 40px -12px rgba(16, 28, 44, 0.22)"
        case .shadowFloat: return "0 12px 28px -8px rgba(16, 28, 44, 0.24)"
        case .glassBgLight: return "255 255 255"
        case .glassBgDark: return "16 28 44"
        case .lensGradientLight: return "radial-gradient(\n    180px circle at var(--lens-x, 50%) var(--lens-y, 50%),\n    rgba(255, 255, 255, 0.65) 0%,\n    rgba(255, 255, 255, 0.28) 18%,\n    rgba(255, 255, 255, 0.08) 38%,\n    transparent 58%\n  )"
        case .lensGradientDark: return "radial-gradient(\n    180px circle at var(--lens-x, 50%) var(--lens-y, 50%),\n    rgba(247, 247, 243, 0.45) 0%,\n    rgba(247, 247, 243, 0.2) 18%,\n    rgba(247, 247, 243, 0.06) 38%,\n    transparent 58%\n  )"
        case .lensBaseGradientLight: return "linear-gradient(\n    135deg,\n    rgba(255, 255, 255, 0.18) 0%,\n    rgba(255, 255, 255, 0.06) 42%,\n    rgba(255, 255, 255, 0.02) 100%\n  )"
        case .lensBaseGradientDark: return "linear-gradient(\n    135deg,\n    rgba(247, 247, 243, 0.14) 0%,\n    rgba(247, 247, 243, 0.05) 42%,\n    rgba(247, 247, 243, 0.02) 100%\n  )"
        case .lensInnerLight: return "inset 0 1px 0 rgba(255, 255, 255, 0.32),\n    inset 0 -12px 24px rgba(255, 255, 255, 0.04)"
        case .lensInnerDark: return "inset 0 1px 0 rgba(247, 247, 243, 0.22),\n    inset 0 -12px 24px rgba(247, 247, 243, 0.03)"
        case .liquidBgDark1: return "10 14 26"
        case .liquidBgDark2: return "26 31 46"
        case .liquidBgDark3: return "15 20 25"
        case .easeRiva: return "cubic-bezier(0.16, 1, 0.3, 1)"
        case .easeStandard: return "cubic-bezier(0.4, 0, 0.2, 1)"
        }
    }

    var darkValue: String {
        switch self {
        case .shadowSubtle: return "0 1px 2px rgba(0, 0, 0, 0.32), 0 1px 1px rgba(0, 0, 0, 0.24)"
        case .shadowCard: return "0 1px 2px rgba(0, 0, 0, 0.36), 0 8px 24px -12px rgba(0, 0, 0, 0.56)"
        case .shadowRaised: return "0 12px 32px -16px rgba(0, 0, 0, 0.68)"
        case .shadowNav: return "0 12px 32px -10px rgba(0, 0, 0, 0.62)"
        case .shadowFloat: return "0 12px 28px -8px rgba(0, 0, 0, 0.7)"
        case .glassBgLight: return "255 255 255"
        case .glassBgDark: return "16 28 44"
        case .lensGradientLight: return "radial-gradient(\n    180px circle at var(--lens-x, 50%) var(--lens-y, 50%),\n    rgba(255, 255, 255, 0.65) 0%,\n    rgba(255, 255, 255, 0.28) 18%,\n    rgba(255, 255, 255, 0.08) 38%,\n    transparent 58%\n  )"
        case .lensGradientDark: return "radial-gradient(\n    180px circle at var(--lens-x, 50%) var(--lens-y, 50%),\n    rgba(247, 247, 243, 0.45) 0%,\n    rgba(247, 247, 243, 0.2) 18%,\n    rgba(247, 247, 243, 0.06) 38%,\n    transparent 58%\n  )"
        case .lensBaseGradientLight: return "linear-gradient(\n    135deg,\n    rgba(255, 255, 255, 0.18) 0%,\n    rgba(255, 255, 255, 0.06) 42%,\n    rgba(255, 255, 255, 0.02) 100%\n  )"
        case .lensBaseGradientDark: return "linear-gradient(\n    135deg,\n    rgba(247, 247, 243, 0.14) 0%,\n    rgba(247, 247, 243, 0.05) 42%,\n    rgba(247, 247, 243, 0.02) 100%\n  )"
        case .lensInnerLight: return "inset 0 1px 0 rgba(255, 255, 255, 0.32),\n    inset 0 -12px 24px rgba(255, 255, 255, 0.04)"
        case .lensInnerDark: return "inset 0 1px 0 rgba(247, 247, 243, 0.22),\n    inset 0 -12px 24px rgba(247, 247, 243, 0.03)"
        case .liquidBgDark1: return "10 14 26"
        case .liquidBgDark2: return "26 31 46"
        case .liquidBgDark3: return "15 20 25"
        case .easeRiva: return "cubic-bezier(0.16, 1, 0.3, 1)"
        case .easeStandard: return "cubic-bezier(0.4, 0, 0.2, 1)"
        }
    }
}
