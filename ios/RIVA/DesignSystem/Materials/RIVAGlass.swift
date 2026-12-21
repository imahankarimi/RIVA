//
//  RIVAGlass.swift
//  RIVA
//
//  Liquid Glass is RIVA's one indulgence, and it is a NAVIGATION material only.
//
//  The rules from `design-system/glass.ts`, which this file implements natively:
//
//    1. NAVIGATION ONLY. Cards, tables, forms and money surfaces stay opaque and
//       crisp. Glass on content surfaces is how a UI starts looking cheap.
//    2. ONE MATERIAL. Topbar and tab bar share the same recipe so the app reads
//       as a single physical system.
//    3. IT DOES NOT INVERT. Under dark only the TINT changes. Blur, translucency
//       and border strength are properties of the material, not the theme.
//    4. IT CARRIES ITS OWN TEXT. Because the fill is a fixed brand material,
//       content on it uses the fixed deep-ink / warm-white constants rather than
//       the theme-dependent ink / onSignal tokens.
//
//  NATIVE ADVANTAGE: the web approximates this with backdrop-filter and a
//  hand-drawn specular gradient. iOS has real materials, so `.ultraThinMaterial`
//  gives correct light refraction for free. The fixed translucency values from
//  tokens.css are preserved as the tint strength.
//

import SwiftUI

/// The glass material, scoped to navigation.
public enum RIVAGlass {

    /// Translucency of the glass fill in light mode (`--glass-bg-light-alpha`).
    public static var lightAlpha: Double {
        RIVAScalarToken.glassBgLightAlpha.number ?? 0.65
    }

    /// Translucency of the glass fill in dark mode (`--glass-bg-dark-alpha`).
    public static var darkAlpha: Double {
        RIVAScalarToken.glassBgDarkAlpha.number ?? 0.52
    }

    /// Blur radius for the floating nav (`--glass-blur`, 20px).
    public static var navBlur: CGFloat {
        CGFloat(RIVAScalarToken.glassBlur.number ?? 20)
    }

    /// Blur radius for the top bar (`--glass-blur-topbar`, 18px).
    public static var topbarBlur: CGFloat {
        CGFloat(RIVAScalarToken.glassBlurTopbar.number ?? 18)
    }

    /// Border strength in light mode (`--glass-border-light-alpha`, 0.5).
    public static var lightBorderAlpha: Double {
        RIVAScalarToken.glassBorderLightAlpha.number ?? 0.5
    }

    /// Border strength in dark mode (`--glass-border-dark-alpha`, 0.1).
    public static var darkBorderAlpha: Double {
        RIVAScalarToken.glassBorderDarkAlpha.number ?? 0.1
    }

    /// Specular highlight strength (`--glass-specular-light-alpha`, 0.45).
    public static var lightSpecularAlpha: Double {
        RIVAScalarToken.glassSpecularLightAlpha.number ?? 0.45
    }

    /// Specular highlight strength in dark (`--glass-specular-dark-alpha`, 0.15).
    public static var darkSpecularAlpha: Double {
        RIVAScalarToken.glassSpecularDarkAlpha.number ?? 0.15
    }

    /// The fixed brand constants the glass carries its own text in.
    /// These are NOT theme tokens: the material is a fixed brand surface.
    public static var lightText: Color { Color(red: 16 / 255, green: 19 / 255, blue: 26 / 255) }   // deep ink
    public static var darkText: Color { Color(red: 247 / 255, green: 247 / 255, blue: 243 / 255) } // warm white
}

// MARK: - Modifier

/// Applies the navigation glass treatment: material fill, hairline border,
/// continuous corner radius, and the specular top-edge highlight.
///
/// Use this ONLY on navigation chrome. Not on cards.
public struct RIVAGlassSurface: ViewModifier {
    @Environment(\.colorScheme) private var scheme

    let radius: RIVARadius

    public func body(content: Content) -> some View {
        let isDark = scheme == .dark
        let borderAlpha = isDark ? RIVAGlass.darkBorderAlpha : RIVAGlass.lightBorderAlpha
        let specularAlpha = isDark ? RIVAGlass.darkSpecularAlpha : RIVAGlass.lightSpecularAlpha

        content
            .background {
                // A real iOS material, tinted to the token's translucency.
                RoundedRectangle(cornerRadius: radius.value, style: .continuous)
                    .fill(.ultraThinMaterial)
                    .overlay {
                        RoundedRectangle(cornerRadius: radius.value, style: .continuous)
                            .fill(
                                (isDark ? RIVA.surface1 : Color.white)
                                    .opacity(isDark ? RIVAGlass.darkAlpha : RIVAGlass.lightAlpha)
                            )
                    }
                    .overlay {
                        // Specular: a soft radial highlight along the top edge,
                        // standing in for light catching a curved glass edge.
                        // It is the detail that separates "blurred rectangle"
                        // from "glass". Keep it subtle.
                        RoundedRectangle(cornerRadius: radius.value, style: .continuous)
                            .fill(
                                RadialGradient(
                                    colors: [
                                        (isDark ? RIVAGlass.darkText : Color.white)
                                            .opacity(specularAlpha),
                                        .clear,
                                    ],
                                    center: UnitPoint(x: 0.5, y: -0.3),
                                    startRadius: 0,
                                    endRadius: 220
                                )
                            )
                            .blendMode(.plusLighter)
                            .allowsHitTesting(false)
                    }
                    .overlay {
                        RoundedRectangle(cornerRadius: radius.value, style: .continuous)
                            .strokeBorder(
                                (isDark ? Color.white : Color.white).opacity(borderAlpha),
                                lineWidth: 1
                            )
                    }
            }
    }
}

extension View {
    /// Apply the navigation glass material. Navigation chrome only.
    public func rivaGlass(radius: RIVARadius = .xxl) -> some View {
        modifier(RIVAGlassSurface(radius: radius))
    }
}
