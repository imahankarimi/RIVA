//
//  TokenTests.swift
//  RIVATests
//
//  Verifies the generated token layer against `design-system/tokens.css`.
//
//  These assertions are deliberately literal: they encode the exact byte values
//  from the CSS. If someone changes a token in tokens.css and regenerates, a
//  failure here is the signal that the change was intentional and needs review —
//  which is exactly what you want for a brand palette.
//

import Testing
import SwiftUI
@testable import RIVACore

@Suite("Design tokens")
struct TokenTests {

    // MARK: - Generation completeness

    /// The generator must produce a token for every colour in tokens.css.
    /// Asserted so that a parser regression fails loudly rather than silently
    /// dropping a token.
    @Test("Colour token count")
    func colorTokenCount() {
        #expect(RIVAColorToken.allCases.count == 102)
    }

    @Test("Scalar token count")
    func scalarTokenCount() {
        #expect(RIVAScalarToken.allCases.count == 37)
    }

    /// Every colour token must have valid components in both themes.
    @Test("Every colour token has both themes")
    func everyTokenHasBothThemes() {
        for token in RIVAColorToken.allCases {
            let light = token.pair.light
            let dark = token.pair.dark
            #expect((0...1).contains(light.red), "\(token.rawValue) light.red out of range")
            #expect((0...1).contains(dark.red), "\(token.rawValue) dark.red out of range")
            #expect((0...1).contains(light.blue), "\(token.rawValue) light.blue out of range")
            #expect((0...1).contains(dark.blue), "\(token.rawValue) dark.blue out of range")
        }
    }

    // MARK: - Brand foundation (docs/DESIGN_SYSTEM.md §1.3)

    @Test("Brand palette matches tokens.css")
    func brandPalette() {
        expectToken(.cPaper, light: (247, 247, 243), dark: (16, 19, 26), name: "Warm White / Deep Ink page")
        expectToken(.cSignal500, light: (16, 28, 44), dark: (247, 247, 243), name: "Deep Navy primary")
        expectToken(.cInk, light: (16, 19, 26), dark: (247, 247, 243), name: "Deep Ink text")
        expectToken(.cSignal400, light: (126, 147, 167), dark: (126, 151, 173), name: "Steel Blue")
    }

    /// `--c-signal-500` flips to Warm White in dark mode, and `--c-on-signal`
    /// flips to Deep Ink. This is the single most important dark-mode invariant:
    /// a hardcoded white foreground on a primary button vanishes in dark.
    @Test("Primary action flips in dark mode")
    func primaryFlipsInDarkMode() {
        expectToken(.cSignal500, light: (16, 28, 44), dark: (247, 247, 243), name: "primary fill")
        expectToken(.cOnSignal, light: (255, 255, 255), dark: (16, 19, 26), name: "on-primary foreground")
    }

    // MARK: - Semantic layer

    /// Light: page is warm white, cards are pure white (cards lift off paper).
    /// Dark: page is Deep Ink, cards step UP into Deep Navy.
    @Test("Surfaces elevate in dark mode")
    func surfacesElevate() {
        expectToken(.cBg, light: (247, 247, 243), dark: (16, 19, 26), name: "page")
        expectToken(.cSurface1, light: (255, 255, 255), dark: (16, 28, 44), name: "card")
    }

    @Test("Text ramp")
    func textRamp() {
        expectToken(.cText, light: (16, 19, 26), dark: (247, 247, 243), name: "primary text")
        expectToken(.cTextSoft, light: (79, 106, 126), dark: (169, 188, 204), name: "secondary text")
        expectToken(.cTextFaint, light: (107, 128, 147), dark: (129, 149, 166), name: "faint text")
    }

    /// `soft` must stay brighter than `faint` in dark mode. Getting that
    /// backwards inverts the entire emphasis ramp.
    @Test("Dark emphasis ramp ordering")
    func darkEmphasisOrdering() {
        let soft = RIVAColorToken.cTextSoft.pair.dark
        let faint = RIVAColorToken.cTextFaint.pair.dark
        let softLuma = soft.red + soft.green + soft.blue
        let faintLuma = faint.red + faint.green + faint.blue
        #expect(softLuma > faintLuma, "text-soft must be brighter than text-faint in dark")
    }

    // MARK: - Financial semantics

    /// Financial colour is meaning, not decoration. Positive and negative must
    /// never resolve to the same colour.
    @Test("Financial semantic tokens")
    func financialSemantics() {
        expectToken(.cFinPositive, light: (46, 119, 82), dark: (133, 202, 165), name: "positive")
        expectToken(.cFinNegative, light: (143, 51, 44), dark: (232, 140, 131), name: "negative")
        #expect(RIVAColorToken.cFinPositive.pair.light != RIVAColorToken.cFinNegative.pair.light)
    }

