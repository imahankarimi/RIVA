//
//  RIVAApp.swift
//  RIVA
//
//  App entry point.
//
//  Phase 1 is the FOUNDATION only. There is deliberately no dashboard, no tab
//  bar, no transactions, no reports and no assistant UI here — those are Phase 2
//  onward. What exists is the composition root: the object graph is built here
//  and nowhere else, so no view ever constructs its own networking or storage.
//

import SwiftUI

@main
struct RIVAApp: App {

    /// The single composition root. Built once at launch.
    @State private var container = AppContainer()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(container)
                // RTL is a foundational requirement, not a retrofit. The layout
                // direction follows the locale for the whole app.
                .environment(\.layoutDirection, container.locale.layoutDirection)
                .environment(\.locale, container.locale.foundationLocale)
                .preferredColorScheme(container.preferredColorScheme)
        }
    }
}

// MARK: - Composition root

/// Owns the long-lived dependencies.
///
/// Kept as a single `@Observable` value rather than scattered singletons so the
/// graph is inspectable and substitutable in tests and previews.
@Observable
final class AppContainer {

    let configuration: APIConfiguration
    let store: SecureStore
    let refreshCoordinator: RefreshCoordinator
    let apiClient: APIClient
    let session: SessionManager

    var locale: RIVALocale {
        didSet { localeStore.current = locale }
    }

    /// Light / dark / system. The web stores this in `ledgerai.theme`; the same
    /// key is used here for symmetry.
    var appearance: RIVAAppearance {
        didSet { UserDefaults.standard.set(appearance.rawValue, forKey: RIVAAppearance.storageKey) }
    }

    private let localeStore: RIVALocaleStore

    init(configuration: APIConfiguration = .fromBundle()) {
        self.configuration = configuration
        self.store = KeychainStore()

        let refresher = APITokenRefresher(configuration: configuration)
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)
        self.refreshCoordinator = coordinator

        let client = APIClient(
            configuration: configuration,
            store: store,
            refreshCoordinator: coordinator
        )
        self.apiClient = client

        self.session = SessionManager(client: client, store: store, coordinator: coordinator)

        let localeStore = RIVALocaleStore()
        self.localeStore = localeStore
        self.locale = localeStore.current
        self.appearance = RIVAAppearance(stored: UserDefaults.standard.string(forKey: RIVAAppearance.storageKey))
    }

    var preferredColorScheme: ColorScheme? { appearance.colorScheme }

    /// Establish the session at launch. Called from `RootView.task`.
    func bootstrap() async {
        await session.restore()
    }
}

// MARK: - Appearance

/// Light / dark / system, mirroring the web's `ledgerai.theme`.
enum RIVAAppearance: String, Sendable, CaseIterable, Identifiable {
    case light
    case dark
    case system

    static let storageKey = "ledgerai.theme"

    var id: String { rawValue }

    init(stored: String?) {
        self = RIVAAppearance(rawValue: stored ?? "") ?? .system
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .light: return .light
        case .dark: return .dark
        case .system: return nil
        }
    }
}
