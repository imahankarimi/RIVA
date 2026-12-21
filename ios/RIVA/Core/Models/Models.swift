//
//  Models.swift
//  RIVA
//
//  Codable mirrors of the backend wire contract.
//
//  NOT generated from OpenAPI. Two verified reasons:
//
//  1. `POST /api/auth/refresh` is registered with `include_in_schema=False`
//     (`main.py:504`), so it is absent from /openapi.json — the single most
//     important endpoint in the app would be missing from any generated client.
//  2. `/api/chat`, `/api/chat/resolve` and `/api/chat/confirm` have no
//     `response_model`, so they return untyped dicts and their real shape is not
//     in the schema at all. The authoritative shape is `webapp/lib/types.ts`.
//
//  These types were written by reading `backend/schemas.py`, `backend/models.py`
//  and `webapp/lib/types.ts`.
//
//  MONEY IS DECODED AS `Decimal` FROM A STRING. The backend serialises
//  `TransactionResponse.amount` as a Decimal (Pydantic v2 emits a JSON string)
//  and `/overview` explicitly `str()`s its figures. A model that expects a JSON
//  number will fail to decode.
//

import Foundation

// MARK: - Auth

/// `AuthResponse` — returned by login, signup AND refresh.
public struct AuthResponse: Codable, Sendable, Equatable {
    public let accessToken: String
    public let tokenType: String
    /// Seconds until the access token expires.
    public let expiresIn: Int
    public let refreshToken: String
    /// Seconds until the refresh token (the whole session) expires.
    public let refreshExpiresIn: Int
    public let user: AuthUser
    public let business: AuthBusiness

    enum CodingKeys: String, CodingKey {
        case accessToken = "access_token"
        case tokenType = "token_type"
        case expiresIn = "expires_in"
        case refreshToken = "refresh_token"
        case refreshExpiresIn = "refresh_expires_in"
        case user, business
    }
}

public struct AuthUser: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let email: String
    public let firstName: String?
    public let lastName: String?
    public let isVerified: Bool

    enum CodingKeys: String, CodingKey {
        case id, email
        case firstName = "first_name"
        case lastName = "last_name"
        case isVerified = "is_verified"
    }

    public var fullName: String? {
        let parts = [firstName, lastName].compactMap { $0 }.filter { !$0.isEmpty }
        return parts.isEmpty ? nil : parts.joined(separator: " ")
    }
}

public struct AuthBusiness: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let name: String
    public let language: String
    public let baseCurrency: RIVACurrency

    enum CodingKeys: String, CodingKey {
        case id, name, language
        case baseCurrency = "base_currency"
    }
}

/// `CurrentUserResponse` — `GET /api/auth/me`.
public struct CurrentUser: Codable, Sendable, Equatable {
    public let id: String
    public let email: String
    public let firstName: String?
    public let lastName: String?
    public let isVerified: Bool
    public let business: AuthBusiness
    public let businesses: [BusinessSummary]

    enum CodingKeys: String, CodingKey {
        case id, email
        case firstName = "first_name"
        case lastName = "last_name"
        case isVerified = "is_verified"
        case business, businesses
    }
}

// MARK: - Business

public struct BusinessSummary: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let name: String
    public let language: String
    public let baseCurrency: RIVACurrency
    public let isCurrent: Bool

    enum CodingKeys: String, CodingKey {
        case id, name, language
        case baseCurrency = "base_currency"
        case isCurrent = "is_current"
    }
}

// MARK: - Accounts

/// `AccountResponse`. `balance` is a Decimal serialised as a JSON string.
public struct Account: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let code: String?
    public let name: String
    public let accountType: AccountType
    public let balance: Decimal

    enum CodingKeys: String, CodingKey {
        case id, code, name
        case accountType = "account_type"
        case balance
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        code = try c.decodeIfPresent(String.self, forKey: .code)
        name = try c.decode(String.self, forKey: .name)
        accountType = try c.decode(AccountType.self, forKey: .accountType)
        balance = try c.decodeDecimal(forKey: .balance)
    }
}

/// `account_type` is a `String(20)` column with no DB constraint; the enum lives
/// only in `schemas.AccountType`. Decoding is tolerant so an unexpected value
/// from a future backend does not crash the app.
public enum AccountType: String, Codable, Sendable, CaseIterable {
    case asset, liability, equity, revenue, expense
    case unknown

    public init(from decoder: Decoder) throws {
        let raw = try decoder.singleValueContainer().decode(String.self)
        self = AccountType(rawValue: raw) ?? .unknown
    }
}

// MARK: - Transactions

