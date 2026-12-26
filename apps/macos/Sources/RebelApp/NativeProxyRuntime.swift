import Foundation
import SwiftUI
import CryptoKit
import RebelCore

@MainActor final class NativeProxyRuntime: ObservableObject {
  enum State: String { case idle = "DISCONNECTED", starting = "STARTING", listener = "LISTENER_READY", failed = "FAILED" }
  @Published private(set) var state: State = .idle
  @Published private(set) var listener: String?
  @Published private(set) var error: String?
  private var process: Process?
  private var startedAt: Date?
  var duration: String { guard let startedAt else { return "—" }; return DateComponentsFormatter.localizedString(from: DateComponents(second: Int(Date().timeIntervalSince(startedAt))), unitsStyle: .abbreviated) ?? "—" }
  func start(profile: ProfileMetadata, secrets: SecretStore, node: URL, cli: URL, xray: URL, certificateAuthority: URL?, port: Int) {
    guard profile.protocolName == "VLESS" else { fail("OpenVPN runtime is not available; no VPN connection was started."); return }
    guard state == .idle || state == .failed else { return }; guard node.path.hasPrefix("/"), cli.path.hasPrefix("/"), xray.path.hasPrefix("/"), (1024...65535).contains(port) else { fail("Invalid local runtime configuration."); return }
    if let certificateAuthority, (!certificateAuthority.path.hasPrefix("/") || !FileManager.default.fileExists(atPath: certificateAuthority.path) || (try? certificateAuthority.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile) != true) { fail("Invalid certificate authority file."); return }
    do {
      let expectedHash = "1b2d5ebe3a4c332203db24b81a052c6d6688a7f80705090f031b7416013ee1b2"
      let actualHash = SHA256.hash(data: try Data(contentsOf: xray)).map { String(format: "%02x", $0) }.joined()
      guard actualHash == expectedHash else { fail("Xray integrity verification failed."); return }
      guard let data = try secrets.load(account: profile.id.uuidString), let uri = String(data: data, encoding: .utf8) else { fail("Profile credential is unavailable."); return }
      state = .starting; error = nil
      let child = Process(); child.executableURL = node; child.arguments = [cli.path, "run", "--xray", xray.path, "--socks-port", String(port)] + (certificateAuthority.map { ["--ca-file", $0.path] } ?? [])
      let input = Pipe(); let output = Pipe(); let errors = Pipe(); child.standardInput = input; child.standardOutput = output; child.standardError = errors
      output.fileHandleForReading.readabilityHandler = { [weak self] handle in let text = String(data: handle.availableData, encoding: .utf8) ?? ""; DispatchQueue.main.async { self?.consume(text) } }
      errors.fileHandleForReading.readabilityHandler = { [weak self] handle in let text = String(data: handle.availableData, encoding: .utf8) ?? ""; if !text.isEmpty { DispatchQueue.main.async { self?.fail("Runtime failed without exposing profile data.") } } }
      child.terminationHandler = { [weak self] _ in DispatchQueue.main.async { guard let self else { return }; if self.state != .idle { self.fail("Xray runtime stopped unexpectedly.") }; self.closePipes(output, errors) } }
      try child.run(); input.fileHandleForWriting.write(Data(uri.utf8)); input.fileHandleForWriting.closeFile(); process = child
    } catch { fail("Runtime could not start.") }
  }
  func stop() { guard let process else { state = .idle; listener = nil; return }; process.terminate(); self.process = nil; state = .idle; listener = nil; startedAt = nil }
  private func consume(_ text: String) { for line in text.split(separator: "\n") { guard let data = line.data(using: .utf8), let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { continue }; if object["status"] as? String == "RUNNING" { state = .listener; listener = object["listener"] as? String; startedAt = Date() } } }
  private func fail(_ message: String) { process = nil; listener = nil; startedAt = nil; state = .failed; error = message }
  private func closePipes(_ output: Pipe, _ errors: Pipe) { output.fileHandleForReading.readabilityHandler = nil; errors.fileHandleForReading.readabilityHandler = nil }
}

final class PreferencesMetadataStore: ProfileMetadataStore, @unchecked Sendable {
  private let key = "rebel.profile.metadata.v1"; private let defaults: UserDefaults
  init(defaults: UserDefaults = .standard) { self.defaults = defaults }
  func all() throws -> [ProfileMetadata] { guard let data = defaults.data(forKey: key) else { return [] }; return try JSONDecoder().decode([ProfileMetadata].self, from: data) }
  func save(_ metadata: ProfileMetadata) throws { var values = try all(); if let index = values.firstIndex(where: { $0.id == metadata.id }) { values[index] = metadata } else { values.append(metadata) }; defaults.set(try JSONEncoder().encode(values), forKey: key) }
  func remove(id: UUID) throws { defaults.set(try JSONEncoder().encode(try all().filter { $0.id != id }), forKey: key) }
}
