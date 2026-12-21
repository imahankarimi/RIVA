//
//  RIVALayout.swift
//  RIVA
//
//  Radius, spacing and motion. All values come from GeneratedTokens.swift, which
//  is generated from design-system/tokens.css. Nothing here is a new number.
//
//  The web expresses these as Tailwind utilities (`rounded-md`, `gap-4`,
//  `duration-base`). Native code has no utility layer, so these enums are the
//  equivalent seam: a view asks for `.md` or `.space4` and gets the token value.
//

import SwiftUI

// MARK: - Radius

/// Restrained on purpose. Financial UI reads as trustworthy when its corners are
/// tight. Only floating navigation and full-screen sheets reach `.xl` / `.xxl`.
public enum RIVARadius: Sendable, CaseIterable {
    case xs, sm, md, lg, xl, xxl, pill

    public var value: CGFloat {
        switch self {
        case .xs: return CGFloat(RIVAScalarToken.rXs.number ?? 6)
        case .sm: return CGFloat(RIVAScalarToken.rSm.number ?? 8)
        case .md: return CGFloat(RIVAScalarToken.rMd.number ?? 12)
        case .lg: return CGFloat(RIVAScalarToken.rLg.number ?? 16)
        case .xl: return CGFloat(RIVAScalarToken.rXl.number ?? 20)
        case .xxl: return CGFloat(RIVAScalarToken.r2xl.number ?? 28)
        case .pill: return CGFloat(RIVAScalarToken.rPill.number ?? 9999)
        }
    }
}

// MARK: - Spacing

/// A 4pt base grid, matching the web's `--space-*` scale.
public enum RIVASpacing: Sendable, CaseIterable {
    case s1, s2, s3, s4, s5, s6, s8, s10, s12, s16

    public var value: CGFloat {
        switch self {
        case .s1: return CGFloat(RIVAScalarToken.space1.number ?? 4)
        case .s2: return CGFloat(RIVAScalarToken.space2.number ?? 8)
        case .s3: return CGFloat(RIVAScalarToken.space3.number ?? 12)
        case .s4: return CGFloat(RIVAScalarToken.space4.number ?? 16)
        case .s5: return CGFloat(RIVAScalarToken.space5.number ?? 20)
        case .s6: return CGFloat(RIVAScalarToken.space6.number ?? 24)
        case .s8: return CGFloat(RIVAScalarToken.space8.number ?? 32)
        case .s10: return CGFloat(RIVAScalarToken.space10.number ?? 40)
        case .s12: return CGFloat(RIVAScalarToken.space12.number ?? 48)
        case .s16: return CGFloat(RIVAScalarToken.space16.number ?? 64)
        }
    }
}

/// Layout constants that are not on the spacing scale.
public enum RIVALayout {
    /// Page horizontal padding on mobile.
    public static var gutter: CGFloat { CGFloat(RIVAScalarToken.gutter.number ?? 16) }
    /// Vertical rhythm between sections.
    public static var sectionGap: CGFloat { CGFloat(RIVAScalarToken.sectionGap.number ?? 24) }
    /// iOS HIG minimum tap target. The web token is literally named for this.
    public static var touchMin: CGFloat { CGFloat(RIVAScalarToken.touchMin.number ?? 44) }
    /// Top bar height.
    public static var topbarHeight: CGFloat { CGFloat(RIVAScalarToken.topbarH.number ?? 64) }
    /// Floating tab bar height.
    public static var mobileNavHeight: CGFloat { CGFloat(RIVAScalarToken.mobileNavH.number ?? 72) }
    /// Content max width on regular-width layouts.
    public static var contentMax: CGFloat { CGFloat(RIVAScalarToken.contentMax.number ?? 1120) }
}

// MARK: - Motion

/// Short, physical, purposeful. This is an accounting app, not a marketing site;
/// anything past 320ms reads as sluggish on a phone.
public enum RIVADuration: Sendable, CaseIterable {
    case fast, base, moderate, slow

    /// Seconds, for `Animation`.
    public var seconds: Double {
        switch self {
        case .fast: return (RIVAScalarToken.durFast.number ?? 120) / 1000
        case .base: return (RIVAScalarToken.durBase.number ?? 180) / 1000
        case .moderate: return (RIVAScalarToken.durModerate.number ?? 240) / 1000
        case .slow: return (RIVAScalarToken.durSlow.number ?? 320) / 1000
        }
    }
}

public enum RIVAAnimation {
    /// `--ease-riva: cubic-bezier(0.16, 1, 0.3, 1)` — the house curve.
    public static var riva: Animation {
        .timingCurve(0.16, 1, 0.3, 1, duration: RIVADuration.base.seconds)
    }

    /// `--ease-standard: cubic-bezier(0.4, 0, 0.2, 1)`.
    public static var standard: Animation {
        .timingCurve(0.4, 0, 0.2, 1, duration: RIVADuration.base.seconds)
    }

    public static func riva(_ duration: RIVADuration) -> Animation {
        .timingCurve(0.16, 1, 0.3, 1, duration: duration.seconds)
    }

    public static func standard(_ duration: RIVADuration) -> Animation {
        .timingCurve(0.4, 0, 0.2, 1, duration: duration.seconds)
    }
}

// MARK: - Convenience

extension View {
    public func rivaRadius(_ radius: RIVARadius) -> some View {
        clipShape(RoundedRectangle(cornerRadius: radius.value, style: .continuous))
    }

    public func rivaPadding(_ spacing: RIVASpacing, edges: Edge.Set = .all) -> some View {
        padding(edges, spacing.value)
    }
}