/// `TransactionResponse`. `amount` is a Decimal-as-string; `date` is naive UTC.
public struct Transaction: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let description: String
    public let category: String
    public let date: Date
    public let amount: Decimal
    public let currency: RIVACurrency
    public let status: String

    enum CodingKeys: String, CodingKey {
        case id, description, category, date, amount, currency, status
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        description = try c.decode(String.self, forKey: .description)
        category = try c.decode(String.self, forKey: .category)
        let rawDate = try c.decode(String.self, forKey: .date)
        date = try RIVADateDecoding.requireDate(from: rawDate, field: "date")
        amount = try c.decodeDecimal(forKey: .amount)
        currency = try c.decode(RIVACurrency.self, forKey: .currency)
        status = try c.decode(String.self, forKey: .status)
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(description, forKey: .description)
        try c.encode(category, forKey: .category)
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(secondsFromGMT: 0)
        f.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        try c.encode(f.string(from: date), forKey: .date)
        try c.encode("\(amount)", forKey: .amount)
        try c.encode(currency, forKey: .currency)
        try c.encode(status, forKey: .status)
    }
}

// MARK: - Overview

/// `GET /api/businesses/{id}/overview`. Every figure is a string on the wire
/// because the endpoint explicitly `str()`s them.
public struct BusinessOverview: Codable, Sendable, Equatable {
    public let balance: Decimal
    public let revenue: Decimal
    public let expenses: Decimal
    public let cashFlow: Decimal
    public let currency: RIVACurrency
    public let recentTransactions: [Transaction]

    enum CodingKeys: String, CodingKey {
        case balance, revenue, expenses
        case cashFlow = "cash_flow"
        case currency
        case recentTransactions = "recent_transactions"
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        balance = try c.decodeDecimal(forKey: .balance)
        revenue = try c.decodeDecimal(forKey: .revenue)
        expenses = try c.decodeDecimal(forKey: .expenses)
        cashFlow = try c.decodeDecimal(forKey: .cashFlow)
        currency = try c.decode(RIVACurrency.self, forKey: .currency)
        recentTransactions = try c.decodeIfPresent([Transaction].self, forKey: .recentTransactions) ?? []
    }
}

// MARK: - Chat

/// The assistant's response type. Values actually written by the backend:
/// `answer`, `error`, `confirmation_required`, `missing_information`, plus the
/// legacy `transaction` path.
public enum ChatResponseType: String, Codable, Sendable {
    case answer
    case error
    case confirmationRequired = "confirmation_required"
    case missingInformation = "missing_information"
    case transaction
    case message
    case unknown

    public init(from decoder: Decoder) throws {
        let raw = try decoder.singleValueContainer().decode(String.self)
        self = ChatResponseType(rawValue: raw) ?? .unknown
    }
}

/// A pending accounting action. Shape mirrors `ChatAction` in
/// `webapp/lib/types.ts`, which is the authoritative source — the backend's
/// `AccountingPreview` is declared but the chat routes return untyped dicts.
public struct ChatAction: Codable, Sendable, Equatable {
    public let intent: String
    public let amount: Decimal?
    public let currency: RIVACurrency?
    public let description: String?
    public let category: String?
    public let debitAccountId: String?
    public let creditAccountId: String?
    public let debitAccountLabel: String?
    public let creditAccountLabel: String?
    public let fromAccountId: String?
    public let fromAccountLabel: String?

    enum CodingKeys: String, CodingKey {
        case intent, amount, currency, description, category
        case debitAccountId = "debit_account_id"
        case creditAccountId = "credit_account_id"
        case debitAccountLabel = "debit_account_label"
        case creditAccountLabel = "credit_account_label"
        case fromAccountId = "from_account_id"
        case fromAccountLabel = "from_account_label"
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        intent = try c.decodeIfPresent(String.self, forKey: .intent) ?? ""
        amount = try c.decodeIfPresentDecimal(forKey: .amount)
        currency = try c.decodeIfPresent(RIVACurrency.self, forKey: .currency)
        description = try c.decodeIfPresent(String.self, forKey: .description)
        category = try c.decodeIfPresent(String.self, forKey: .category)
        debitAccountId = try c.decodeIfPresent(String.self, forKey: .debitAccountId)
        creditAccountId = try c.decodeIfPresent(String.self, forKey: .creditAccountId)
        debitAccountLabel = try c.decodeIfPresent(String.self, forKey: .debitAccountLabel)
        creditAccountLabel = try c.decodeIfPresent(String.self, forKey: .creditAccountLabel)
        fromAccountId = try c.decodeIfPresent(String.self, forKey: .fromAccountId)
        fromAccountLabel = try c.decodeIfPresent(String.self, forKey: .fromAccountLabel)
    }
}

