//
//  APIError.swift
//  RIVA
//
//  Typed API errors. Mirrors `ApiError` in `webapp/lib/api/client.ts`, which
//  carries a status code and a message, and adds the cases a native client
//  actually needs to distinguish (cancellation, offline, decoding).
//

import Foundation

public enum APIError: Error, Sendable, Equatable {
    /// A 4xx/5xx response. `status` is the HTTP code, `message` is the backend's
    /// `detail` when present.
    case http(status: Int, message: String)

    /// 401 after a refresh attempt already failed. The session is over.
    case unauthorized

    /// 403. Reachable in practice: RBAC is wired in the backend, so a `viewer`
    /// attempting to confirm a transaction really does get one.
    case forbidden(message: String)

    /// 404.
    case notFound(message: String)

    /// 429 with the server's `Retry-After`, when given.
    case rateLimited(retryAfter: TimeInterval?)

    /// The request exceeded the client timeout.
    case timedOut

    /// No network path / transport failure.
    case transport(String)

    /// The response body did not match the expected model.
    case decoding(String)

    /// The caller cancelled the task. Not a user-facing failure.
    case cancelled

    /// The request was rejected before leaving the device (e.g. no token on a
    /// protected path). Mirrors the web client's defence-in-depth check.
    case missingAuthentication

    /// A response the client cannot interpret.
    case invalidResponse

    /// A human-readable message. Localization of these strings is a Phase 2
    /// concern; the error TYPE is what views should branch on.
    public var message: String {
        switch self {
        case .http(_, let message): return message
        case .unauthorized: return "Your session has ended. Please sign in again."
        case .forbidden(let message): return message
        case .notFound(let message): return message
        case .rateLimited: return "Too many requests. Please wait a moment."
        case .timedOut: return "The request timed out."
        case .transport(let message): return message
        case .decoding(let message): return "Unexpected response from the server. \(message)"
        case .cancelled: return "Cancelled."
        case .missingAuthentication: return "Authentication required."
        case .invalidResponse: return "Invalid response from the server."
        }
    }

    /// Whether the session should be torn down as a result of this error.
    public var endsSession: Bool {
        if case .unauthorized = self { return true }
        return false
    }

    /// Whether a retry could plausibly succeed.
    public var isRetryable: Bool {
        switch self {
        case .timedOut, .transport: return true
        case .http(let status, _): return status >= 500
        case .rateLimited: return true
        default: return false
        }
    }
}
