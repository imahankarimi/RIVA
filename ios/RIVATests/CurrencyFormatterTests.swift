//
//  CurrencyFormatterTests.swift
//  RIVATests
//
//  The formatting contract from `docs/DESIGN_SYSTEM.md` §9.1 and
//  `webapp/lib/currency/index.ts`. These assertions are the parity check against
//  the web implementation: if the web changes, these change with it.
//
//  Uses swift-testing rather than XCTest so the suite runs under the Command
//  Line Tools toolchain (XCTest is not shipped with CLT). The same tests run
//  unchanged in Xcode.
//

import Testing
import Foundation
@testable import RIVACore

@Suite("Currency formatting")
struct CurrencyFormatterTests {

    // MARK: - IRR / TOMAN: whole units, trailing name

    @Test("IRR in English shows the ISO code")
    func irrEnglish() {
        #expect(CurrencyFormatter.format(Decimal(2_000_000), currency: .irr, locale: .en) == "2,000,000 IRR")
    }

    @Test("IRR in Persian shows ریال with Persian digits")
    func irrPersian() {
        #expect(CurrencyFormatter.format(Decimal(2_000_000), currency: .irr, locale: .fa) == "۲,۰۰۰,۰۰۰ ریال")
    }

    @Test("TOMAN in Persian shows تومان")
    func tomanPersian() {
        #expect(CurrencyFormatter.format(Decimal(2_000_000), currency: .toman, locale: .fa) == "۲,۰۰۰,۰۰۰ تومان")
    }

    /// The spec is explicit: never show the literal "IRR" to a Persian user.
    @Test("Persian never shows the ISO code")
    func persianNeverShowsISOCode() {
        let output = CurrencyFormatter.format(Decimal(1_500_000), currency: .irr, locale: .fa)
        #expect(!output.contains("IRR"))
        #expect(output.contains("ریال"))
    }

    /// IRR and TOMAN are distinct ledger units at a fixed 10:1 ratio. Display
    /// must NOT convert between them.
    @Test("Toman and Rial are not converted")
    func tomanAndRialAreNotConverted() {
        #expect(CurrencyFormatter.format(Decimal(10_000), currency: .toman, locale: .en) == "10,000 TOMAN")
        #expect(CurrencyFormatter.format(Decimal(10_000), currency: .irr, locale: .en) == "10,000 IRR")
    }

    @Test("Whole-unit currencies round to the nearest unit")
    func wholeUnitRounding() {
        #expect(CurrencyFormatter.format(Decimal(string: "1234.6")!, currency: .toman, locale: .en) == "1,235 TOMAN")
        #expect(CurrencyFormatter.format(Decimal(string: "1234.4")!, currency: .toman, locale: .en) == "1,234 TOMAN")
    }

    // MARK: - USD / EUR / GBP

    @Test("USD in English")
    func usdEnglish() {
        #expect(CurrencyFormatter.format(Decimal(2000), currency: .usd, locale: .en) == "$2,000.00")
    }

    @Test("USD in Persian keeps the symbol and converts digits")
    func usdPersian() {
        #expect(CurrencyFormatter.format(Decimal(2000), currency: .usd, locale: .fa) == "$۲,۰۰۰.۰۰")
    }

    @Test("EUR and GBP symbols")
    func eurAndGbp() {
        #expect(CurrencyFormatter.format(Decimal(1500), currency: .eur, locale: .en) == "€1,500.00")
        #expect(CurrencyFormatter.format(Decimal(1500), currency: .gbp, locale: .en) == "£1,500.00")
    }

    @Test("Two-decimal currencies always show two decimals")
    func twoDecimals() {
        #expect(CurrencyFormatter.format(Decimal(5), currency: .usd, locale: .en) == "$5.00")
        #expect(CurrencyFormatter.format(Decimal(string: "5.5")!, currency: .usd, locale: .en) == "$5.50")
    }

    // MARK: - Sign

    /// U+2212 MINUS SIGN, not a hyphen. Columns of amounts must align.
    @Test("Negative uses U+2212, not a hyphen")
    func negativeUsesUnicodeMinus() {
        let output = CurrencyFormatter.format(Decimal(-1500), currency: .usd, locale: .en)
        #expect(output == "\u{2212}$1,500.00")
        #expect(!output.contains("-"), "must not use an ASCII hyphen")
        #expect(output.contains("\u{2212}"))
    }

    @Test("Signed prefixes plus and minus")
    func signedPrefixes() {
        #expect(CurrencyFormatter.format(Decimal(500), currency: .usd, locale: .en, signed: true) == "+$500.00")
        #expect(CurrencyFormatter.format(Decimal(-500), currency: .usd, locale: .en, signed: true) == "\u{2212}$500.00")
    }

    @Test("Zero is never signed")
    func zeroNeverSigned() {
        #expect(CurrencyFormatter.format(Decimal(0), currency: .usd, locale: .en, signed: true) == "$0.00")
    }

    // MARK: - Grouping before digit substitution

    /// Grouping is computed with en-US, THEN Persian digits are substituted, so
    /// separators stay in the same positions in both locales.
    @Test("Grouping positions match across locales")
    func groupingPositionsMatch() {
        let en = CurrencyFormatter.format(Decimal(1_234_567), currency: .toman, locale: .en)
        let fa = CurrencyFormatter.format(Decimal(1_234_567), currency: .toman, locale: .fa)

        #expect(en == "1,234,567 TOMAN")
        #expect(fa == "۱,۲۳۴,۵۶۷ تومان")
        #expect(en.filter { $0 == "," }.count == fa.filter { $0 == "," }.count)
    }

    /// A value that would lose precision as a Double.
    @Test("Large amounts keep exact precision")
    func largeAmountPrecision() {
        let amount = Decimal(string: "12345678901234567.89")!
        #expect(CurrencyFormatter.format(amount, currency: .usd, locale: .en) == "$12,345,678,901,234,567.89")
    }

    // MARK: - Persian digits

    @Test("Persian digit conversion")
    func persianDigits() {
        #expect(PersianDigits.convert("0123456789") == "۰۱۲۳۴۵۶۷۸۹")
    }

    @Test("Persian digit conversion leaves separators and signs alone")
    func persianDigitsSeparators() {
        #expect(PersianDigits.convert("1,234.56") == "۱,۲۳۴.۵۶")
        #expect(PersianDigits.convert("\u{2212}42") == "\u{2212}۴۲")
    }

    @Test("Persian digits round trip")
    func persianRoundTrip() {
        #expect(PersianDigits.toASCII("۱۲۳۴۵۶۷۸۹۰") == "1234567890")
    }

    // MARK: - Locale default currency

    /// `defaultCurrencyFor`: Persian users think in Toman, English defaults to USD.
    @Test("Default currency follows locale")
    func defaultCurrencyForLocale() {
        #expect(RIVALocale.fa.defaultCurrency == .toman)
        #expect(RIVALocale.en.defaultCurrency == .usd)
    }

    @Test("formatNumber has no symbol or label")
    func formatNumber() {
        #expect(CurrencyFormatter.formatNumber(Decimal(1234), locale: .en) == "1,234")
        #expect(CurrencyFormatter.formatNumber(Decimal(1234), locale: .fa) == "۱,۲۳۴")
    }
}
