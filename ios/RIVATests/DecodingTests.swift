//
//  DecodingTests.swift
//  RIVATests
//
//  Decoding the backend's actual wire shapes.
//
//  Two things here are not obvious and will silently corrupt data if wrong:
//
//  1. Money arrives as a JSON STRING, not a number. Pydantic v2 serialises
//     Decimal as a string, and `/overview` explicitly `str()`s its figures.
//  2. Dates arrive as NAIVE UTC with no timezone suffix. `ISO8601DateFormatter`
//     with default options returns nil for them.
//

import Testing
import Foundation
@testable import RIVACore

@Suite("Date decoding")
struct DateDecodingTests {

    /// The exact shape the backend emits: `datetime.utcnow().isoformat()`.
    @Test("Naive UTC datetime")
    func naiveUTCDatetime() throws {
        let date = try #require(RIVADateDecoding.date(from: "2026-12-06T14:30:00"))
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        let c = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: date)
        #expect(c.year == 2026)
        #expect(c.month == 12)
        #expect(c.day == 6)
        #expect(c.hour == 14)
        #expect(c.minute == 30)
    }

    /// Python's isoformat includes microseconds when the value has them.
    @Test("Naive with microseconds")
    func naiveWithMicroseconds() throws {
        let date = try #require(RIVADateDecoding.date(from: "2026-12-06T14:30:00.123456"))
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        #expect(calendar.component(.second, from: date) == 0)
    }

    @Test("Date only")
    func dateOnly() throws {
        let date = try #require(RIVADateDecoding.date(from: "2026-12-06"))
        #expect(date.timeIntervalSince1970 > 0)
    }

    /// An explicit offset must be honoured, not assumed UTC.
    @Test("Explicit offset is respected")
    func explicitOffset() throws {
        let withOffset = try #require(RIVADateDecoding.date(from: "2026-12-06T14:30:00+03:30"))
        let utc = try #require(RIVADateDecoding.date(from: "2026-12-06T11:00:00Z"))
        #expect(abs(withOffset.timeIntervalSince1970 - utc.timeIntervalSince1970) < 1)
    }

    @Test("Zulu timestamp")
    func zulu() throws {
        let date = try #require(RIVADateDecoding.date(from: "2026-12-06T14:30:00Z"))
        #expect(date.timeIntervalSince1970 > 0)
    }

    /// Garbage must return nil rather than a silently wrong date.
    @Test("Invalid strings return nil")
    func invalidStrings() {
        #expect(RIVADateDecoding.date(from: "not a date") == nil)
        #expect(RIVADateDecoding.date(from: "") == nil)
    }

    /// A mis-parsed date shifts every transaction into the wrong month bucket and
    /// the reports are wrong without ever erroring.
    @Test("Month boundary is not shifted")
    func monthBoundary() throws {
        let date = try #require(RIVADateDecoding.date(from: "2026-03-01T00:00:00"))
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        #expect(calendar.component(.month, from: date) == 3, "a month-boundary timestamp must not drift into February")
    }
}

// MARK: - Model decoding

@Suite("Model decoding")
struct ModelDecodingTests {

    private let decoder = JSONDecoder()

    /// The real shape of a transaction: amount is a STRING, date is naive UTC.
    @Test("Transaction decodes string amount and naive date")
    func transactionDecoding() throws {
        let json = """
        {
          "id": "e1",
          "description": "Office rent",
          "category": "Rent",
          "date": "2026-12-01T09:15:00",
          "amount": "-1500000.00",
          "currency": "IRR",
          "status": "posted"
        }
        """.data(using: .utf8)!

        let transaction = try decoder.decode(Transaction.self, from: json)
        #expect(transaction.id == "e1")
        #expect(transaction.amount == Decimal(string: "-1500000.00"))
        #expect(transaction.currency == .irr)
        #expect(transaction.status == "posted")
    }

    /// Amounts must be exact. A Double round-trip would lose this.
    @Test("Transaction amount precision")
    func transactionPrecision() throws {
        let json = """
        {
          "id": "e2", "description": "d", "category": "c",
          "date": "2026-12-01T00:00:00",
          "amount": "12345678901234567.89",
          "currency": "USD", "status": "posted"
        }
        """.data(using: .utf8)!

        let transaction = try decoder.decode(Transaction.self, from: json)
        #expect(transaction.amount == Decimal(string: "12345678901234567.89"))
    }

