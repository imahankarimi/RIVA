//
//  RIVALocale.swift
//  RIVA
//
//  The single seam that keeps bilingual typography and direction correct.
//
//  The web does this by setting `dir`/`lang`/`data-locale` on <html> and letting
//  CSS swap `--font-ui`. Native has no cascade, so the locale is a value that
//  every type and layout decision reads. Components never branch on language
//  themselves.
//
//  Two locales only, matching the web: "en" (LTR) and "fa" (RTL). The web's
//  default is English and the user's choice persists in localStorage; here it
//  persists in UserDefaults under the same conceptual key.
//

import Foundation
import SwiftUI

/// The two locales RIVA ships. Deliberately not an open-ended `Locale` — the
/// product supports exactly these, and a closed enum makes exhaustive handling
/// possible.
public enum RIVALocale: String, Sendable, CaseIterable, Identifiable {
    case en
    case fa

    public var id: String { rawValue }

    /// Language direction. Persian is a first-class RTL experience, not an
    /// afterthought.
    public var isRTL: Bool { self == .fa }

    /// SwiftUI layout direction, for `.environment(\.layoutDirection, …)`.
    public var layoutDirection: LayoutDirection { isRTL ? .rightToLeft : .leftToRight }

    /// BCP-47 tag for `Locale` and formatters.
    public var languageTag: String { rawValue }

    /// The `Locale` used for date and number formatting.
    public var foundationLocale: Locale { Locale(identifier: rawValue) }

    /// Display name, matching the web's `localeMeta`.
    public var displayName: String {
        switch self {
        case .en: return "English"
        case .fa: return "فارسی"
        }
    }

    /// The default base currency for a NEW business in this locale, matching
    /// `defaultCurrencyFor` in `webapp/lib/currency/index.ts`.
    /// Persian users overwhelmingly think in Toman; English defaults to USD.
    public var defaultCurrency: RIVACurrency { self == .fa ? .toman : .usd }

    /// Resolve from a stored raw value, defaulting to English like the web.
    public init(stored: String?) {
        self = RIVALocale(rawValue: stored ?? "") ?? .en
    }
}

// MARK: - Persistence

/// Locale persistence. Mirrors the web's `localStorage["ledgerai.locale"]`
/// behaviour: the user's explicit choice wins and is never overridden by the
/// business's own `language` field after login.
public struct RIVALocaleStore {
    public static let storageKey = "ledgerai.locale"

    private let defaults: UserDefaults

    public init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    public var current: RIVALocale {
        get { RIVALocale(stored: defaults.string(forKey: Self.storageKey)) }
        nonmutating set { defaults.set(newValue.rawValue, forKey: Self.storageKey) }
    }
}
