//
//  RIVAColors.swift
//  RIVA
//
//  The semantic colour layer. Views use THESE, never `RIVAColorToken` directly
//  and never a literal hex.
//
//  Mirrors `design-system/tailwind-preset.ts`: the preset exposes the same
//  semantic names (`text`, `surface1`, `finPositive`, `advisorRisk`, …) and the
//  rule there applies here unchanged — a token names a *meaning*, so re-theming
//  never touches a view.
//
//  Values come from GeneratedTokens.swift, which is generated from
//  design-system/tokens.css. Do not add a colour here that has no token.
//

import SwiftUI

/// Semantic colour access. Every property resolves through the generated token
/// table, so light/dark correctness is inherited rather than re-implemented.
enum RIVA {

    // MARK: - Surfaces (elevation scale)

    /// The page background. Warm White in light, Deep Ink in dark.
    static var background: Color { token(.cBg) }
    /// Alias matching the web's `paper`.
    static var paper: Color { token(.cPaper) }

    /// sunken < paper < surface1 < surface2 < surface3 < overlay
    static var surfaceSunken: Color { token(.cSurfaceSunken) }
    static var surface1: Color { token(.cSurface1) }
    static var surface2: Color { token(.cSurface2) }
    static var surface3: Color { token(.cSurface3) }
    static var scrim: Color { token(.cOverlayScrim) }

    // MARK: - Text

    static var text: Color { token(.cText) }
    static var textSoft: Color { token(.cTextSoft) }
    static var textFaint: Color { token(.cTextFaint) }
    static var textInverse: Color { token(.cTextInverse) }

    // MARK: - Borders

    static var border: Color { token(.cBorder) }
    static var borderSubtle: Color { token(.cBorderSubtle) }
    static var borderStrong: Color { token(.cBorderStrong) }

    // MARK: - Primary action

    static var primary: Color { token(.cPrimary) }
    static var primaryHover: Color { token(.cPrimaryHover) }
    static var primaryActive: Color { token(.cPrimaryActive) }
    static var primaryForeground: Color { token(.cPrimaryFg) }
    static var primarySoft: Color { token(.cPrimarySoft) }
    static var primarySoftForeground: Color { token(.cPrimarySoftFg) }
    static var ring: Color { token(.cRing) }

    // MARK: - Accent
    // RIVA has exactly one accent and it is the brand navy.

    static var accent: Color { token(.cAccent) }
    static var accentForeground: Color { token(.cAccentFg) }

    // MARK: - Status

    static var success: Color { token(.cSuccess) }
    static var successFill: Color { token(.cSuccessFill) }
    static var successSurface: Color { token(.cSuccessSurface) }
    static var successForeground: Color { token(.cSuccessFg) }

    static var warning: Color { token(.cWarning) }
    static var warningFill: Color { token(.cWarningFill) }
    static var warningSurface: Color { token(.cWarningSurface) }
    static var warningForeground: Color { token(.cWarningFg) }

    static var danger: Color { token(.cDanger) }
    static var dangerFill: Color { token(.cDangerFill) }
    static var dangerSurface: Color { token(.cDangerSurface) }
    static var dangerForeground: Color { token(.cDangerFg) }

    static var info: Color { token(.cInfo) }
    static var infoFill: Color { token(.cInfoFill) }
    static var infoSurface: Color { token(.cInfoSurface) }
    static var infoForeground: Color { token(.cInfoFg) }

    // MARK: - Financial semantics
    //
    // Financial colour is MEANING, not decoration. Sign alone must never decide
    // colour: a rising expense is bad news, which is why the web's StatCard
    // exposes `invertTrendColor`. Any money surface uses these, never
    // success/danger directly.

    static var finPositive: Color { token(.cFinPositive) }
    static var finPositiveFill: Color { token(.cFinPositiveFill) }
    static var finPositiveSurface: Color { token(.cFinPositiveSurface) }

    static var finNegative: Color { token(.cFinNegative) }
    static var finNegativeFill: Color { token(.cFinNegativeFill) }
    static var finNegativeSurface: Color { token(.cFinNegativeSurface) }

    static var finCaution: Color { token(.cFinCaution) }
    static var finCautionFill: Color { token(.cFinCautionFill) }
    static var finCautionSurface: Color { token(.cFinCautionSurface) }

    static var finNeutral: Color { token(.cFinNeutral) }
    static var finRevenue: Color { token(.cFinRevenue) }
    static var finExpense: Color { token(.cFinExpense) }
    static var finCash: Color { token(.cFinCash) }
    static var finDebt: Color { token(.cFinDebt) }

    // MARK: - Advisor severity
    //
    // RIVA Advisor is not a gradient-wearing chatbot. Its chrome is the brand
    // navy and it borrows the status ramp only to RANK severity. A forecast is
    // deliberately the most neutral of the five, because a projection must never
    // look as certain as a fact.

    static var advisorInsight: Color { token(.cAdvisorInsight) }
    static var advisorInsightSurface: Color { token(.cAdvisorInsightSurface) }
    static var advisorInsightForeground: Color { token(.cAdvisorInsightFg) }

    static var advisorRecommendation: Color { token(.cAdvisorRecommendation) }
    static var advisorRecommendationSurface: Color { token(.cAdvisorRecommendationSurface) }

    static var advisorForecast: Color { token(.cAdvisorForecast) }
    static var advisorForecastSurface: Color { token(.cAdvisorForecastSurface) }

    static var advisorRisk: Color { token(.cAdvisorRisk) }
    static var advisorRiskSurface: Color { token(.cAdvisorRiskSurface) }

    static var advisorCritical: Color { token(.cAdvisorCritical) }
    static var advisorCriticalSurface: Color { token(.cAdvisorCriticalSurface) }

    // MARK: - Charts
    //
    // Swift Charts can read `Color` directly, so unlike recharts (which needs
    // hex mirrors) there is no second palette to keep in sync.

    static var chart1: Color { token(.cChart1) }
    static var chart2: Color { token(.cChart2) }
    static var chart3: Color { token(.cChart3) }
    static var chart4: Color { token(.cChart4) }
    static var chart5: Color { token(.cChart5) }

    static var chartSeries: [Color] { [chart1, chart2, chart3, chart4, chart5] }

    // MARK: - Chrome

    static var scrollbar: Color { token(.cScrollbar) }
    static var receiptPunch: Color { token(.cReceiptPunch) }

    // MARK: - Resolution

    /// Resolve a generated token to a scheme-aware `Color`.
    static func token(_ token: RIVAColorToken) -> Color {
        token.pair.color
    }

    /// Resolve a token to explicit components for a given scheme. Used by tests
    /// and by the few places that need a concrete value (e.g. drawing into a
    /// `CGContext`).
    static func components(_ token: RIVAColorToken, scheme: ColorScheme) -> RGBComponents {
        token.pair.components(for: scheme)
    }
}
