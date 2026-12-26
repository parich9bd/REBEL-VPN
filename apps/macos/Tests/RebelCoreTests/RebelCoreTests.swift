import Testing
@Test func endpointIdentityRequiresCompleteLocation() {
  #expect(EndpointIdentity(number: 3, countryCode: "NO", country: "Norway", city: "Oslo").displayName == "🇳🇴 Norway · Oslo · REBEL 03")
  #expect(EndpointIdentity(number: 4, countryCode: "NO", country: "Norway").displayName == "Unknown location · REBEL 04")
  #expect(EndpointIdentity(number: 5, countryCode: "1A", country: "Test", city: "Test").displayName == "Unknown location · REBEL 05")
}
import Foundation
import Darwin
@testable import RebelCore

@Test func trafficHistoryHandlesCountersAndInterfaceChanges() {
  var history = TrafficHistory(); let start = Date(timeIntervalSince1970: 100)
  history.record(interface: "utun1", received: 100, sent: 200, at: start)
  #expect(history.samples.isEmpty)
  history.record(interface: "utun1", received: 300, sent: 250, at: start.addingTimeInterval(2))
  #expect(history.samples.last?.download == 100)
  #expect(history.samples.last?.upload == 25)
  #expect(history.downloaded == 200 && history.uploaded == 50)
  history.record(interface: "utun1", received: 10, sent: 5, at: start.addingTimeInterval(3))
  #expect(history.samples.isEmpty && history.downloaded == 0)
  history.record(interface: "utun2", received: 1000, sent: 1000, at: start.addingTimeInterval(4))
  #expect(history.samples.isEmpty && history.uploaded == 0)
  history.record(interface: "utun2", received: 1010, sent: 1020, at: start.addingTimeInterval(5))
  history.record(interface: "utun2", received: 1020, sent: 1030, at: start.addingTimeInterval(70))
  #expect(history.samples.count == 1)
  history.reset(); #expect(history.samples.isEmpty && history.downloaded == 0)
}

@Test func realityProfileParsesWithoutMetadataSecret() throws { let profile = try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=reality&type=grpc&pbk=key&sni=cdn.example.com&serviceName=grpc"); #expect(profile.metadata.protocolName == "VLESS"); #expect(!profile.metadata.endpoint.contains("123e")); #expect(profile.secret.hasPrefix("vless://")) }
@Test func plaintextVlessIsRejected() { #expect(throws: ProfileError.self) { try ProfileImporter.parse("vless://123e4567-e89b-42d3-a456-426614174000@edge.example.com:443?security=none") } }
@Test func listenerIsNotAConnection() { let controller = ConnectionController(); controller.localListenerReady(); #expect(controller.snapshot.state == .connecting); #expect(!controller.snapshot.proxyVerified); #expect(!controller.snapshot.systemVpnVerified) }

@Test func openVPNServiceParserFiltersOtherProvidersAndInvalidIdentifiers() {
  let output = """
  * (Connected) 1091F34E-9E0C-4BD5-A0E1-21E4596965B7 VPN (org.openvpn.client.app) "Profile 95" [VPN:org.openvpn.client.app]
  * (Disconnected) 5AC35974-6F71-4CF2-B1AA-4C53860549BE VPN (org.openvpn.client.app) "Truncated profile [VPN:org.openvpn.client.app]
  * (Connected) 61686E0D-C9EB-488A-8554-FE73808BE86D VPN (com.wireguard.macos) "Other" [VPN:com.wireguard.macos]
  * (Connected) ------------------------------------ VPN (org.openvpn.client.app) "Invalid" [VPN:org.openvpn.client.app]
  """
  let services = OpenVPNConnectService.parse(output)
  #expect(services.count == 2)
  #expect(services.first?.name == "Profile 95")
  #expect(services.first?.status == "Connected")
  #expect(services.last?.name == "Truncated profile")
}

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
