//
//  StorageAndClientTests.swift
//  RIVATests
//
//  Keychain contract, API client auth/refresh behaviour, session state, locale.
//
//  NOTE ON KEYCHAIN: the real Security framework is not available in a
//  command-line test process, so `KeychainStore`'s behaviour is verified through
//  the `SecureStore` protocol with `InMemorySecureStore`. What is tested is the
//  CONTRACT every implementation must satisfy (set/get/overwrite/delete
//  semantics), which is what the rest of the app depends on. The Keychain
//  implementation itself is exercised by the app target on device.
//

import Testing
import Foundation
@testable import RIVACore

@Suite("SecureStore contract")
struct SecureStoreContractTests {

    @Test("Set and get")
    func setAndGet() throws {
        let store = InMemorySecureStore()
        try store.set("value", for: "key")
        #expect(try store.get("key") == "value")
    }

    @Test("Get missing returns nil")
    func getMissing() throws {
        let store = InMemorySecureStore()
        #expect(try store.get("absent") == nil)
    }

    /// Setting an existing key must overwrite, not duplicate. The Keychain
    /// implementation does this with SecItemUpdate-then-SecItemAdd; the contract
    /// is the same.
    @Test("Overwrite")
    func overwrite() throws {
        let store = InMemorySecureStore()
        try store.set("first", for: "key")
        try store.set("second", for: "key")
        #expect(try store.get("key") == "second")
    }

    @Test("Delete")
    func delete() throws {
        let store = InMemorySecureStore()
        try store.set("value", for: "key")
        try store.delete("key")
        #expect(try store.get("key") == nil)
    }

    /// Deleting a missing key must be a no-op, not an error. Logout calls delete
    /// unconditionally.
    @Test("Delete missing is a no-op")
    func deleteMissing() throws {
        let store = InMemorySecureStore()
        try store.delete("absent")
    }

    @Test("Delete all")
    func deleteAll() throws {
        let store = InMemorySecureStore()
        try store.set("a", for: TokenKey.access)
        try store.set("b", for: TokenKey.refresh)
        try store.deleteAll()
        #expect(try store.get(TokenKey.access) == nil)
        #expect(try store.get(TokenKey.refresh) == nil)
    }

    /// Token keys must match the web's storage keys so both clients use the same
    /// vocabulary when debugging.
    @Test("Token key names match the web")
    func tokenKeyNames() {
        #expect(TokenKey.access == "ledgerai.access_token")
        #expect(TokenKey.refresh == "ledgerai.refresh_token")
    }
}

// MARK: - API client

@Suite("API client")
struct APIClientTests {

    /// The client must refuse to send a protected request with no token, rather
    /// than making a pointless round trip that 401s.
    @Test("Protected path without a token throws before the network")
    func protectedPathWithoutToken() async {
        let store = InMemorySecureStore()
        let refresher = CountingRefresher()
        let coordinator = RefreshCoordinator(refresher: refresher, store: store)
        let client = APIClient(configuration: .local, store: store, refreshCoordinator: coordinator)

        do {
            _ = try await client.send(.get, "/api/businesses/b1/transactions", as: [Transaction].self)
            Issue.record("expected missingAuthentication")
        } catch let error as APIError {
            #expect(error == .missingAuthentication)
        } catch {
            Issue.record("unexpected error: \(error)")
        }

        #expect(refresher.callCount == 0, "no refresh should be attempted")
    }

    @Test("Public path set matches the web")
    func publicPaths() {
        #expect(PublicPaths.contains("/api/auth/login"))
        #expect(PublicPaths.contains("/api/auth/signup"))
        #expect(PublicPaths.contains("/api/auth/refresh"))
        #expect(PublicPaths.contains("/api/auth/reset-password"))
        #expect(!PublicPaths.contains("/api/auth/me"))
        #expect(!PublicPaths.contains("/api/businesses/b1/transactions"))
    }

    /// 401 ends the session; 403 does not.
    @Test("Error mapping")
    func errorMapping() {
        let unauthorized = APIClient.mapError(
            status: 401, data: Data(),
            response: HTTPURLResponse(url: URL(string: "https://x")!, statusCode: 401, httpVersion: nil, headerFields: nil)!
        )
        #expect(unauthorized == .unauthorized)
        #expect(unauthorized.endsSession)

        let forbidden = APIClient.mapError(
            status: 403, data: #"{"detail":"Viewers cannot confirm transactions"}"#.data(using: .utf8)!,
            response: HTTPURLResponse(url: URL(string: "https://x")!, statusCode: 403, httpVersion: nil, headerFields: nil)!
        )
        if case .forbidden(let message) = forbidden {
            #expect(message == "Viewers cannot confirm transactions")
        } else {
            Issue.record("expected forbidden")
        }
        #expect(!forbidden.endsSession)
    }

