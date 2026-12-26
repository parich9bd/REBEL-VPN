import Foundation

/// A deliberately narrow offline inspection, not a complete OpenVPN parser.
/// Unknown directives fail closed; profiles must not be executed on this basis.
public enum OpenVPNProfileInspector {
  public static func importProfile(_ input: String, name: String) throws -> ImportedProfile {
    let summary = try inspect(input)
    let cleaned = name.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !cleaned.isEmpty, cleaned.utf8.count <= 120 else { throw ProfileError.invalid }
    return ImportedProfile(metadata: ProfileMetadata(name: cleaned, protocolName: "OPENVPN", endpoint: summary.host, port: summary.port, transport: summary.transport, security: "TLS", validation: "INSPECTED", engineCompatibility: "UNAVAILABLE"), secret: input)
  }
  public struct Summary: Equatable, Sendable {
    public let host: String
    public let port: Int
    public let transport: String
    public let needsCredentials: Bool
  }

  public static func inspect(_ input: String) throws -> Summary {
    guard input.utf8.count <= 262_144, !input.contains("\0") else { throw ProfileError.invalid }
    let allowedBlocks = Set(["ca", "cert", "key", "tls-auth", "tls-crypt", "tls-crypt-v2"])
    let flagOptions = Set(["client", "nobind", "persist-key", "persist-tun", "auth-nocache", "float", "remote-random", "mute-replay-warnings", "push-peer-info"])
    let oneValue = Set(["dev", "proto", "cipher", "auth", "data-ciphers", "data-ciphers-fallback", "remote-cert-tls", "key-direction", "verb", "connect-retry", "connect-timeout", "resolv-retry", "reneg-sec", "connect-retry-max", "inactive", "ping", "ping-restart", "explicit-exit-notify", "mssfix", "tun-mtu", "sndbuf", "rcvbuf"])
    var block: String?
    var seenBlocks = Set<String>()
    var remote: (String, Int)?
    var proto = "udp"
    var credentials = false
    var serverVerification = false
    for raw in input.components(separatedBy: .newlines) {
      let line = raw.trimmingCharacters(in: .whitespacesAndNewlines)
      if let current = block {
        if line == "</\(current)>" { block = nil }
        else if line.hasPrefix("<") { throw ProfileError.invalid }
        continue
      }
      if line.isEmpty || line.hasPrefix("#") || line.hasPrefix(";") { continue }
      if line.hasPrefix("<"), line.hasSuffix(">") {
        let tag = String(line.dropFirst().dropLast())
        guard allowedBlocks.contains(tag), seenBlocks.insert(tag).inserted else { throw ProfileError.unsupported }
        block = tag
        continue
      }
      // Avoid interpreting shell-style quoting, escapes, or inline comments differently from OpenVPN.
      guard !line.contains("\""), !line.contains("'"), !line.contains("\\"), !line.contains("#"), !line.contains(";") else { throw ProfileError.unsupported }
      let parts = line.split(whereSeparator: { $0 == " " || $0 == "\t" }).map(String.init)
      guard let option = parts.first, !option.hasPrefix("--") else { throw ProfileError.invalid }
      if flagOptions.contains(option) { guard parts.count == 1 else { throw ProfileError.invalid }; continue }
      if option == "setenv" { guard parts.count == 3, ["SAFE_RESTART", "MTU_ADAPTIVE"].contains(parts[1]), Int(parts[2]) != nil else { throw ProfileError.unsupported }; continue }
      if option == "auth-user-pass" { guard parts.count == 1, !credentials else { throw ProfileError.unsupported }; credentials = true; continue }
      if option == "remote" {
        guard remote == nil, (2...3).contains(parts.count), parts[1].utf8.count <= 253,
              parts[1].range(of: "^[A-Za-z0-9.:-]+$", options: .regularExpression) != nil,
              let port = parts.count == 3 ? Int(parts[2]) : 1194, (1...65535).contains(port) else { throw ProfileError.invalid }
        remote = (parts[1], port); continue
      }
      guard oneValue.contains(option), parts.count == 2 else { throw ProfileError.unsupported }
      if option == "proto" { guard ["udp", "udp4", "udp6", "tcp-client", "tcp4-client", "tcp6-client"].contains(parts[1]) else { throw ProfileError.unsupported }; proto = parts[1] }
      if option == "dev" && parts[1] != "tun" { throw ProfileError.unsupported }
      if option == "remote-cert-tls" { guard parts[1] == "server" else { throw ProfileError.unsupported }; serverVerification = true }
    }
    guard block == nil, let remote, seenBlocks.contains("ca"), serverVerification else { throw ProfileError.invalid }
    return Summary(host: remote.0, port: remote.1, transport: proto, needsCredentials: credentials)
  }
}

