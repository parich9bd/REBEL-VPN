import SwiftUI
import AppKit
import Combine

// Tunnelblick owns its configurations and its connection lifecycle.
struct TunnelblickView: View {
    @State private var names: [String] = []
    @State private var selected = ""
    @State private var status = "Unknown"
    @State private var enabled = false
    @State private var error: String?
    private let timer = Timer.publish(every: 5, on: .main, in: .common).autoconnect()

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button("Load Tunnelblick profiles") { enabled = true; refresh() }
            Picker("Tunnelblick profile", selection: $selected) {
                Text("Select a profile").tag("")
                ForEach(names, id: \.self) { Text($0).tag($0) }
            }.disabled(names.isEmpty)
            HStack {
                Button("Connect") { command("connect") }.disabled(selected.isEmpty)
                Button("Disconnect") { command("disconnect") }.disabled(selected.isEmpty)
            }
            Text("Tunnelblick status: \(status)")
            Text("Tunnelblick's status does not independently verify traffic, routing or DNS.").font(.caption).foregroundStyle(.secondary)
            if let error { Text(error).foregroundStyle(.red) }
        }
        .onChange(of: selected) { _, _ in status = "Unknown"; if enabled { refreshStatus() } }
        .onReceive(timer) { _ in if enabled { refreshStatus() } }
    }

    private func run(_ source: String) -> NSAppleEventDescriptor? {
        var details: NSDictionary?
        guard let script = NSAppleScript(source: source) else { error = "Unable to create AppleScript."; return nil }
        let result = script.executeAndReturnError(&details)
        if details != nil { error = "Tunnelblick unavailable or Automation permission denied. Check macOS Privacy & Security."; status = "Unknown"; return nil }
        error = nil
        return result
    }
    private func refresh() {
        guard let result = run("tell application id \"net.tunnelblick.tunnelblick\" to get name of configurations") else { names = []; return }
        names = (1...max(result.numberOfItems, 1)).compactMap { result.atIndex($0)?.stringValue }
        if !names.contains(selected) { selected = "" }
        refreshStatus()
    }
    private func literal(_ value: String) -> String {
        "\"" + value.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "\"", with: "\\\"").replacingOccurrences(of: "\n", with: "\\n").replacingOccurrences(of: "\r", with: "\\r") + "\""
    }
    private func refreshStatus() {
        guard !selected.isEmpty else { status = "Unknown"; return }
        guard NSRunningApplication.runningApplications(withBundleIdentifier: "net.tunnelblick.tunnelblick").count > 0 else { status = "Unknown (Tunnelblick not running)"; return }
        if let result = run("tell application id \"net.tunnelblick.tunnelblick\" to get state of configuration \(literal(selected))"), let value = result.stringValue { status = value }
    }
    private func command(_ action: String) {
        guard action == "connect" || action == "disconnect", !selected.isEmpty else { return }
        status = "Requesting…"
        if run("tell application id \"net.tunnelblick.tunnelblick\" to \(action) \(literal(selected))") != nil { refreshStatus() }
    }
}
