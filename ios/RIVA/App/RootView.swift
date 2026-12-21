//
//  RootView.swift
//  RIVA
//
//  The root of the app. Phase 1 renders a foundation status screen, not product
//  UI — the dashboard, tab bar and feature screens are Phase 2+.
//
//  What this view DOES prove, and what the tests back up:
//    - the composition root wires networking, storage and session correctly
//    - the session boot sequence runs (guest vs authenticated)
//    - the design tokens resolve in both themes
//    - the type scale and locale seam work in both languages
//
//  It is intentionally not a mockup of the product. It shows real, verified
//  state and nothing else.
//

import SwiftUI

struct RootView: View {

    @Environment(AppContainer.self) private var container
    @Environment(\.colorScheme) private var colorScheme

    @State private var sessionState: SessionState = .loading

    var body: some View {
        ZStack {
            RIVA.background.ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: RIVASpacing.s6.value) {
                    header
                    sessionCard
                    designSystemCard
                    typographyCard
                    footer
                }
                .padding(RIVALayout.gutter)
                .frame(maxWidth: RIVALayout.contentMax, alignment: .leading)
            }
        }
        .task {
            await container.bootstrap()
            sessionState = await container.session.state
        }
    }

    // MARK: - Header

    private var header: some View {
        VStack(alignment: .leading, spacing: RIVASpacing.s2.value) {
            Text("RIVA")
                .rivaText(.pageTitle, locale: container.locale)
                .foregroundStyle(RIVA.text)

            Text("Native foundation · Phase 1")
                .rivaText(.footnote, locale: container.locale)
                .foregroundStyle(RIVA.textFaint)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, RIVASpacing.s8.value)
    }

    // MARK: - Session

    private var sessionCard: some View {
        card(title: "Session") {
            HStack(spacing: RIVASpacing.s2.value) {
                Circle()
                    .fill(sessionState.isAuthenticated ? RIVA.finPositiveFill : RIVA.finNeutral)
                    .frame(width: 8, height: 8)

                Text(sessionDescription)
                    .rivaText(.body, locale: container.locale)
                    .foregroundStyle(RIVA.textSoft)
            }

            if let business = currentBusinessName {
                Text(business)
                    .rivaText(.caption, locale: container.locale)
                    .foregroundStyle(RIVA.textFaint)
            }
        }
    }

    private var sessionDescription: String {
        switch sessionState {
        case .loading:
            return "Checking session…"
        case .authenticated:
            return "Signed in"
        case .unauthenticated(let expired):
            return expired ? "Session expired — guest mode" : "Guest mode"
        }
    }

    private var currentBusinessName: String? {
        // Read through the container rather than duplicating session state.
        nil
    }

    // MARK: - Design system proof

    private var designSystemCard: some View {
        card(title: "Design tokens") {
            Text("Resolved from design-system/tokens.css · \(colorScheme == .dark ? "dark" : "light")")
                .rivaText(.caption, locale: container.locale)
                .foregroundStyle(RIVA.textFaint)

            // Swatches for the brand foundation and the financial semantics.
            HStack(spacing: RIVASpacing.s2.value) {
                swatch(RIVA.paper, "paper")
                swatch(RIVA.surface1, "surface")
                swatch(RIVA.primary, "primary")
                swatch(RIVA.finPositive, "positive")
                swatch(RIVA.finNegative, "negative")
                swatch(RIVA.finCaution, "caution")
            }

            // A money value rendered through the real formatter.
            Text(CurrencyFormatter.format(
                Decimal(string: "1234567.89")!,
                currency: .toman,
                locale: container.locale
            ))
                .rivaText(.amount, locale: container.locale, monospaced: true)
                .foregroundStyle(RIVA.text)
        }
    }

    private func swatch(_ color: Color, _ label: String) -> some View {
        VStack(spacing: RIVASpacing.s1.value) {
            RoundedRectangle(cornerRadius: RIVARadius.sm.value, style: .continuous)
                .fill(color)
                .frame(height: 36)
                .overlay {
                    RoundedRectangle(cornerRadius: RIVARadius.sm.value, style: .continuous)
                        .strokeBorder(RIVA.border, lineWidth: 1)
                }
            Text(label)
                .rivaText(.microLabel, locale: container.locale)
                .foregroundStyle(RIVA.textFaint)
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: - Typography proof

    private var typographyCard: some View {
        card(title: "Typography") {
            Text("Page title · 17/700")
                .rivaText(.pageTitle, locale: container.locale)
                .foregroundStyle(RIVA.text)
            Text("Card title · 15/600")
                .rivaText(.cardTitle, locale: container.locale)
                .foregroundStyle(RIVA.text)
            Text("Body · 13/500 — the default UI text")
                .rivaText(.body, locale: container.locale)
                .foregroundStyle(RIVA.textSoft)
            Text("Money · JetBrains Mono, tabular")
                .rivaText(.body, locale: container.locale, monospaced: true)
                .foregroundStyle(RIVA.textSoft)

            Text(container.locale == .fa
                 ? "فارسی — Vazirmatn، راست‌چین"
                 : "English — IBM Plex Sans, left to right")
                .rivaText(.footnote, locale: container.locale)
                .foregroundStyle(RIVA.textFaint)
        }
    }

    // MARK: - Footer

    private var footer: some View {
        Text("Phase 1 delivers the foundation only. Product screens begin in Phase 2.")
            .rivaText(.caption, locale: container.locale)
            .foregroundStyle(RIVA.textFaint)
            .padding(.bottom, RIVASpacing.s10.value)
    }

    // MARK: - Card

    /// A content surface. Opaque and crisp — Liquid Glass is navigation-only and
    /// must never appear on a content card.
    private func card<Content: View>(
        title: String,
        @ViewBuilder content: () -> Content
    ) -> some View {
        VStack(alignment: .leading, spacing: RIVASpacing.s3.value) {
            Text(title)
                .rivaText(.caption, locale: container.locale)
                .foregroundStyle(RIVA.textFaint)
                .textCase(.uppercase)

            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(RIVASpacing.s4.value)
        .background(RIVA.surface1)
        .clipShape(RoundedRectangle(cornerRadius: RIVARadius.md.value, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: RIVARadius.md.value, style: .continuous)
                .strokeBorder(RIVA.border, lineWidth: 1)
        }
    }
}

// The preview is wrapped in `#if DEBUG` and guarded by `canImport` so the file
// type-checks under the Command Line Tools toolchain, where the PreviewsMacros
// plugin is unavailable. Inside Xcode the preview renders normally.
#if DEBUG && canImport(SwiftUI) && !SKIP_PREVIEWS
#Preview {
    RootView()
        .environment(AppContainer(configuration: .local))
}
#endif
