import Foundation
import Security

public enum ConnectionState: String, CaseIterable, Sendable { case unconfigured = "UNCONFIGURED", unavailable = "UNAVAILABLE", disconnected = "DISCONNECTED", validating = "VALIDATING", connecting = "CONNECTING", connected = "CONNECTED", disconnecting = "DISCONNECTING", failed = "FAILED" }
public enum ConnectionMode: String, Sendable { case none = "NONE", localProxy = "LOCAL_PROXY", systemTunnel = "SYSTEM_TUNNEL" }
public enum ProfileError: Error, Equatable { case invalid, unsupported, duplicate }

public struct ProfileMetadata: Identifiable, Equatable, Sendable {
  public let id: UUID; public var name: String; public let protocolName: String; public let endpoint: String; public let port: Int; public let transport: String; public let security: String; public var validation: String; public var engineCompatibility: String
  public init(id: UUID = UUID(), name: String, protocolName: String, endpoint: String, port: Int, transport: String, security: String, validation: String = "VALID", engineCompatibility: String = "UNAVAILABLE") { self.id = id; self.name = name; self.protocolName = protocolName; self.endpoint = endpoint; self.port = port; self.transport = transport; self.security = security; self.validation = validation; self.engineCompatibility = engineCompatibility }
}

public struct ImportedProfile: Sendable { public let metadata: ProfileMetadata; public let secret: String }
public enum ProfileImporter {
  public static func parse(_ input: String, name: String = "Imported profile") throws -> ImportedProfile {
    guard input.utf8.count <= 32_768 else { throw ProfileError.invalid }
    guard let url = URLComponents(string: input), url.scheme?.lowercased() == "vless", let user = url.user, UUID(uuidString: user) != nil, let host = url.host, let port = url.port else { throw ProfileError.unsupported }
    let allowed = Set(["type", "security", "sni", "fp", "pbk", "sid", "flow", "path", "host", "serviceName"])
    let items = url.queryItems ?? []; guard items.allSatisfy({ allowed.contains($0.name) }) else { throw ProfileError.unsupported }
    let security = items.first(where: { $0.name == "security" })?.value ?? "none"; let transport = items.first(where: { $0.name == "type" })?.value ?? "tcp"
    guard ["tls", "reality"].contains(security), ["tcp", "ws", "grpc"].contains(transport) else { throw ProfileError.unsupported }
    if security == "reality" && items.first(where: { $0.name == "pbk" })?.value?.isEmpty != false { throw ProfileError.invalid }
    if transport == "ws" && items.first(where: { $0.name == "path" })?.value?.isEmpty != false { throw ProfileError.invalid }
    return ImportedProfile(metadata: ProfileMetadata(name: name, protocolName: "VLESS", endpoint: host, port: port, transport: transport, security: security), secret: input)
  }
}

public protocol SecretStore: Sendable { func save(_ value: Data, account: String) throws; func load(account: String) throws -> Data?; func remove(account: String) throws }
public enum KeychainError: Error { case unexpected(OSStatus) }
public final class KeychainSecretStore: SecretStore, @unchecked Sendable {
  public init() {}
  public func save(_ value: Data, account: String) throws { try remove(account: account); let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.rebelvpn.profile", kSecAttrAccount as String: account, kSecValueData as String: value, kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]; let status = SecItemAdd(query as CFDictionary, nil); guard status == errSecSuccess else { throw KeychainError.unexpected(status) } }
  public func load(account: String) throws -> Data? { let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.rebelvpn.profile", kSecAttrAccount as String: account, kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]; var item: CFTypeRef?; let status = SecItemCopyMatching(query as CFDictionary, &item); if status == errSecItemNotFound { return nil }; guard status == errSecSuccess, let data = item as? Data else { throw KeychainError.unexpected(status) }; return data }
  public func remove(account: String) throws { let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.rebelvpn.profile", kSecAttrAccount as String: account]; let status = SecItemDelete(query as CFDictionary); guard status == errSecSuccess || status == errSecItemNotFound else { throw KeychainError.unexpected(status) } }
}

public struct EngineStatus: Sendable { public let executable: String?; public let availability: String; public let version: String?; public init(executable: String? = nil, availability: String = "NOT_INSTALLED", version: String? = nil) { self.executable = executable; self.availability = availability; self.version = version } }
public struct ConnectionSnapshot: Sendable { public let state: ConnectionState; public let mode: ConnectionMode; public let listenerReady: Bool; public let proxyVerified: Bool; public let systemVpnVerified: Bool }
public final class ConnectionController: ObservableObject {
  @Published public private(set) var snapshot = ConnectionSnapshot(state: .unconfigured, mode: .none, listenerReady: false, proxyVerified: false, systemVpnVerified: false)
  public init() {}
  public func engineUnavailable() { snapshot = ConnectionSnapshot(state: .unavailable, mode: .none, listenerReady: false, proxyVerified: false, systemVpnVerified: false) }
  public func localListenerReady() { snapshot = ConnectionSnapshot(state: .connecting, mode: .localProxy, listenerReady: true, proxyVerified: false, systemVpnVerified: false) }
  public func proxyTrafficVerified() { snapshot = ConnectionSnapshot(state: .connected, mode: .localProxy, listenerReady: true, proxyVerified: true, systemVpnVerified: false) }
  public func stop() { snapshot = ConnectionSnapshot(state: .disconnected, mode: .none, listenerReady: false, proxyVerified: false, systemVpnVerified: false) }
}
