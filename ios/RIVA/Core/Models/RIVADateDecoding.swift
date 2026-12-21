//
//  RIVADateDecoding.swift
//  RIVA
//
//  The backend returns NAIVE UTC timestamps with no timezone suffix.
//
//  VERIFIED: `main.py:1051` emits `entry.transaction_date.isoformat()` on a
//  column defaulted to `datetime.utcnow()`, and `ConversationSummary.updated_at`
//  is a plain `datetime`. Neither carries a `Z` or an offset.
//
//  This matters more than it looks. `ISO8601DateFormatter` with default options
//  REQUIRES a timezone designator and will return nil for "2026-12-06T14:30:00".
//  A silent nil there shifts every transaction into the wrong month bucket and
//  the reports are wrong without ever erroring.
//
//  Strategy: try the known shapes in order, and interpret any timestamp without
//  an offset as UTC (which is what the backend means).
//

import Foundation

public enum RIVADateDecoding {

    /// A formatter for timestamps WITH an explicit offset, e.g.
    /// "2026-12-06T14:30:00Z" or "2026-12-06T14:30:00+03:30".
    private static let isoWithOffset: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime]
        f.timeZone = TimeZone(secondsFromGMT: 0)
        return f
    }()

    /// A formatter for timestamps with fractional seconds and an offset.
    private static let isoWithFractionalSeconds: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        f.timeZone = TimeZone(secondsFromGMT: 0)
        return f
    }()

    /// Naive datetime shapes the backend can emit. Parsed as UTC.
    private static let naiveFormats: [String] = [
        "yyyy-MM-dd'T'HH:mm:ss.SSSSSS",   // Python microsecond isoformat
        "yyyy-MM-dd'T'HH:mm:ss.SSS",
        "yyyy-MM-dd'T'HH:mm:ss",
        "yyyy-MM-dd'T'HH:mm",
        "yyyy-MM-dd HH:mm:ss.SSSSSS",
        "yyyy-MM-dd HH:mm:ss",
        "yyyy-MM-dd",
    ]

    private static let naiveFormatters: [DateFormatter] = naiveFormats.map { format in
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(secondsFromGMT: 0)
        f.dateFormat = format
        f.isLenient = false
        return f
    }

    /// Parse a backend timestamp. Returns nil only if no known shape matches.
    public static func date(from string: String) -> Date? {
        let trimmed = string.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }

        // Explicit offset first — these are unambiguous.
        if let d = isoWithFractionalSeconds.date(from: trimmed) { return d }
        if let d = isoWithOffset.date(from: trimmed) { return d }

        // Naive shapes, interpreted as UTC (the backend's actual intent).
        for formatter in naiveFormatters {
            if let d = formatter.date(from: trimmed) { return d }
        }

        return nil
    }

    /// Parse and throw a typed error, for use inside `init(from:)`.
    public static func requireDate(from string: String, field: String) throws -> Date {
        guard let d = date(from: string) else {
            throw DecodingError.dataCorrupted(
                DecodingError.Context(
                    codingPath: [],
                    debugDescription:
                        "RIVA date field '\(field)' has an unrecognised format: \"\(string)\". " +
                        "The backend emits naive UTC without a timezone suffix; " +
                        "add the shape to RIVADateDecoding.naiveFormats if this is new."
                )
            )
        }
        return d
    }
}

// MARK: - Property wrapper

/// Decodes a backend date string into a `Date`, tolerating the naive-UTC shape.
@propertyWrapper
public struct RIVADate: Codable, Sendable, Hashable {
    public var wrappedValue: Date

    public init(wrappedValue: Date) {
        self.wrappedValue = wrappedValue
    }

    public init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        let raw = try container.decode(String.self)
        self.wrappedValue = try RIVADateDecoding.requireDate(from: raw, field: decoder.codingPath.last?.stringValue ?? "unknown")
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        // Re-emit in the backend's own naive-UTC shape so round trips are stable.
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(secondsFromGMT: 0)
        f.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        try container.encode(f.string(from: wrappedValue))
    }
}

extension KeyedDecodingContainer {
    /// Decode a `@RIVADate` field.
    public func decode(_ type: RIVADate.Type, forKey key: Key) throws -> RIVADate {
        try decodeIfPresent(type, forKey: key) ?? RIVADate(wrappedValue: Date(timeIntervalSince1970: 0))
    }
}