    /// 429 must surface the server's Retry-After.
    @Test("Rate limit mapping")
    func rateLimitMapping() {
        let response = HTTPURLResponse(
            url: URL(string: "https://x")!,
            statusCode: 429,
            httpVersion: nil,
            headerFields: ["Retry-After": "30"]
        )!
        let error = APIClient.mapError(status: 429, data: Data(), response: response)
        if case .rateLimited(let retryAfter) = error {
            #expect(retryAfter == 30)
        } else {
            Issue.record("expected rateLimited")
        }
    }

    /// The backend's timeout middleware returns
    /// `{"error":"Request timeout","detail":"Request exceeded 60s timeout","timeout":60}`.
    /// `detail` is the more specific message, so it is preferred.
    @Test("Timeout detail extraction prefers detail")
    func timeoutDetail() {
        let body = #"{"error":"Request timeout","detail":"Request exceeded 60s timeout","timeout":60}"#
        #expect(APIClient.extractDetail(from: body.data(using: .utf8)!) == "Request exceeded 60s timeout")
    }

    /// When only `error` is present, it is used.
    @Test("Error field is used when detail is absent")
    func errorOnlyDetail() {
        let body = #"{"error":"Request timeout"}"#
        #expect(APIClient.extractDetail(from: body.data(using: .utf8)!) == "Request timeout")
    }

    @Test("HTTPException detail extraction")
    func httpExceptionDetail() {
        let body = #"{"detail":"Business not found"}"#
        #expect(APIClient.extractDetail(from: body.data(using: .utf8)!) == "Business not found")
    }

    /// 5xx is retryable; 4xx (other than 429) is not.
    @Test("Retryability")
    func retryability() {
        #expect(APIError.http(status: 500, message: "").isRetryable)
        #expect(APIError.timedOut.isRetryable)
        #expect(APIError.rateLimited(retryAfter: nil).isRetryable)
        #expect(!APIError.http(status: 400, message: "").isRetryable)
        #expect(!APIError.unauthorized.isRetryable)
        #expect(!APIError.forbidden(message: "").isRetryable)
    }
}

// MARK: - Session state

@Suite("Session state")
struct SessionStateTests {

    @Test("Unauthenticated is not authenticated")
    func unauthenticated() {
        #expect(!SessionState.unauthenticated(expired: false).isAuthenticated)
        #expect(!SessionState.loading.isAuthenticated)
    }

    @Test("Authenticated carries the user")
    func authenticated() {
        let user = AuthUser(id: "u1", email: "a@b.c", firstName: "A", lastName: nil, isVerified: true)
        let state = SessionState.authenticated(user)
        #expect(state.isAuthenticated)
        #expect(state.user?.email == "a@b.c")
    }

    /// The `expired` flag distinguishes "you were signed out" from "you were
    /// never signed in" — it drives the guest experience's messaging.
    @Test("Expired flag is preserved")
    func expiredFlag() {
        if case .unauthenticated(let expired) = SessionState.unauthenticated(expired: true) {
            #expect(expired)
        } else {
            Issue.record("expected unauthenticated")
        }
    }
}

// MARK: - Locale

@Suite("Locale")
struct LocaleTests {

    @Test("Direction")
    func direction() {
        #expect(!RIVALocale.en.isRTL)
        #expect(RIVALocale.fa.isRTL)
        #expect(RIVALocale.fa.layoutDirection == .rightToLeft)
        #expect(RIVALocale.en.layoutDirection == .leftToRight)
    }

    /// The web defaults to English when nothing is stored.
    @Test("Stored default is English")
    func storedDefault() {
        #expect(RIVALocale(stored: nil) == .en)
        #expect(RIVALocale(stored: "garbage") == .en)
        #expect(RIVALocale(stored: "fa") == .fa)
    }

    @Test("Store round trip")
    func storeRoundTrip() {
        let suiteName = "riva.tests.locale.\(UUID().uuidString)"
        let suite = UserDefaults(suiteName: suiteName)!
        defer { suite.removePersistentDomain(forName: suiteName) }
        let store = RIVALocaleStore(defaults: suite)

        #expect(store.current == .en)
        store.current = .fa
        #expect(store.current == .fa)
    }
}
