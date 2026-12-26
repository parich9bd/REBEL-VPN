import Testing
import Foundation
@testable import RebelAppleCore

private let syntheticProfile = """
client
dev tun
proto tcp-client
remote vpn.example.test 443
remote-cert-tls server
cipher AES-256-CBC
auth SHA512
data-ciphers AES-256-GCM:AES-256-CBC
auth-user-pass
<ca>
synthetic-only
</ca>
"""

@Test func inspectSyntheticOpenVPNProfile() throws {
  let summary = try OpenVPNProfileInspector.inspect(syntheticProfile)
  #expect(summary.host == "vpn.example.test")
  #expect(summary.port == 443)
  #expect(summary.transport == "tcp-client")
  #expect(summary.needsCredentials)
}

@Test func importedOpenVPNMetadataContainsNoPrivateMaterial() throws {
  let item = try OpenVPNProfileInspector.importProfile(syntheticProfile, name: "Fixture")
  #expect(item.metadata.protocolName == "OPENVPN")
  #expect(item.metadata.engineCompatibility == "UNAVAILABLE")
  #expect(!item.metadata.endpoint.contains("synthetic-only"))
  #expect(item.secret == syntheticProfile)
}

@Test func rejectUnsafeOpenVPNOptions() {
  for directive in ["up /tmp/script", "plugin /tmp/plugin", "ca /tmp/ca", "auth-user-pass /tmp/credentials", "config other.ovpn", "script-security 2"] {
    #expect(throws: ProfileError.self) { try OpenVPNProfileInspector.inspect(syntheticProfile + "\n" + directive) }
  }
  #expect(throws: ProfileError.self) { try OpenVPNProfileInspector.inspect(syntheticProfile.replacingOccurrences(of: "remote-cert-tls server", with: "")) }
}

@Test func launchPlanRequiresPrivateCredentialFileForPasswordProfiles() throws {
  let noCredentials = syntheticProfile.replacingOccurrences(of: "auth-user-pass\n", with: "")
  let plan = try OpenVPNLaunchPlan(executablePath: "/opt/homebrew/opt/openvpn/sbin/openvpn", configurationPath: "/private/tmp/rebel.ovpn", profile: noCredentials)
  #expect(plan.arguments == ["--config", "/private/tmp/rebel.ovpn", "--auth-nocache", "--script-security", "0"])
  let credentialled = try OpenVPNLaunchPlan(executablePath: "/opt/homebrew/opt/openvpn/sbin/openvpn", configurationPath: "/private/tmp/rebel.ovpn", profile: syntheticProfile, credentialFilePath: "/private/tmp/credentials")
  #expect(credentialled.arguments == ["--config", "/private/tmp/rebel.ovpn", "--auth-user-pass", "/private/tmp/credentials", "--auth-nocache", "--script-security", "0"])
  #expect(throws: ProfileError.self) { try OpenVPNLaunchPlan(executablePath: "/opt/homebrew/opt/openvpn/sbin/openvpn", configurationPath: "/private/tmp/rebel.ovpn", profile: syntheticProfile) }
  #expect(throws: ProfileError.self) { try OpenVPNLaunchPlan(executablePath: "/opt/homebrew/opt/openvpn/sbin/openvpn", configurationPath: "/private/tmp/rebel.ovpn", profile: noCredentials, credentialFilePath: "/private/tmp/credentials") }
  #expect(OpenVPNLaunchPlan.supports(versionOutput: "OpenVPN 2.7.9 arm-apple-darwin"))
  #expect(!OpenVPNLaunchPlan.supports(versionOutput: "OpenVPN 2.5.11"))
}

@Test func credentialsStayOutOfLaunchArgumentsAndAreCleanedUp() throws {
  let credentials = try OpenVPNCredentials(username: "fixture-user", password: "fixture-password")
  #expect(throws: ProfileError.self) { try OpenVPNCredentials(username: "user\nname", password: "password") }
  let directory = FileManager.default.temporaryDirectory.appending(path: "rebel-openvpn-fixture-\(UUID().uuidString)", directoryHint: .isDirectory)
  try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
  defer { try? FileManager.default.removeItem(at: directory) }
  let file = try OpenVPNCredentialFile(credentials: credentials, directory: directory)
  #expect(try String(contentsOf: file.url, encoding: .utf8) == "fixture-user\nfixture-password\n")
  #expect((try FileManager.default.attributesOfItem(atPath: file.url.path)[.posixPermissions] as? NSNumber)?.intValue == 0o600)
  file.remove()
  #expect(!FileManager.default.fileExists(atPath: file.url.path))
}

@Test func credentialStoreAndProfileRemovalCleanUpCredentials() throws {
  let secrets = MemorySecrets(); let metadata = InMemoryProfileStore(); let repository = ProfileRepository(secrets: secrets, metadata: metadata)
  let profile = try OpenVPNProfileInspector.importProfile(syntheticProfile, name: "Fixture")
  try repository.importProfile(profile)
  let store = OpenVPNCredentialStore(secrets: secrets); let credentials = try OpenVPNCredentials(username: "fixture", password: "password")
  try store.save(credentials, for: profile.metadata.id)
  #expect(try store.load(for: profile.metadata.id) == credentials)
  try repository.remove(profile.metadata)
  #expect(try store.load(for: profile.metadata.id) == nil)
}

@Test func openVPNDuplicatesUseCompleteConfiguration() throws {
  let repository = ProfileRepository(secrets: MemorySecrets(), metadata: InMemoryProfileStore())
  let first = try OpenVPNProfileInspector.importProfile(syntheticProfile, name: "First")
  let different = try OpenVPNProfileInspector.importProfile(syntheticProfile + "\n# different configuration", name: "Second")
  try repository.importProfile(first)
  try repository.importProfile(different)
  #expect(try repository.profiles().count == 2)
  #expect(throws: ProfileError.duplicate) { try repository.importProfile(first) }
}

private final class MemorySecrets: SecretStore, @unchecked Sendable {
  private var values: [String: Data] = [:]
  func save(_ value: Data, account: String) throws { values[account] = value }
  func load(account: String) throws -> Data? { values[account] }
  func remove(account: String) throws { values.removeValue(forKey: account) }
}
