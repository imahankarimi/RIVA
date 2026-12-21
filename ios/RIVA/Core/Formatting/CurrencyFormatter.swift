//
//  CurrencyFormatter.swift
//  RIVA
//
//  Port of `webapp/lib/currency/index.ts`. That file is the source of truth; this
//  is a faithful translation, not a reinterpretation.
//
//  THE CONTRACT (docs/DESIGN_SYSTEM.md §9.1):
//
//  1. A business has exactly ONE base currency, chosen at signup and permanent.
//  2. There is NO currency conversion anywhere. Every amount renders in the base
//     currency, as-is.
//  3. IRR and TOMAN are DISTINCT ledger units at a fixed 10:1 ratio, not two
//     names for one thing. RIVA treats 10,000 تومان and 10,000 ریال as genuinely
//     different amounts. The 10:1 scaling exists only in the AI's natural
//     language parser, never in display.
//  4. IRR and TOMAN round to whole units — they have no meaningful minor unit.
//     USD/EUR/GBP always show exactly two decimals.
//  5. Persian shows the natural Persian name (تومان / ریال); English shows the
//     ISO code. Never show "IRR" to a Persian user.
//  6. Grouping is computed with en-US, THEN Persian digits are substituted. This
//     keeps grouping as 1,234,567 in both locales.
//  7. Signed values use U+2212 MINUS SIGN, not a hyphen, so columns align.
//
//  MONEY IS `Decimal`. Never `Double`. The backend stores Numeric(20,2) and the
//  repo bans floats for money; a Double cannot represent large IRR amounts
//  exactly and will silently corrupt them.
//

import Foundation

// MARK: - Currency

/// The five supported ledger units, mirroring `SUPPORTED_CURRENCIES` in
/// `backend/schemas.py` and `BackendCurrency` in `webapp/lib/currency/index.ts`.
public enum RIVACurrency: String, Sendable, CaseIterable, Identifiable, Codable {
    case toman = "TOMAN"
    case irr = "IRR"
    case usd = "USD"
    case eur = "EUR"
    case gbp = "GBP"

    public var id: String { rawValue }

    /// Order matches the web's `SUPPORTED_CURRENCIES` array.
    public static var supported: [RIVACurrency] { [.toman, .irr, .usd, .eur, .gbp] }

    /// Currencies with no meaningful minor unit: always whole units.
    public var isWholeUnit: Bool { self == .irr || self == .toman }

    /// Symbol for the Latin-symbol currencies. IRR/TOMAN have none — they use a
    /// trailing name instead.
    public var symbol: String? {
        switch self {
        case .usd: return "$"
        case .eur: return "€"
        case .gbp: return "£"
        case .irr, .toman: return nil
        }
    }

    /// English display name, matching `CURRENCY_META`.
    public var name: String {
        switch self {
        case .toman: return "Iranian Toman"
        case .irr: return "Iranian Rial"
        case .usd: return "US Dollar"
        case .eur: return "Euro"
        case .gbp: return "British Pound"
        }
    }

    /// Persian display name, matching `CURRENCY_META.nameFa`.
    public var nameFa: String {
        switch self {
        case .toman: return "تومان"
        case .irr: return "ریال"
        case .usd: return "دلار آمریکا"
        case .eur: return "یورو"
        case .gbp: return "پوند انگلیس"
        }
    }

    /// The trailing label used by `formatCurrency` for whole-unit currencies.
    /// Persian gets the natural name; English gets the ISO code.
    func label(for locale: RIVALocale) -> String {
        locale == .fa ? nameFa : rawValue
    }
}

// MARK: - Persian digits

/// Persian digit substitution. Mirrors `toPersianDigits` in the web currency lib.
///
/// This is applied AFTER grouping so that separators stay in the en-US positions
/// and the string reads identically in both locales apart from the glyphs.
public enum PersianDigits {

    private static let persian: [Character] = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"]

    /// Replace every ASCII digit with its Persian counterpart. Non-digits are
    /// left untouched, including separators and the minus sign.
    public static func convert(_ input: String) -> String {
        var out = String()
        out.reserveCapacity(input.count)
        for ch in input {
            if let ascii = ch.wholeNumberValue, ch.isASCII, ascii >= 0, ascii <= 9 {
                out.append(persian[ascii])
            } else {
                out.append(ch)
            }
        }
        return out
    }

    /// Convert Persian/Arabic-Indic digits back to ASCII. Used when parsing user
    /// input, not for display.
    public static func toASCII(_ input: String) -> String {
        var out = String()
        out.reserveCapacity(input.count)
        for ch in input {
            if let idx = persian.firstIndex(of: ch) {
                out.append(String(idx))
            } else if let arabic = arabicIndicValue(ch) {
                out.append(String(arabic))
            } else {
                out.append(ch)
            }
        }
        return out
    }

    private static func arabicIndicValue(_ ch: Character) -> Int? {
        guard let scalar = ch.unicodeScalars.first else { return nil }
        // U+0660..U+0669 ARABIC-INDIC DIGITS
        let v = scalar.value
        if v >= 0x0660 && v <= 0x0669 { return Int(v - 0x0660) }
        // U+06F0..U+06F9 EXTENDED ARABIC-INDIC DIGITS
        if v >= 0x06F0 && v <= 0x06F9 { return Int(v - 0x06F0) }
        return nil
    }
}