    /// A forecast must never look as certain as a fact, so the forecast token is
    /// the coolest of the Advisor five.
    @Test("Advisor severity tokens")
    func advisorSeverity() {
        expectToken(.cAdvisorInsight, light: (16, 28, 44), dark: (247, 247, 243), name: "insight")
        expectToken(.cAdvisorForecast, light: (126, 147, 167), dark: (126, 151, 173), name: "forecast")
        expectToken(.cAdvisorCritical, light: (143, 51, 44), dark: (232, 140, 131), name: "critical")
    }

    // MARK: - Scalar tokens

    @Test("Radius scale")
    func radiusScale() {
        #expect(RIVARadius.xs.value == 6)
        #expect(RIVARadius.sm.value == 8)
        #expect(RIVARadius.md.value == 12)
        #expect(RIVARadius.lg.value == 16)
        #expect(RIVARadius.xl.value == 20)
        #expect(RIVARadius.xxl.value == 28)
        #expect(RIVARadius.pill.value == 9999)
    }

    @Test("Spacing scale")
    func spacingScale() {
        #expect(RIVASpacing.s1.value == 4)
        #expect(RIVASpacing.s2.value == 8)
        #expect(RIVASpacing.s3.value == 12)
        #expect(RIVASpacing.s4.value == 16)
        #expect(RIVASpacing.s6.value == 24)
        #expect(RIVASpacing.s8.value == 32)
        #expect(RIVASpacing.s16.value == 64)
    }

    /// `--touch-min: 44px` is literally the iOS HIG minimum tap target.
    @Test("Touch minimum is HIG compliant")
    func touchMinimum() {
        #expect(RIVALayout.touchMin == 44)
    }

    @Test("Motion durations")
    func motionDurations() {
        #expect(abs(RIVADuration.fast.seconds - 0.120) < 0.0001)
        #expect(abs(RIVADuration.base.seconds - 0.180) < 0.0001)
        #expect(abs(RIVADuration.moderate.seconds - 0.240) < 0.0001)
        #expect(abs(RIVADuration.slow.seconds - 0.320) < 0.0001)
    }

    /// Nothing past 320ms: this is an accounting app, not a marketing site.
    @Test("No duration exceeds the spec")
    func noDurationExceedsSpec() {
        for duration in RIVADuration.allCases {
            #expect(duration.seconds <= 0.320)
        }
    }

    // MARK: - Typography scale

    /// The real type floor is 10pt and nothing exceeds 28pt except auth.
    @Test("Type scale bounds")
    func typeScaleBounds() {
        for role in RIVATextRole.allCases {
            #expect(role.size >= 10)
            #expect(role.size <= 28)
        }
        #expect(RIVATextRole.pageTitle.size == 17)
        #expect(RIVATextRole.body.size == 13)
        #expect(RIVATextRole.authWelcome.size == 28)
    }

    /// Line height ≥1.3 below 14pt, and 1.5 for body copy.
    @Test("Line height rules")
    func lineHeightRules() {
        for role in RIVATextRole.allCases where role.size < 14 {
            #expect(role.lineHeightMultiple >= 1.3, "\(role) line height too tight")
        }
        #expect(RIVATextRole.body.lineHeightMultiple >= 1.5)
    }

    // MARK: - Glass

    /// Glass translucency is FIXED, not inverted: only the tint changes.
    @Test("Glass material constants")
    func glassConstants() {
        #expect(abs(RIVAGlass.lightAlpha - 0.65) < 0.0001)
        #expect(abs(RIVAGlass.darkAlpha - 0.52) < 0.0001)
        #expect(RIVAGlass.navBlur == 20)
        #expect(RIVAGlass.topbarBlur == 18)
        #expect(abs(RIVAGlass.lightBorderAlpha - 0.5) < 0.0001)
        #expect(abs(RIVAGlass.darkBorderAlpha - 0.1) < 0.0001)
    }

    // MARK: - Helpers

    private func expectToken(
        _ token: RIVAColorToken,
        light: (Int, Int, Int),
        dark: (Int, Int, Int),
        name: String
    ) {
        let l = token.pair.light.bytes
        let d = token.pair.dark.bytes
        #expect(l.r == light.0, "\(name) light.r")
        #expect(l.g == light.1, "\(name) light.g")
        #expect(l.b == light.2, "\(name) light.b")
        #expect(d.r == dark.0, "\(name) dark.r")
        #expect(d.g == dark.1, "\(name) dark.g")
        #expect(d.b == dark.2, "\(name) dark.b")
    }
}
