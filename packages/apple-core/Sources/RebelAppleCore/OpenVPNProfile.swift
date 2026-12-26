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
    let flagOptions = Set(["client", "nobind", "persist-key", "persist-tun", "auth-nocache", "float"])
    let oneValue = Set(["dev", "proto", "cipher", "auth", "data-ciphers", "data-ciphers-fallback", "remote-cert-tls", "key-direction", "verb", "connect-retry", "connect-timeout", "resolv-retry"])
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

  public init(executablePath: String, configurationPath: String, profile: String) throws {
    guard executablePath.hasPrefix("/"), configurationPath.hasPrefix("/") else { throw ProfileError.invalid }
    let summary = try OpenVPNProfileInspector.inspect(profile)
    // REBEL has no credential-entry contract yet. Starting an interactive prompt from a
    // background process would both hang and risk writing credentials outside Keychain.
    guard !summary.needsCredentials else { throw ProfileError.unsupported }
    arguments = ["--config", configurationPath, "--auth-nocache", "--script-security", "0"]
  }

  /// Parses the first line emitted by `openvpn --version`; OpenVPN 2.6+ is required.
  public static func supports(versionOutput: String) -> Bool {
    guard let match = versionOutput.range(of: #"OpenVPN\s+(\d+)\.(\d+)\.(\d+)"#, options: .regularExpression) else { return false }
    let parts = versionOutput[match].split(whereSeparator: { $0 == " " || $0 == "." })
    guard parts.count == 4, let major = Int(parts[1]), let minor = Int(parts[2]) else { return false }
    return major == 2 && minor >= 6
  }
}
