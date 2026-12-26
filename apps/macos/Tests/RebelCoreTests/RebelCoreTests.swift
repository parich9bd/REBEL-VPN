import Testing
import Foundation
import Darwin
@testable import RebelCore

@Test func realityProfileParsesWithoutMetadataSecret() throws { let profile = try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=reality&type=grpc&pbk=key&sni=cdn.example.com&serviceName=grpc"); #expect(profile.metadata.protocolName == "VLESS"); #expect(!profile.metadata.endpoint.contains("123e")); #expect(profile.secret.hasPrefix("vless://")) }
@Test func plaintextVlessIsRejected() { #expect(throws: ProfileError.self) { try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=none") } }
@Test func listenerIsNotAConnection() { let controller = ConnectionController(); controller.localListenerReady(); #expect(controller.snapshot.state == .connecting); #expect(!controller.snapshot.proxyVerified); #expect(!controller.snapshot.systemVpnVerified) }

@Test func ownedProcessCancellationCleansItsPrivateFixture() throws {
  let directory = FileManager.default.temporaryDirectory.appending(path: "rebel-process-fixture-\(UUID().uuidString)", directoryHint: .isDirectory)
  try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
  let marker = directory.appending(path: "marker")
  try Data("fixture".utf8).write(to: marker)
  let result = LockedResult()
  let done = DispatchSemaphore(value: 0)
  let session = OwnedProcessSession(cleanup: { try? FileManager.default.removeItem(at: directory) }, completion: { value in result.set(value); done.signal() })
  try session.launch(executable: URL(fileURLWithPath: "/bin/sh"), arguments: ["-c", "trap '' TERM; sleep 30"])
  #expect(session.isRunning)
  session.cancel(after: 0.05)
  #expect(done.wait(timeout: .now() + 2) == .success)
  #expect(!FileManager.default.fileExists(atPath: directory.path))
  if case let .exited(status)? = result.value { #expect(status != 0) }
  else { Issue.record("owned child did not report termination") }
}

@Test func failedLaunchCleansPrivateFixture() throws {
  let directory = FileManager.default.temporaryDirectory.appending(path: "rebel-process-launch-failure-\(UUID().uuidString)", directoryHint: .isDirectory)
  try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
  let done = DispatchSemaphore(value: 0)
  let session = OwnedProcessSession(cleanup: { try? FileManager.default.removeItem(at: directory) }, completion: { _ in done.signal() })
  #expect(throws: Error.self) { try session.launch(executable: URL(fileURLWithPath: "/no/such/rebel-fixture"), arguments: []) }
  #expect(done.wait(timeout: .now() + 1) == .success)
  #expect(!FileManager.default.fileExists(atPath: directory.path))
}

private final class LockedResult: @unchecked Sendable {
  private let lock = NSLock(); private var stored: OwnedProcessSession.Result?
  var value: OwnedProcessSession.Result? { lock.lock(); defer { lock.unlock() }; return stored }
  func set(_ value: OwnedProcessSession.Result) { lock.lock(); stored = value; lock.unlock() }
}
