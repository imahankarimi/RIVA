//
//  SessionManager.swift
//  RIVA
//
//  Owns the authentication state machine and the token lifecycle.
//
//  States mirror the web's `AuthProvider` (`webapp/app/providers.tsx`):
//
//    loading -> authenticated | unauthenticated
//
//  The web's boot sequence is: read the stored token; if absent, go straight to
//  unauthenticated (guest); if present, call GET /api/auth/me; on 401 clear the
//  session as "expired", on a network error clear it without claiming expiry.
//  That distinction matters because it drives whether the guest experience shows
//  a "your session ended" re-auth prompt.
//

import Foundation

// MARK: - State

public enum SessionState: Sendable, Equatable {
    /// Boot: we do not yet know whether there is a valid session.
    case loading
    /// Signed in.
    case authenticated(AuthUser)
    /// No session. `expired` distinguishes "you were signed out" from "you were
    /// never signed in", which drives the guest experience's messaging.
    case unauthenticated(expired: Bool)

    public var isAuthenticated: Bool {
        if case .authenticated = self { return true }
        return false
    }

    public var user: AuthUser? {
        if case .authenticated(let user) = self { return user }
        return nil
    }
}

// MARK: - Credentials

/// The body for `POST /api/auth/login`.
public struct LoginRequest: Encodable, Sendable {
    public let email: String
    public let password: String
}

/// The body for `POST /api/auth/signup`.
public struct SignupRequest: Encodable, Sendable {
    public let email: String
    public let password: String
    public let businessName: String
    public let baseCurrency: RIVACurrency

    enum CodingKeys: String, CodingKey {
        case email, password
        case businessName = "business_name"
        case baseCurrency = "base_currency"
    }
}

/// The body for `POST /api/auth/refresh`.
struct RefreshRequest: Encodable, Sendable {
    let refreshToken: String

    enum CodingKeys: String, CodingKey {
        case refreshToken = "refresh_token"
    }
}

// MARK: - Manager

public actor SessionManager {

    private let client: APIClient
    private let store: SecureStore
    private let coordinator: RefreshCoordinator

    public private(set) var state: SessionState = .loading

    /// The business the user is currently operating in. The backend stores this
    /// on the user row (`users.business_id`) and `/api/auth/me` returns it.
    public private(set) var currentBusiness: AuthBusiness?
    public private(set) var businesses: [BusinessSummary] = []

    public init(client: APIClient, store: SecureStore, coordinator: RefreshCoordinator) {
        self.client = client
        self.store = store
        self.coordinator = coordinator
    }

    // MARK: Boot

    /// Establish the session at launch. Safe to call more than once.
    public func restore() async {
        guard (try? store.get(TokenKey.access)) ?? nil != nil else {
            state = .unauthenticated(expired: false)
            return
        }

        do {
            let me: CurrentUser = try await client.send(.get, "/api/auth/me")
            apply(user: AuthUser(
                id: me.id,
                email: me.email,
                firstName: me.firstName,
                lastName: me.lastName,
                isVerified: me.isVerified
            ))
            currentBusiness = me.business
            businesses = me.businesses
            state = .authenticated(authUser(from: me))
        } catch let error as APIError {
            if error.endsSession {
                // A real 401: the session is gone.
                await clear(expired: true)
            } else {
                // Network failure: we cannot claim the session expired.
                await clear(expired: false)
            }
        } catch {
            await clear(expired: false)
        }
    }

    // MARK: Sign in / out

    public func login(email: String, password: String) async throws {
        let response: AuthResponse = try await client.send(
            .post, "/api/auth/login",
            body: LoginRequest(email: email, password: password)
        )
        try persist(response)
        currentBusiness = response.business
        state = .authenticated(response.user)
    }

    public func signup(
        email: String,
        password: String,
        businessName: String,
        baseCurrency: RIVACurrency
    ) async throws {
        let response: AuthResponse = try await client.send(
            .post, "/api/auth/signup",
            body: SignupRequest(
                email: email,
                password: password,
                businessName: businessName,
                baseCurrency: baseCurrency
            )
        )
        try persist(response)
        currentBusiness = response.business
        state = .authenticated(response.user)
    }

    /// Best-effort server-side revoke, then always clear locally.
    ///
    /// The web does the same: `POST /api/auth/logout` is fired and ignored if it
    /// fails, because a user who taps Log out must be logged out regardless.
    public func logout() async {
        try? await client.sendDiscardingResponse(.post, "/api/auth/logout")
        await clear(expired: false)
    }

    /// Tear down the session. Mirrors the web's `purgePrivateClientData`.
    public func clear(expired: Bool) async {
        try? store.delete(TokenKey.access)
        try? store.delete(TokenKey.refresh)
        currentBusiness = nil
        businesses = []
        state = .unauthenticated(expired: expired)
    }

    // MARK: Business switching

    public func switchBusiness(to businessId: String) async throws {
        struct Body: Encodable, Sendable { let businessId: String
            enum CodingKeys: String, CodingKey { case businessId = "business_id" }
        }
        try await client.sendDiscardingResponse(
            .post, "/api/auth/switch-business",
            body: Body(businessId: businessId)
        )
        if let match = businesses.first(where: { $0.id == businessId }) {
            currentBusiness = AuthBusiness(
                id: match.id,
                name: match.name,
                language: match.language,
                baseCurrency: match.baseCurrency
            )
        }
    }

    // MARK: Internals

    private func persist(_ response: AuthResponse) throws {
        try store.set(response.accessToken, for: TokenKey.access)
        try store.set(response.refreshToken, for: TokenKey.refresh)
    }

    private func apply(user: AuthUser) {
        // Placeholder for any user-scoped caches. Intentionally empty: the
        // session state is the only thing that needs updating on restore.
        _ = user
    }

    private func authUser(from me: CurrentUser) -> AuthUser {
        AuthUser(
            id: me.id,
            email: me.email,
            firstName: me.firstName,
            lastName: me.lastName,
            isVerified: me.isVerified
        )
    }
}

// MARK: - TokenRefresher conformance

/// Wires `RefreshCoordinator` to the real endpoint.
///
/// IMPORTANT: `/api/auth/refresh` is registered with `include_in_schema=False`
/// in the backend, so it never appears in OpenAPI. It is called here by path,
/// deliberately.
public struct APITokenRefresher: TokenRefresher {
    private let configuration: APIConfiguration
    private let session: URLSession

    public init(configuration: APIConfiguration, session: URLSession = .shared) {
        self.configuration = configuration
        self.session = session
    }

    public func refresh(with refreshToken: String) async throws -> AuthResponse {
        var request = URLRequest(url: configuration.baseURL.appendingPathComponent("/api/auth/refresh"))
        request.httpMethod = "POST"
        request.timeoutInterval = configuration.timeout
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.httpBody = try JSONEncoder().encode(RefreshRequest(refreshToken: refreshToken))

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let urlError as URLError {
            if urlError.code == .cancelled { throw APIError.cancelled }
            if urlError.code == .timedOut { throw APIError.timedOut }
            throw APIError.transport(urlError.localizedDescription)
        }

        guard let http = response as? HTTPURLResponse else { throw APIError.invalidResponse }

        guard (200..<300).contains(http.statusCode) else {
            if http.statusCode == 401 { throw APIError.unauthorized }
            throw APIClient.mapError(status: http.statusCode, data: data, response: http)
        }

        do {
            return try JSONDecoder().decode(AuthResponse.self, from: data)
        } catch let decodingError as DecodingError {
            throw APIError.decoding(APIClient.describe(decodingError))
        }
    }
}
