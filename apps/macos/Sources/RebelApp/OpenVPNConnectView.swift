import SwiftUI
import AppKit
import Combine
import RebelCore

struct OpenVPNConnectView: View {
    @State private var services: [OpenVPNConnectService] = []
    @State private var selected = ""
    @State private var error: String?
    private let timer = Timer.publish(every: 5, on: .main, in: .common).autoconnect()
    private var service: OpenVPNConnectService? { services.first { $0.id == selected } }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Picker("OpenVPN Connect profile", selection: $selected) {
                Text("Select a profile").tag("")
                ForEach(services) { Text($0.name).tag($0.id) }
            }
            HStack {
                Button("Connect") { command("start") }.disabled(service == nil || service?.status != "Disconnected")
                Button("Disconnect") { command("stop") }.disabled(service == nil || service?.status == "Disconnected")
                Button("Refresh", action: refresh)
                Button("Open OpenVPN Connect") {
                    if let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "org.openvpn.client.app") {
                        NSWorkspace.shared.openApplication(at: url, configuration: .init())
                    }
                }
            }
            Text("macOS VPN status: \(service?.status ?? "Unknown")")
            Text("Status is reported by macOS; traffic and DNS are not independently verified here.").font(.caption).foregroundStyle(.secondary)
            if let error { Text(error).foregroundStyle(.red) }
        }.onAppear(perform: refresh).onReceive(timer) { _ in refresh() }
    }

    private func run(_ arguments: [String]) -> (Int32, String)? {
        let process = Process(); let output = Pipe()
        process.executableURL = URL(fileURLWithPath: "/usr/sbin/scutil")
        process.arguments = ["--nc"] + arguments
        process.standardOutput = output; process.standardError = FileHandle.nullDevice
        do {
            try process.run()
            let data = output.fileHandleForReading.readDataToEndOfFile()
            process.waitUntilExit()
            return (process.terminationStatus, String(decoding: data, as: UTF8.self))
        } catch { return nil }
    }
    private func refresh() {
        guard let (code, output) = run(["list"]), code == 0 else { services = []; error = "Unable to read macOS VPN status."; return }
        services = OpenVPNConnectService.parse(output)
        if !services.contains(where: { $0.id == selected }) { selected = "" }
        error = nil
    }
    private func command(_ action: String) {
        guard let service, (action == "start" || action == "stop") else { return }
        guard let (code, _) = run([action, service.id]), code == 0 else { error = "Request failed. Use OpenVPN Connect to check permissions or credentials."; return }
        refresh()
    }
}
