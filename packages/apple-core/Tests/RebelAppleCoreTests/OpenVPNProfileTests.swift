import Testing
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

@Test func launchPlanPreservesVerificationAndRejectsInteractiveCredentials() throws {
  let noCredentials = syntheticProfile.replacingOccurrences(of: "auth-user-pass\n", with: "")
  let plan = try OpenVPNLaunchPlan(executablePath: "/opt/homebrew/opt/openvpn/sbin/openvpn", configurationPath: "/private/tmp/rebel.ovpn", profile: noCredentials)
  #expect(plan.arguments == ["--config", "/private/tmp/rebel.ovpn", "--auth-nocache", "--script-security", "0"])
  #expect(throws: ProfileError.self) { try OpenVPNLaunchPlan(executablePath: "/opt/homebrew/opt/openvpn/sbin/openvpn", configurationPath: "/private/tmp/rebel.ovpn", profile: syntheticProfile) }
  #expect(OpenVPNLaunchPlan.supports(versionOutput: "OpenVPN 2.7.9 arm-apple-darwin"))
  #expect(!OpenVPNLaunchPlan.supports(versionOutput: "OpenVPN 2.5.11"))
}
