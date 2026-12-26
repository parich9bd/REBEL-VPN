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
  private var openVPNProcess: OwnedProcessSession?
  private var openVPNCredentialFile: OpenVPNCredentialFile?
  private var startedAt: Date?
  private var temporaryDirectory: URL?
  var duration: String { guard let startedAt else { return "—" }; return DateComponentsFormatter.localizedString(from: DateComponents(second: Int(Date().timeIntervalSince(startedAt))), unitsStyle: .abbreviated) ?? "—" }
  func start(profile: ProfileMetadata, secrets: SecretStore, node: URL, cli: URL, xray: URL, certificateAuthority: URL?, port: Int) {
    // A profile selection is not authorisation to change system networking.
    // Keep this disabled until an authorised, owned privileged lifecycle exists.
    if profile.protocolName == "OPENVPN" { fail("OpenVPN is unavailable until system networking authorisation and secure lifecycle are implemented."); return }
    guard profile.protocolName == "VLESS" else { fail("Unsupported runtime profile."); return }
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
  func stop() {
    if let openVPNProcess {
      // The session owns this exact child and performs credential/directory
      // cleanup from its one terminal path. OpenVPN dispatch is still disabled.
      openVPNProcess.cancel()
      state = .idle; listener = nil; startedAt = nil
      return
    }
    guard let process else { cleanTemporaryDirectory(); state = .idle; listener = nil; return }
    // Only the child we created is signalled. Give OpenVPN time to remove its utun state,
    // then force-stop only that still-owned PID rather than using a name-based kill.
    process.terminate()
    DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self, weak process] in
      guard let self, let process, self.process === process, process.isRunning else { return }
      Darwin.kill(process.processIdentifier, SIGKILL)
    }
    state = .idle; listener = nil; startedAt = nil
  }
  private func startOpenVPN(profile: ProfileMetadata, secrets: SecretStore) {
    guard state == .idle || state == .failed else { return }
    do {
      guard let data = try secrets.load(account: profile.id.uuidString), let configuration = String(data: data, encoding: .utf8) else { fail("OpenVPN profile is unavailable in Keychain."); return }
      let summary = try OpenVPNProfileInspector.inspect(configuration)
      guard let executable = OpenVPNRuntimePaths.executable else { fail("OpenVPN Community Edition is not installed from Homebrew."); return }
      let output = try runVersionProbe(executable)
      guard OpenVPNLaunchPlan.supports(versionOutput: output) else { fail("Unsupported OpenVPN runtime version."); return }
      let directory = FileManager.default.temporaryDirectory.appending(path: "rebel-openvpn-\(UUID().uuidString)", directoryHint: .isDirectory)
      try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
      let config = directory.appending(path: "profile.ovpn")
      try Data(configuration.utf8).write(to: config, options: .atomic)
      try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: config.path)
      let credentialFile: OpenVPNCredentialFile?
      if summary.needsCredentials {
        guard let credentials = try OpenVPNCredentialStore(secrets: secrets).load(for: profile.id) else { throw ProfileError.unsupported }
        credentialFile = try OpenVPNCredentialFile(credentials: credentials, directory: directory)
      } else { credentialFile = nil }
      let plan = try OpenVPNLaunchPlan(executablePath: executable.path, configurationPath: config.path, profile: configuration, credentialFilePath: credentialFile?.url.path)
      temporaryDirectory = directory; openVPNCredentialFile = credentialFile; state = .starting; error = nil
      let outputPipe = Pipe(); let errorPipe = Pipe()
      outputPipe.fileHandleForReading.readabilityHandler = { [weak self] handle in let text = String(data: handle.availableData, encoding: .utf8) ?? ""; DispatchQueue.main.async { self?.consumeOpenVPN(text) } }
      errorPipe.fileHandleForReading.readabilityHandler = { [weak self] handle in let text = String(data: handle.availableData, encoding: .utf8) ?? ""; DispatchQueue.main.async { self?.consumeOpenVPN(text) } }
      let session = OwnedProcessSession(cleanup: { [weak self] in DispatchQueue.main.async { guard let self else { return }; self.closePipes(outputPipe, errorPipe); self.openVPNCredentialFile?.remove(); self.openVPNCredentialFile = nil; self.cleanTemporaryDirectory() } }, completion: { [weak self] _ in DispatchQueue.main.async { guard let self else { return }; self.openVPNProcess = nil; if self.state != .idle { self.fail("OpenVPN stopped before a verified tunnel lifecycle completed.") } } })
      openVPNProcess = session
      try session.launch(executable: executable, arguments: plan.arguments, standardOutput: outputPipe, standardError: errorPipe)
    } catch { openVPNCredentialFile?.remove(); openVPNCredentialFile = nil; cleanTemporaryDirectory(); openVPNProcess = nil; fail("OpenVPN runtime could not start.") }
  }
  private func runVersionProbe(_ executable: URL) throws -> String {
    let probe = Process(); let output = Pipe(); probe.executableURL = executable; probe.arguments = ["--version"]; probe.standardOutput = output; probe.standardError = output
    try probe.run(); probe.waitUntilExit()
    guard probe.terminationStatus == 0 else { throw ProfileError.invalid }
    return String(data: output.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8) ?? ""
  }
  private func consumeOpenVPN(_ text: String) { if text.contains("Initialization Sequence Completed") { state = .listener; listener = "OpenVPN tunnel ready"; startedAt = Date() } else if text.contains("AUTH_FAILED") { fail("OpenVPN authentication was rejected.") } else if text.localizedCaseInsensitiveContains("VERIFY ERROR") { fail("OpenVPN certificate verification failed.") } }
  private func cleanTemporaryDirectory() { guard let temporaryDirectory else { return }; try? FileManager.default.removeItem(at: temporaryDirectory); self.temporaryDirectory = nil }
  private func consume(_ text: String) { for line in text.split(separator: "\n") { guard let data = line.data(using: .utf8), let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { continue }; if object["status"] as? String == "RUNNING" { state = .listener; listener = object["listener"] as? String; startedAt = Date() } } }
  private func fail(_ message: String) { process = nil; listener = nil; startedAt = nil; state = .failed; error = message }
  private func closePipes(_ output: Pipe, _ errors: Pipe) { output.fileHandleForReading.readabilityHandler = nil; errors.fileHandleForReading.readabilityHandler = nil }
}

