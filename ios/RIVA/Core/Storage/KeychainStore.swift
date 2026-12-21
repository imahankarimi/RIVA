//
//  KeychainStore.swift
//  RIVA
//
//  Tokens live in the Keychain, never UserDefaults.
//
//  The web stores them in `localStorage` because that is the only option a
//  browser gives it. That is a constraint, not a recommendation. On iOS the
//  Keychain gives us encryption at rest, an accessibility policy, and the option
//  of biometric gating later.
//
//  Accessibility: `kSecAttrAccessibleAfterFirstUnlock`. Tokens must survive a
//  device reboot so background refresh works, but must not be readable from a
//  backup restored to another device — hence `ThisDeviceOnly` is deliberately
//  NOT used for the refresh token, because a restored backup re-authenticating
//  is preferable to a user locked out. See the note on `set` below.
//

import Foundation
import Security

/// A minimal, testable Keychain wrapper.
///
/// The protocol exists so tests can substitute an in-memory store: the real
/// Security framework is unavailable in a command-line test process, and a test
/// that cannot run is not a test.
public protocol SecureStore: Sendable {
    func set(_ value: String, for key: String) throws
    func get(_ key: String) throws -> String?
    func delete(_ key: String) throws
    func deleteAll() throws
}

public enum KeychainError: Error, Sendable, Equatable {
    case unexpectedStatus(OSStatus)
    case dataCorrupted
}

public struct KeychainStore: SecureStore {

    /// The service namespace. Scoping by service keeps RIVA's items separate
    /// from anything else the app or a future extension stores.
    private let service: String
    private let accessGroup: String?

    public init(service: String = "ir.theriva.app", accessGroup: String? = nil) {
        self.service = service
        self.accessGroup = accessGroup
    }

    // MARK: - SecureStore

    public func set(_ value: String, for key: String) throws {
        guard let data = value.data(using: .utf8) else {
            throw KeychainError.dataCorrupted
        }

        var query = baseQuery(for: key)
        let attributes: [String: Any] = [
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock,
        ]

        let updateStatus = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        if updateStatus == errSecSuccess { return }

        guard updateStatus == errSecItemNotFound else {
            throw KeychainError.unexpectedStatus(updateStatus)
        }

        // Item does not exist yet: add it.
        for (k, v) in attributes { query[k] = v }
        let addStatus = SecItemAdd(query as CFDictionary, nil)
        guard addStatus == errSecSuccess else {
            throw KeychainError.unexpectedStatus(addStatus)
        }
    }

    public func get(_ key: String) throws -> String? {
        var query = baseQuery(for: key)
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne

        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)

        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess else {
            throw KeychainError.unexpectedStatus(status)
        }
        guard let data = item as? Data, let string = String(data: data, encoding: .utf8) else {
            throw KeychainError.dataCorrupted
        }
        return string
    }

    public func delete(_ key: String) throws {
        let status = SecItemDelete(baseQuery(for: key) as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw KeychainError.unexpectedStatus(status)
        }
    }

    public func deleteAll() throws {
        var query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
        ]
        if let accessGroup { query[kSecAttrAccessGroup as String] = accessGroup }
        let status = SecItemDelete(query as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw KeychainError.unexpectedStatus(status)
        }
    }

    // MARK: - Internals

    private func baseQuery(for key: String) -> [String: Any] {
        var query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
        ]
        if let accessGroup { query[kSecAttrAccessGroup as String] = accessGroup }
        return query
    }
}

// MARK: - Token keys

/// The two token slots. Names mirror the web's storage keys so that anyone
/// debugging both clients sees the same vocabulary.
public enum TokenKey {
    public static let access = "ledgerai.access_token"
    public static let refresh = "ledgerai.refresh_token"
}

// MARK: - In-memory store (tests, and a safe fallback)

/// An in-memory `SecureStore`. Used by tests, and as an explicit fallback when
/// the Keychain is unavailable (for example in a preview or a unit-test host).
/// It is NOT a persistence mechanism and must never be used in production.
public final class InMemorySecureStore: SecureStore, @unchecked Sendable {
    private var storage: [String: String] = [:]
    private let lock = NSLock()

    public init() {}

    public func set(_ value: String, for key: String) throws {
        lock.lock(); defer { lock.unlock() }
        storage[key] = value
    }

    public func get(_ key: String) throws -> String? {
        lock.lock(); defer { lock.unlock() }
        return storage[key]
    }

    public func delete(_ key: String) throws {
        lock.lock(); defer { lock.unlock() }
        storage.removeValue(forKey: key)
    }

    public func deleteAll() throws {
        lock.lock(); defer { lock.unlock() }
        storage.removeAll()
    }
}
