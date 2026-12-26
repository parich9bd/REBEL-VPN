import SwiftUI
import AppKit
import Combine
import RebelCore

@MainActor final class OpenVPNConnectController: ObservableObject {
    @Published private(set) var services: [OpenVPNConnectService] = []
    @Published var selected = ""
    @Published private(set) var error: String?
    var service: OpenVPNConnectService? { services.first { $0.id == selected } }
    var activeService: OpenVPNConnectService? { services.first { $0.status == "Connected" } }
    var isConnected: Bool { activeService != nil }
    var statusText: String { activeService?.status ?? service?.status ?? "Disconnected" }

    func refresh() {
        guard let (code, output) = run(["list"]), code == 0 else { services = []; error = "Unable to read macOS VPN status."; return }
        services = OpenVPNConnectService.parse(output)
        if !services.contains(where: { $0.id == selected }) { selected = activeService?.id ?? services.first?.id ?? "" }
        error = nil
    }
    func toggle() { isConnected ? disconnect() : connect() }
    func connect() { command("start", service: service) }
    func disconnect() { command("stop", service: activeService ?? service) }
    private func command(_ action: String, service: OpenVPNConnectService?) {
        guard let service, (action == "start" || action == "stop") else { return }
        guard let (code, _) = run([action, service.id]), code == 0 else { error = "Request failed. Use OpenVPN Connect to check permissions or credentials."; return }
        refresh()
    }
    private func run(_ arguments: [String]) -> (Int32, String)? {
        let process = Process(); let output = Pipe()
        process.executableURL = URL(fileURLWithPath: "/usr/sbin/scutil")
        process.arguments = ["--nc"] + arguments
        process.standardOutput = output; process.standardError = FileHandle.nullDevice
        do { try process.run(); let data = output.fileHandleForReading.readDataToEndOfFile(); process.waitUntilExit(); return (process.terminationStatus, String(decoding: data, as: UTF8.self)) } catch { return nil }
    }
}

struct OpenVPNConnectView: View {
    @ObservedObject var controller: OpenVPNConnectController = OpenVPNConnectController()
    private let timer = Timer.publish(every: 5, on: .main, in: .common).autoconnect()

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Picker("OpenVPN Connect profile", selection: $controller.selected) {
                Text("Select a profile").tag("")
                ForEach(controller.services) { Text($0.name).tag($0.id) }
            }
            HStack {
                Button("Connect", action: controller.connect).disabled(controller.service == nil || controller.service?.status != "Disconnected")
                Button("Disconnect", action: controller.disconnect).disabled(!controller.isConnected)
                Button("Refresh", action: controller.refresh)
                Button("Open OpenVPN Connect") {
                    if let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "org.openvpn.client.app") {
                        NSWorkspace.shared.openApplication(at: url, configuration: .init())
                    }
                }
            }
            Text("macOS VPN status: \(controller.statusText)")
            Text("Status is reported by macOS; traffic and DNS are not independently verified here.").font(.caption).foregroundStyle(.secondary)
            if let error = controller.error { Text(error).foregroundStyle(.red) }
        }.onAppear(perform: controller.refresh).onReceive(timer) { _ in controller.refresh() }
    }
}