/// A downloadable report the assistant produced.
public struct ReportExport: Codable, Sendable, Equatable {
    public let filename: String
    public let format: String
    public let downloadPath: String?

    enum CodingKeys: String, CodingKey {
        case filename, format
        case downloadPath = "download_path"
    }
}

/// `POST /api/chat` response.
public struct ChatResponse: Codable, Sendable, Equatable {
    public let type: ChatResponseType
    public let message: String
    public let action: ChatAction?
    public let transactions: [ChatAction]?
    public let choices: [String]?
    public let conversationId: String?
    public let exports: [ReportExport]?

    enum CodingKeys: String, CodingKey {
        case type, message, action, transactions, choices, exports
        case conversationId = "conversation_id"
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        type = try c.decodeIfPresent(ChatResponseType.self, forKey: .type) ?? .unknown
        message = try c.decodeIfPresent(String.self, forKey: .message) ?? ""
        action = try c.decodeIfPresent(ChatAction.self, forKey: .action)
        transactions = try c.decodeIfPresent([ChatAction].self, forKey: .transactions)
        choices = try c.decodeIfPresent([String].self, forKey: .choices)
        conversationId = try c.decodeIfPresent(String.self, forKey: .conversationId)
        exports = try c.decodeIfPresent([ReportExport].self, forKey: .exports)
    }
}

/// `POST /api/chat/confirm` result.
public struct ConfirmResult: Codable, Sendable, Equatable {
    public let success: Bool
    public let message: String
    public let transactionId: String?
    public let transactionIds: [String]?

    enum CodingKeys: String, CodingKey {
        case success, message
        case transactionId = "transaction_id"
        case transactionIds = "transaction_ids"
    }
}

/// `ConversationSummary` — `GET /api/businesses/{id}/conversations`.
public struct ConversationSummary: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let title: String
    public let updatedAt: Date

    enum CodingKeys: String, CodingKey {
        case id, title
        case updatedAt = "updated_at"
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        title = try c.decode(String.self, forKey: .title)
        let raw = try c.decode(String.self, forKey: .updatedAt)
        updatedAt = try RIVADateDecoding.requireDate(from: raw, field: "updated_at")
    }
}

/// `ConversationMessageResponse` — `GET /api/conversations/{id}/messages`.
public struct ConversationMessage: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let role: String
    public let msgType: String
    public let content: String
    public let action: ChatActionPayload?
    public let createdAt: Date

    enum CodingKeys: String, CodingKey {
        case id, role, content, action
        case msgType = "msg_type"
        case createdAt = "created_at"
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        role = try c.decode(String.self, forKey: .role)
        msgType = try c.decode(String.self, forKey: .msgType)
        content = try c.decode(String.self, forKey: .content)
        action = try c.decodeIfPresent(ChatActionPayload.self, forKey: .action)
        let raw = try c.decode(String.self, forKey: .createdAt)
        createdAt = try RIVADateDecoding.requireDate(from: raw, field: "created_at")
    }
}

/// The persisted `action_json` on a confirmation message. It is a dict with a
/// `transactions` array and a `preview` string, not a single `ChatAction`.
public struct ChatActionPayload: Codable, Sendable, Equatable {
    public let transactions: [ChatAction]?
    public let preview: String?

    enum CodingKeys: String, CodingKey {
        case transactions, preview
    }
}

// MARK: - Decimal decoding helpers

extension KeyedDecodingContainer {
    /// Decode a Decimal that may arrive as a JSON string OR a JSON number.
    ///
    /// The backend emits strings (Pydantic v2 serialises Decimal as a string, and
    /// `/overview` explicitly `str()`s). Accepting both shapes means the client
    /// does not break if a future endpoint returns a number.
    public func decodeDecimal(forKey key: Key) throws -> Decimal {
        if let s = try? decode(String.self, forKey: key) {
            guard let d = Decimal(string: s, locale: Locale(identifier: "en_US_POSIX")) else {
                throw DecodingError.dataCorruptedError(
                    forKey: key, in: self,
                    debugDescription: "Expected a decimal string, got \"\(s)\""
                )
            }
            return d
        }
        if let d = try? decode(Decimal.self, forKey: key) { return d }
        if let i = try? decode(Int.self, forKey: key) { return Decimal(i) }
        if let dbl = try? decode(Double.self, forKey: key) {
            return Decimal(string: String(dbl)) ?? 0
        }
        throw DecodingError.dataCorruptedError(
            forKey: key, in: self,
            debugDescription: "Expected a decimal (string or number)"
        )
    }

    public func decodeIfPresentDecimal(forKey key: Key) throws -> Decimal? {
        guard contains(key), try !decodeNil(forKey: key) else { return nil }
        return try decodeDecimal(forKey: key)
    }
}
