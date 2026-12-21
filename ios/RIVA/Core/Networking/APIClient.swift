//
//  APIClient.swift
//  RIVA
//
//  The single networking seam. No view calls URLSession directly — the same rule
//  the web enforces with `lib/api/client.ts` ("Never `fetch` directly from
//  components").
//
//  Responsibilities, in order:
//    1. Build the request (base URL, path, auth header, timeout).
//    2. Refuse to send a protected request with no token (defence in depth,
//       mirroring the web client's PUBLIC_PATHS check).
//    3. On 401, delegate to RefreshCoordinator and retry ONCE.
//    4. Map every failure onto a typed APIError.
//    5. Honour task cancellation.
//
//  It deliberately does NOT retry on 5xx or timeouts automatically: a financial
//  write must never be silently replayed. Retry policy belongs to the caller.
//

import Foundation

// MARK: - Configuration

/// Where the API lives. Configurable, never hardcoded in a view.
public struct APIConfiguration: Sendable {
    public let baseURL: URL
    /// Default request timeout. The web uses 60s; kept identical so behaviour
    /// matches, and because the AI chat endpoint legitimately takes a while.
    public let timeout: TimeInterval

    public init(baseURL: URL, timeout: TimeInterval = 60) {
        self.baseURL = baseURL
        self.timeout = timeout
    }

    /// Development default: the local FastAPI server.
    public static let local = APIConfiguration(baseURL: URL(string: "http://localhost:8000")!)

    /// Production backend (Render), as documented in AGENT.md §10.
    public static let production = APIConfiguration(baseURL: URL(string: "https://riva-kwbg.onrender.com")!)

    /// Resolve from the app's Info.plist / build settings so a scheme can point
    /// at a different host without a code change.
    public static func fromBundle(_ bundle: Bundle = .main) -> APIConfiguration {
        if let raw = bundle.object(forInfoDictionaryKey: "RIVAAPIBaseURL") as? String,
           let url = URL(string: raw) {
            return APIConfiguration(baseURL: url)
        }
        #if DEBUG
        return .local
        #else
        return .production
        #endif
    }
}

// MARK: - HTTP

public enum HTTPMethod: String, Sendable {
    case get = "GET"
    case post = "POST"
    case patch = "PATCH"
    case put = "PUT"
    case delete = "DELETE"
}

/// Endpoints that legitimately work without a session. Mirrors `PUBLIC_PATHS` in
/// `webapp/lib/api/client.ts`.
enum PublicPaths {
    static let all: Set<String> = [
        "/api/auth/login",
        "/api/auth/signup",
        "/api/auth/refresh",
        "/api/auth/verify-email",
        "/api/auth/request-password-reset",
        "/api/auth/reset-password",
    ]

    static func contains(_ path: String) -> Bool { all.contains(path) }
}

// MARK: - Client