private enum OpenVPNRuntimePaths {
  static var executable: URL? {
    let manager = FileManager.default
    for path in ["/opt/homebrew/opt/openvpn/sbin/openvpn", "/usr/local/opt/openvpn/sbin/openvpn"] {
      let resolved = URL(fileURLWithPath: path).resolvingSymlinksInPath()
      guard manager.isExecutableFile(atPath: resolved.path), ["/opt/homebrew/Cellar/openvpn/", "/usr/local/Cellar/openvpn/"].contains(where: { resolved.path.hasPrefix($0) }) else { continue }
      return resolved
    }
    return nil
  }
}

final class PreferencesMetadataStore: ProfileMetadataStore, @unchecked Sendable {
  private let key = "rebel.profile.metadata.v1"; private let defaults: UserDefaults
  init(defaults: UserDefaults = .standard) { self.defaults = defaults }
  func all() throws -> [ProfileMetadata] { guard let data = defaults.data(forKey: key) else { return [] }; return try JSONDecoder().decode([ProfileMetadata].self, from: data) }
  func save(_ metadata: ProfileMetadata) throws { var values = try all(); if let index = values.firstIndex(where: { $0.id == metadata.id }) { values[index] = metadata } else { values.append(metadata) }; defaults.set(try JSONEncoder().encode(values), forKey: key) }
  func remove(id: UUID) throws { defaults.set(try JSONEncoder().encode(try all().filter { $0.id != id }), forKey: key) }
}