/// The immutable, non-secret command contract for a locally installed OpenVPN 2.x binary.
/// It deliberately does not provide a way to relax certificate validation or run profile scripts.
public struct OpenVPNLaunchPlan: Equatable, Sendable {
  public let arguments: [String]

  public init(executablePath: String, configurationPath: String, profile: String, credentialFilePath: String? = nil) throws {
    guard executablePath.hasPrefix("/"), configurationPath.hasPrefix("/") else { throw ProfileError.invalid }
    let summary = try OpenVPNProfileInspector.inspect(profile)
    if summary.needsCredentials {
      guard let credentialFilePath, credentialFilePath.hasPrefix("/") else { throw ProfileError.unsupported }
      arguments = ["--config", configurationPath, "--auth-user-pass", credentialFilePath, "--auth-nocache", "--script-security", "0"]
    } else {
      guard credentialFilePath == nil else { throw ProfileError.invalid }
      arguments = ["--config", configurationPath, "--auth-nocache", "--script-security", "0"]
    }
  }

  /// Parses the first line emitted by `openvpn --version`; OpenVPN 2.6+ is required.
  public static func supports(versionOutput: String) -> Bool {
    guard let match = versionOutput.range(of: #"OpenVPN\s+(\d+)\.(\d+)\.(\d+)"#, options: .regularExpression) else { return false }
    let parts = versionOutput[match].split(whereSeparator: { $0 == " " || $0 == "." })
    guard parts.count == 4, let major = Int(parts[1]), let minor = Int(parts[2]) else { return false }
    return major == 2 && minor >= 6
  }
}

/// Username/password material for an OpenVPN profile. It is serialised only into
/// a Keychain item and, immediately before process launch, into a private file
/// that OpenVPN consumes. OpenVPN's file format cannot encode line breaks.
public struct OpenVPNCredentials: Codable, Equatable, Sendable {
  public let username: String
  public let password: String

  public init(username: String, password: String) throws {
    guard !username.isEmpty, !password.isEmpty,
          username.utf8.count <= 1_024, password.utf8.count <= 4_096,
          !username.unicodeScalars.contains(where: { $0.value == 0 || $0.value == 10 || $0.value == 13 }),
          !password.unicodeScalars.contains(where: { $0.value == 0 || $0.value == 10 || $0.value == 13 }) else { throw ProfileError.invalid }
    self.username = username
    self.password = password
  }
}

/// A separate Keychain namespace avoids treating authentication data as profile
/// text and lets profile deletion revoke both secrets.
public final class OpenVPNCredentialStore: @unchecked Sendable {
  private let secrets: SecretStore
  public init(secrets: SecretStore) { self.secrets = secrets }
  private func account(_ profileID: UUID) -> String { "openvpn.credentials.\(profileID.uuidString)" }

  public func save(_ credentials: OpenVPNCredentials, for profileID: UUID) throws {
    try secrets.save(JSONEncoder().encode(credentials), account: account(profileID))
  }
  public func load(for profileID: UUID) throws -> OpenVPNCredentials? {
    guard let data = try secrets.load(account: account(profileID)) else { return nil }
    do { return try JSONDecoder().decode(OpenVPNCredentials.self, from: data) }
    catch { throw ProfileError.persistence }
  }
  public func remove(for profileID: UUID) throws { try secrets.remove(account: account(profileID)) }
}

/// Owns the short-lived credential file. Deletion is the supported cleanup
/// operation on APFS; overwrite-before-unlink is not a reliable guarantee.
public final class OpenVPNCredentialFile {
  public let url: URL
  private var removed = false

  public init(credentials: OpenVPNCredentials, directory: URL, fileManager: FileManager = .default) throws {
    guard directory.path.hasPrefix("/"), fileManager.fileExists(atPath: directory.path) else { throw ProfileError.invalid }
    url = directory.appending(path: "credentials.txt")
    let data = Data("\(credentials.username)\n\(credentials.password)\n".utf8)
    try data.write(to: url, options: [.atomic])
    try fileManager.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path)
  }

  deinit { remove() }
  public func remove(fileManager: FileManager = .default) {
    guard !removed else { return }
    removed = true
    try? fileManager.removeItem(at: url)
  }
}
