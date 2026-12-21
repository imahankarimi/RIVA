//
//  RefreshCoordinator.swift
//  RIVA
//
//  THE most important correctness requirement in the whole client.
//
//  WHY
//  ---
//  The backend rotates refresh tokens and treats reuse as an attack:
//
//    `backend/auth.py:305-369` — `rotate_session` replaces the session's `jti`.
//    Presenting an already-rotated token revokes the ENTIRE session with
//    `401 "Refresh token reuse detected"`.
//
//  So if two requests both receive a 401 and both call `/api/auth/refresh`, the
//  second one presents a token that the first has already rotated, and the user
//  is signed out. This is not theoretical: any screen that loads two endpoints
//  in parallel will hit it the first time the access token expires.
//
//  The web solves it with a single-flight promise (`webapp/lib/api/client.ts`
//  `refreshInFlight`). This is the Swift concurrency equivalent: an `actor`
//  holding the one in-flight refresh `Task`, which every caller awaits.
//
//  The actor guarantees that check-and-set of `inFlight` is atomic, so exactly
//  one network refresh happens no matter how many callers arrive concurrently.
//

import Foundation

/// Performs the actual token exchange. Injected so tests can count calls without
/// a network.
public protocol TokenRefresher: Sendable {
    /// Exchange a refresh token for a new session.
    func refresh(with refreshToken: String) async throws -> AuthResponse
}

/// Coordinates refresh so that concurrent 401s share exactly one exchange.
public actor RefreshCoordinator {

    private let refresher: TokenRefresher
    private let store: SecureStore

    /// The single in-flight refresh. `nil` when idle.
    private var inFlight: Task<AuthResponse, Error>?

    /// Number of refreshes actually performed. Exposed for tests and diagnostics.
    private(set) var refreshCount: Int = 0

    public init(refresher: TokenRefresher, store: SecureStore) {
        self.refresher = refresher
        self.store = store
    }

    /// Obtain a fresh session, joining an in-flight refresh if one exists.
    ///
    /// - Parameter staleToken: the access token that just failed. Used only for
    ///   logging/diagnostics; the refresh itself uses the stored refresh token.
    /// - Throws: `APIError.unauthorized` when there is no refresh token or the
    ///   exchange fails.
    public func refreshSession(staleToken: String? = nil) async throws -> AuthResponse {
        // If a refresh is already running, await it instead of starting another.
        if let existing = inFlight {
            return try await existing.value
        }

        guard let refreshToken = try store.get(TokenKey.refresh), !refreshToken.isEmpty else {
            throw APIError.unauthorized
        }

        let task = Task<AuthResponse, Error> { [refresher] in
            try await refresher.refresh(with: refreshToken)
        }
        inFlight = task
        refreshCount += 1

        do {
            let response = try await task.value
            // Persist BOTH rotated tokens before releasing the lock, so a caller
            // that wakes up immediately already sees the new pair.
            try store.set(response.accessToken, for: TokenKey.access)
            try store.set(response.refreshToken, for: TokenKey.refresh)
            inFlight = nil
            return response
        } catch {
            inFlight = nil
            // A failed refresh means the session is unrecoverable: the refresh
            // token was rejected or the session was revoked. Clear both so the
            // app returns to the guest experience rather than retrying forever.
            try? store.delete(TokenKey.access)
            try? store.delete(TokenKey.refresh)
            if let apiError = error as? APIError { throw apiError }
            throw APIError.transport(error.localizedDescription)
        }
    }

    /// True when a refresh is currently running. Diagnostics only.
    public var isRefreshing: Bool { inFlight != nil }

    /// Reset the counter. Tests only.
    public func resetCounter() { refreshCount = 0 }
}