// MARK: - Formatter

/// The only sanctioned way to render a money value.
public enum CurrencyFormatter {

    /// U+2212 MINUS SIGN. Not a hyphen-minus: the spec requires the minus to sit
    /// inside the formatted number so a column of amounts aligns exactly.
    public static let minusSign = "\u{2212}"
    public static let plusSign = "+"

    /// Format an amount for display in the business's own base currency.
    ///
    /// No conversion, no unit switching — the number and currency passed in are
    /// exactly what is shown. Only the *label* changes with locale.
    ///
    ///     format(2_000_000, .irr, .en)   -> "2,000,000 IRR"
    ///     format(2_000_000, .irr, .fa)   -> "۲,۰۰۰,۰۰۰ ریال"
    ///     format(2_000_000, .toman, .fa) -> "۲,۰۰۰,۰۰۰ تومان"
    ///     format(2_000, .usd, .en)       -> "$2,000.00"
    ///
    /// - Parameters:
    ///   - amount: the value, in the currency's own units.
    ///   - currency: the business base currency.
    ///   - locale: drives digit glyphs and the label.
    ///   - signed: prefix `+` or `−` for deltas. Zero is never signed.
    public static func format(
        _ amount: Decimal,
        currency: RIVACurrency,
        locale: RIVALocale,
        signed: Bool = false
    ) -> String {
        let sign: String
        if amount < 0 {
            // A negative amount ALWAYS carries U+2212, whether or not `signed`
            // was requested. `signed` only adds a `+` for positive deltas.
            //
            // This corrects a bug in the web implementation: `formatCurrency`
            // there computes `opts.signed && amount !== 0 ? (amount > 0 ? "+" : "−") : ""`,
            // which drops the minus entirely when `signed` is false — so a
            // negative amount renders as a positive-looking number. The spec
            // (docs/DESIGN_SYSTEM.md §3.4 and §9.2) requires the minus to stay
            // inside the formatted number so columns align, with no exception
            // for the unsigned case. The iOS client follows the spec.
            sign = minusSign
        } else if signed && amount > 0 {
            sign = plusSign
        } else {
            sign = ""
        }

        let magnitude = amount < 0 ? -amount : amount

        if currency.isWholeUnit {
            // Whole units: round to the nearest unit, then group with en-US so
            // separators are stable, then substitute Persian digits if needed.
            let rounded = roundToWhole(magnitude)
            let grouped = groupInteger(rounded)
            let digits = locale == .fa ? PersianDigits.convert(grouped) : grouped
            return "\(sign)\(digits) \(currency.label(for: locale))"
        }

        // Two-decimal currencies: always exactly two fraction digits.
        let grouped = groupWithTwoDecimals(magnitude)
        let digits = locale == .fa ? PersianDigits.convert(grouped) : grouped
        return "\(sign)\(currency.symbol ?? "")\(digits)"
    }

    /// Convenience for `Double` call sites. Converts through `Decimal` and is
    /// therefore lossy for very large values — prefer the `Decimal` overload.
    public static func format(
        _ amount: Double,
        currency: RIVACurrency,
        locale: RIVALocale,
        signed: Bool = false
    ) -> String {
        format(Decimal(string: String(amount)) ?? 0, currency: currency, locale: locale, signed: signed)
    }

    /// Renders just the number, no symbol or label — for compact chart axes.
    /// Mirrors `formatNumber` in the web lib.
    public static func formatNumber(_ value: Decimal, locale: RIVALocale) -> String {
        let rounded = roundToWhole(value < 0 ? -value : value)
        let grouped = groupInteger(rounded)
        let digits = locale == .fa ? PersianDigits.convert(grouped) : grouped
        return value < 0 ? minusSign + digits : digits
    }

    // MARK: - Internals

    /// Round half-away-from-zero to a whole unit, matching `Math.round` on a
    /// positive magnitude.
    static func roundToWhole(_ magnitude: Decimal) -> Decimal {
        var input = magnitude
        var rounded = Decimal()
        NSDecimalRound(&rounded, &input, 0, .plain)
        return rounded
    }

    /// Group an integer Decimal with en-US separators: 1234567 -> "1,234,567".
    static func groupInteger(_ value: Decimal) -> String {
        let formatter = NumberFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.numberStyle = .decimal
        formatter.usesGroupingSeparator = true
        formatter.groupingSeparator = ","
        formatter.maximumFractionDigits = 0
        formatter.minimumFractionDigits = 0
        return formatter.string(from: value as NSDecimalNumber) ?? "0"
    }

    /// Group with exactly two fraction digits: 2000 -> "2,000.00".
    static func groupWithTwoDecimals(_ value: Decimal) -> String {
        let formatter = NumberFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.numberStyle = .decimal
        formatter.usesGroupingSeparator = true
        formatter.groupingSeparator = ","
        formatter.decimalSeparator = "."
        formatter.minimumFractionDigits = 2
        formatter.maximumFractionDigits = 2
        return formatter.string(from: value as NSDecimalNumber) ?? "0.00"
    }
}
