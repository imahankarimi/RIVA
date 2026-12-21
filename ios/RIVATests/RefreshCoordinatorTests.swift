//
//  RefreshCoordinatorTests.swift
//  RIVATests
//
//  THE critical test.
//
//  The backend rotates refresh tokens and treats reuse as an attack: presenting
//  an already-rotated token revokes the ENTIRE session
//  (`backend/auth.py:305-369`, `401 "Refresh token reuse detected"`).
//
//  So if five requests all receive a 401 and all call /api/auth/refresh, the
//  first succeeds and the other four present a rotated token, and the user is
//  signed out. The web prevents this with a single-flight promise. This suite
//  proves the Swift actor does the same.
//

import Testing
import Foundation
@testable import RIVACore

// MARK: - Test doubles

/// A refresher that counts calls and can be made slow, so concurrency is real
/// rather than accidental.
final class CountingRefresher: TokenRefresher, @unchecked Sendable {
    private let lock = NSLock()
    private var _callCount = 0
    private var _refreshTokensSeen: [String] = []
    private let delay: Duration
    private let shouldFail: Bool

    init(delay: Duration = .milliseconds(50), shouldFail: Bool = false) {
        self.delay = delay
        self.shouldFail = shouldFail
    }

    var callCount: Int {
        lock.lock(); defer { lock.unlock() }
        return _callCount
    }

    var refreshTokensSeen: [String] {
        lock.lock(); defer { lock.unlock() }
        return _refreshTokensSeen
    }

    func refresh(with refreshToken: String) async throws -> AuthResponse {
        lock.lock()
        _callCount += 1
        let n = _callCount
        _refreshTokensSeen.append(refreshToken)
        lock.unlock()

        try await Task.sleep(for: delay)

        if shouldFail {
            throw APIError.unauthorized
        }

        return AuthResponse(
            accessToken: "new-access-\(n)",
            tokenType: "bearer",
            expiresIn: 1800,
            refreshToken: "new-refresh-\(n)",
            refreshExpiresIn: 2_592_000,
            user: AuthUser(id: "u1", email: "a@b.c", firstName: nil, lastName: nil, isVerified: true),
            business: AuthBusiness(id: "b1", name: "B", language: "en", baseCurrency: .usd)
        )
    }
}

// MARK: - Tests

@Suite("RefreshCoordinator single-flight")
struct RefreshCoordinatorTests {

    private func makeStore() -> InMemorySecureStore {
        let store = InMemorySecureStore()
        try? store.set("old-access", for: TokenKey.access)
        try? store.set("old-refresh", for: TokenKey.refresh)
        return store
    }

    /// THE test: five simultaneous 401s must produce exactly ONE refresh.
    @Test("Five simultaneous refreshes perform exactly one request")
    func fiveSimultaneousRefreshes() async throws {
        let store = makeStore()
        let refresher = CountingRefresher(delay: .milliseconds(80))
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)

        // Fire five concurrent refreshes, as five parallel requests would.
        let results = await withTaskGroup(of: Result<AuthResponse, Error>.self) { group in
            for _ in 0..<5 {
                group.addTask {
                    do {
                        return .success(try await coordinator.refreshSession(staleToken: "old-access"))
                    } catch {
                        return .failure(error)
                    }
                }
            }
            var collected: [Result<AuthResponse, Error>] = []
            for await result in group { collected.append(result) }
            return collected
        }

        // Exactly one network refresh.
        #expect(refresher.callCount == 1, "five concurrent 401s must share ONE refresh")

        // All five callers must succeed.
        #expect(results.count == 5)
        for result in results {
            if case .failure(let error) = result {
                Issue.record("a concurrent caller failed: \(error)")
            }
        }

        // All five must observe the SAME new token pair.
        let accessTokens = try results.map { try $0.get().accessToken }
        #expect(Set(accessTokens).count == 1, "all callers must see the same rotated access token")

        // The coordinator's own counter agrees.
        let count = await coordinator.refreshCount
        #expect(count == 1)
    }

    /// The rotated tokens must be persisted before the callers return, so a
    /// caller that immediately makes another request uses the new access token.
    @Test("Rotated tokens are persisted")
    func rotatedTokensPersisted() async throws {
        let store = makeStore()
        let refresher = CountingRefresher(delay: .milliseconds(10))
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)

        _ = try await coordinator.refreshSession()

        let access = try store.get(TokenKey.access)
        let refresh = try store.get(TokenKey.refresh)

        #expect(access != "old-access", "access token must be rotated")
        #expect(refresh != "old-refresh", "refresh token must be rotated")
        #expect(access == "new-access-1")
        #expect(refresh == "new-refresh-1")
    }

    /// A second wave AFTER the first completes must refresh again — the
    /// single-flight window closes once the exchange finishes.
    @Test("Sequential refreshes are not coalesced")
    func sequentialRefreshes() async throws {
        let store = makeStore()
        let refresher = CountingRefresher(delay: .milliseconds(10))
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)

        _ = try await coordinator.refreshSession()
        _ = try await coordinator.refreshSession()

        #expect(refresher.callCount == 2)
    }

    /// No refresh token means the session is unrecoverable.
    @Test("Missing refresh token throws unauthorized without a network call")
    func missingRefreshToken() async {
        let store = InMemorySecureStore()
        try? store.set("only-access", for: TokenKey.access)
        let refresher = CountingRefresher()
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)

        do {
            _ = try await coordinator.refreshSession()
            Issue.record("expected unauthorized")
        } catch let error as APIError {
            #expect(error == .unauthorized)
        } catch {
            Issue.record("unexpected error type: \(error)")
        }

        #expect(refresher.callCount == 0, "must not call the network without a refresh token")
    }

    /// A failed refresh clears both tokens: the session is over, and retrying
    /// forever would be worse than returning to the guest experience.
    @Test("Failed refresh clears both tokens")
    func failedRefreshClearsTokens() async {
        let store = makeStore()
        let refresher = CountingRefresher(delay: .milliseconds(10), shouldFail: true)
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)

        _ = try? await coordinator.refreshSession()

        let access = try? store.get(TokenKey.access)
        let refresh = try? store.get(TokenKey.refresh)
        #expect((access ?? nil) == nil, "access token must be cleared after a failed refresh")
        #expect((refresh ?? nil) == nil, "refresh token must be cleared after a failed refresh")
    }

    /// After a failure the coordinator must not be stuck: a later call retries
    /// rather than awaiting a dead task forever.
    @Test("Coordinator recovers after a failure")
    func recoversAfterFailure() async {
        let store = makeStore()
        let failing = CountingRefresher(delay: .milliseconds(5), shouldFail: true)
        let coordinator = RefreshCoordinator(refresher: failing, store: store)

        _ = try? await coordinator.refreshSession()

        let isRefreshing = await coordinator.isRefreshing
        #expect(isRefreshing == false, "in-flight task must be released after a failure")
    }

    /// A burst of 20 concurrent callers is still exactly one refresh. This is
    /// the shape a dashboard with many parallel requests actually produces.
    @Test("Twenty simultaneous refreshes still perform one request")
    func twentySimultaneous() async throws {
        let store = makeStore()
        let refresher = CountingRefresher(delay: .milliseconds(60))
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)

        await withTaskGroup(of: Void.self) { group in
            for _ in 0..<20 {
                group.addTask { _ = try? await coordinator.refreshSession() }
            }
        }

        #expect(refresher.callCount == 1)
    }
}