    /// A JSON number must also decode, so the client does not break if a future
    /// endpoint returns a number instead of a string.
    @Test("Amount as JSON number also decodes")
    func amountAsNumber() throws {
        let json = """
        {
          "id": "e3", "description": "d", "category": "c",
          "date": "2026-12-01T00:00:00",
          "amount": 250.5,
          "currency": "USD", "status": "posted"
        }
        """.data(using: .utf8)!

        let transaction = try decoder.decode(Transaction.self, from: json)
        #expect(transaction.amount == Decimal(string: "250.5"))
    }

    /// `/overview` returns every figure as an explicit string.
    @Test("Overview decodes string figures")
    func overviewDecoding() throws {
        let json = """
        {
          "balance": "5000000.00",
          "revenue": "2000000.00",
          "expenses": "1500000.00",
          "cash_flow": "500000.00",
          "currency": "IRR",
          "recent_transactions": []
        }
        """.data(using: .utf8)!

        let overview = try decoder.decode(BusinessOverview.self, from: json)
        #expect(overview.balance == Decimal(string: "5000000.00"))
        #expect(overview.cashFlow == Decimal(string: "500000.00"))
        #expect(overview.currency == .irr)
        #expect(overview.recentTransactions.isEmpty)
    }

    /// The exact `AuthResponse` shape from `main.py:480-501`.
    @Test("AuthResponse decoding")
    func authResponseDecoding() throws {
        let json = """
        {
          "access_token": "at",
          "token_type": "bearer",
          "expires_in": 1800,
          "refresh_token": "rt",
          "refresh_expires_in": 2592000,
          "user": {
            "id": "u1", "email": "a@b.com",
            "first_name": "Mahan", "last_name": "K",
            "is_verified": true
          },
          "business": {
            "id": "b1", "name": "Acme",
            "language": "en", "base_currency": "USD"
          }
        }
        """.data(using: .utf8)!

        let response = try decoder.decode(AuthResponse.self, from: json)
        #expect(response.accessToken == "at")
        #expect(response.expiresIn == 1800)
        #expect(response.refreshExpiresIn == 2_592_000)
        #expect(response.user.fullName == "Mahan K")
        #expect(response.business.baseCurrency == .usd)
    }

    /// `account_type` is an unconstrained String column; an unknown value must
    /// degrade rather than crash.
    @Test("Unknown account type degrades")
    func unknownAccountType() throws {
        let json = """
        {"id":"a1","code":"1000","name":"Cash","account_type":"contra_asset","balance":"0.00"}
        """.data(using: .utf8)!

        let account = try decoder.decode(Account.self, from: json)
        #expect(account.accountType == .unknown)
    }

    /// The chat response is untyped on the backend, so the client must tolerate
    /// missing optional keys.
    @Test("Chat response tolerates missing keys")
    func chatResponseTolerance() throws {
        let json = """
        {"type":"answer","message":"Your cash flow is positive."}
        """.data(using: .utf8)!

        let response = try decoder.decode(ChatResponse.self, from: json)
        #expect(response.type == .answer)
        #expect(response.transactions == nil)
        #expect(response.conversationId == nil)
    }

    @Test("Chat confirmation required")
    func chatConfirmation() throws {
        let json = """
        {
          "type": "confirmation_required",
          "message": "Record this?",
          "conversation_id": "c1",
          "transactions": [
            {
              "intent": "expense",
              "amount": "250000.00",
              "currency": "IRR",
              "description": "Utilities",
              "debit_account_id": "a1",
              "credit_account_id": "a2"
            }
          ]
        }
        """.data(using: .utf8)!

        let response = try decoder.decode(ChatResponse.self, from: json)
        #expect(response.type == .confirmationRequired)
        #expect(response.transactions?.count == 1)
        #expect(response.transactions?.first?.amount == Decimal(string: "250000.00"))
        #expect(response.conversationId == "c1")
    }

    /// An unrecognised response type must not throw — the backend can add one.
    @Test("Unknown chat type degrades")
    func unknownChatType() throws {
        let json = """
        {"type":"some_future_type","message":"x"}
        """.data(using: .utf8)!

        let response = try decoder.decode(ChatResponse.self, from: json)
        #expect(response.type == .unknown)
    }
}
