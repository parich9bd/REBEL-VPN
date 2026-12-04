import Testing
import Foundation
@testable import RebelAppleCore

private enum FakeError: Error { case failure }
private final class FakeSecrets: SecretStore, @unchecked Sendable { var values: [String: Data] = [:]; var failSave = false; func save(_ value: Data, account: String) throws { if failSave { throw FakeError.failure }; values[account] = value }; func load(account: String) throws -> Data? { values[account] }; func remove(account: String) throws { values.removeValue(forKey: account) } }
private final class FailingMetadata: ProfileMetadataStore, @unchecked Sendable { func all() throws -> [ProfileMetadata] { [] }; func save(_ metadata: ProfileMetadata) throws { throw FakeError.failure }; func remove(id: UUID) throws {} }

@Test func malformedAndInsecureProfilesAreRejected() { #expect(throws: ProfileError.self) { try ProfileImporter.parse("vless://bad@edge.example.com:443?security=tls") }; #expect(throws: ProfileError.self) { try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=none") } }
@Test func metadataFailureRollsBackSecret() throws { let secrets = FakeSecrets(); let repository = ProfileRepository(secrets: secrets, metadata: FailingMetadata()); let imported = try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=tls"); #expect(throws: ProfileError.self) { try repository.importProfile(imported) }; #expect(secrets.values.isEmpty) }
@Test func profileRemovalDeletesCredential() throws { let secrets = FakeSecrets(); let memory = InMemoryProfileStore(); let repository = ProfileRepository(secrets: secrets, metadata: memory); let imported = try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=tls"); try repository.importProfile(imported); try repository.remove(imported.metadata); #expect(secrets.values.isEmpty); #expect(try memory.all().isEmpty) }
@Test func secretsAreRedacted() { #expect(redactSecret("failed vless://secret@edge.example.com:443") == "failed [redacted]") }
