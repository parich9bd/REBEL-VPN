import Testing
@testable import RebelCore

@Test func realityProfileParsesWithoutMetadataSecret() throws { let profile = try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=reality&type=grpc&pbk=key&sni=cdn.example.com&serviceName=grpc"); #expect(profile.metadata.protocolName == "VLESS"); #expect(!profile.metadata.endpoint.contains("123e")); #expect(profile.secret.hasPrefix("vless://")) }
@Test func plaintextVlessIsRejected() { #expect(throws: ProfileError.self) { try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=none") } }
@Test func listenerIsNotAConnection() { let controller = ConnectionController(); controller.localListenerReady(); #expect(controller.snapshot.state == .connecting); #expect(!controller.snapshot.proxyVerified); #expect(!controller.snapshot.systemVpnVerified) }