public actor APIClient {

    private let configuration: APIConfiguration
    private let store: SecureStore
    private let refreshCoordinator: RefreshCoordinator
    private let session: URLSession
    private let decoder: JSONDecoder
    private let encoder: JSONEncoder

    public init(
        configuration: APIConfiguration,
        store: SecureStore,
        refreshCoordinator: RefreshCoordinator,
        session: URLSession = .shared
    ) {
        self.configuration = configuration
        self.store = store
        self.refreshCoordinator = refreshCoordinator
        self.session = session
        self.decoder = JSONDecoder()
        self.encoder = JSONEncoder()
    }

    // MARK: Public API

    /// Perform a request and decode the response.
    public func send<T: Decodable & Sendable>(
        _ method: HTTPMethod,
        _ path: String,
        query: [URLQueryItem] = [],
        body: (any Encodable & Sendable)? = nil,
        as type: T.Type = T.self
    ) async throws -> T {
        let data = try await sendRaw(method, path, query: query, body: body, allowRefresh: true)
        do {
            return try decoder.decode(T.self, from: data)
        } catch let decodingError as DecodingError {
            throw APIError.decoding(Self.describe(decodingError))
        } catch {
            throw APIError.decoding(error.localizedDescription)
        }
    }

    /// Perform a request and discard the body (204, or a response we do not need).
    public func sendDiscardingResponse(
        _ method: HTTPMethod,
        _ path: String,
        query: [URLQueryItem] = [],
        body: (any Encodable & Sendable)? = nil
    ) async throws {
        _ = try await sendRaw(method, path, query: query, body: body, allowRefresh: true)
    }

    // MARK: Internals

    private func sendRaw(
        _ method: HTTPMethod,
        _ path: String,
        query: [URLQueryItem],
        body: (any Encodable & Sendable)?,
        allowRefresh: Bool
    ) async throws -> Data {
        let request = try await buildRequest(method, path, query: query, body: body)

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let urlError as URLError {
            if urlError.code == .cancelled { throw APIError.cancelled }
            if urlError.code == .timedOut { throw APIError.timedOut }
            throw APIError.transport(urlError.localizedDescription)
        } catch is CancellationError {
            throw APIError.cancelled
        }

        guard let http = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }

        // 401 on a protected path: refresh once, then retry once.
        if http.statusCode == 401, allowRefresh, !PublicPaths.contains(path) {
            _ = try await refreshCoordinator.refreshSession(
                staleToken: try store.get(TokenKey.access)
            )
            return try await sendRaw(method, path, query: query, body: body, allowRefresh: false)
        }

        guard (200..<300).contains(http.statusCode) else {
            throw Self.mapError(status: http.statusCode, data: data, response: http)
        }

        return data
    }

    private func buildRequest(
        _ method: HTTPMethod,
        _ path: String,
        query: [URLQueryItem],
        body: (any Encodable & Sendable)?
    ) async throws -> URLRequest {
        var components = URLComponents(
            url: configuration.baseURL.appendingPathComponent(path),
            resolvingAgainstBaseURL: false
        )
        if !query.isEmpty { components?.queryItems = query }

        guard let url = components?.url else { throw APIError.invalidResponse }

        var request = URLRequest(url: url)
        request.httpMethod = method.rawValue
        request.timeoutInterval = configuration.timeout
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        // Defence in depth: a protected path with no token never leaves the
        // device. Mirrors the web client's check and avoids a pointless 401.
        if !PublicPaths.contains(path) {
            guard let token = try store.get(TokenKey.access), !token.isEmpty else {
                throw APIError.missingAuthentication
            }
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            do {
                request.httpBody = try encoder.encode(AnyEncodable(body))
            } catch {
                throw APIError.decoding("Could not encode request body: \(error.localizedDescription)")
            }
        }

        return request
    }

    // MARK: Error mapping

    static func mapError(status: Int, data: Data, response: HTTPURLResponse) -> APIError {
        let detail = extractDetail(from: data)

        switch status {
        case 401:
            return .unauthorized
        case 403:
            return .forbidden(message: detail ?? "You do not have permission to do that.")
        case 404:
            return .notFound(message: detail ?? "Not found.")
        case 429:
            let retryAfter = (response.value(forHTTPHeaderField: "Retry-After")).flatMap(TimeInterval.init)
            return .rateLimited(retryAfter: retryAfter)
        case 408:
            return .timedOut
        default:
            return .http(status: status, message: detail ?? "Request failed (\(status)).")
        }
    }

    /// The backend returns `{"detail": "..."}` for HTTPException and
    /// `{"error": "...", "detail": "..."}` for timeouts.
    static func extractDetail(from data: Data) -> String? {
        guard !data.isEmpty,
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            return nil
        }
        if let detail = object["detail"] as? String { return detail }
        if let error = object["error"] as? String { return error }
        return nil
    }

    static func describe(_ error: DecodingError) -> String {
        switch error {
        case .keyNotFound(let key, let context):
            return "Missing key '\(key.stringValue)' at \(context.codingPath.map(\.stringValue).joined(separator: "."))"
        case .typeMismatch(let type, let context):
            return "Type mismatch for \(type) at \(context.codingPath.map(\.stringValue).joined(separator: "."))"
        case .valueNotFound(let type, let context):
            return "Missing value for \(type) at \(context.codingPath.map(\.stringValue).joined(separator: "."))"
        case .dataCorrupted(let context):
            return context.debugDescription
        @unknown default:
            return "Unrecognised decoding failure."
        }
    }
}

// MARK: - Type erasure

/// Lets `send` accept any `Encodable` body without making the whole client
/// generic over the request type.
struct AnyEncodable: Encodable {
    private let encodeClosure: (Encoder) throws -> Void

    init(_ wrapped: any Encodable) {
        self.encodeClosure = { encoder in try wrapped.encode(to: encoder) }
    }

    func encode(to encoder: Encoder) throws {
        try encodeClosure(encoder)
    }
}
