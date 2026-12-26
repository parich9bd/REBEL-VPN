import SwiftUI
import AppKit
import Combine
import RebelCore

@MainActor final class OpenVPNConnectController: ObservableObject {
    @Published private(set) var services: [OpenVPNConnectService] = []
    @Published var selected = UserDefaults.standard.string(forKey: "rebel.openvpn.selected") ?? "" {
        didSet { UserDefaults.standard.set(selected, forKey: "rebel.openvpn.selected") }
    }
    @Published private(set) var error: String?
    @Published private var aliases = UserDefaults.standard.dictionary(forKey: "rebel.openvpn.aliases") as? [String: String] ?? [:]
    @Published private var favourites = Set(UserDefaults.standard.stringArray(forKey: "rebel.openvpn.favourites") ?? [])
    @Published private var identities: [String: EndpointIdentity] = {
        guard let json = UserDefaults.standard.string(forKey: "rebel.openvpn.endpointLocations"), let data = json.data(using: .utf8) else { return [:] }
        return (try? JSONDecoder().decode([String: EndpointIdentity].self, from: data)) ?? [:]
    }()
    func isCustom(_ service: OpenVPNConnectService) -> Bool { aliases[service.id].map { !$0.isEmpty } ?? false }
    func editableName(for service: OpenVPNConnectService) -> String { aliases[service.id].flatMap { $0.isEmpty ? nil : $0 } ?? identities[service.id]?.displayName ?? "Unknown location" }
    func name(for service: OpenVPNConnectService) -> String { editableName(for: service) + (isCustom(service) ? " · Custom" : "") }
    func rename(_ service: OpenVPNConnectService, to name: String) { aliases[service.id] = String(name.prefix(120)); UserDefaults.standard.set(aliases, forKey: "rebel.openvpn.aliases") }
    func isFavourite(_ service: OpenVPNConnectService) -> Bool { favourites.contains(service.id) }
    func toggleFavourite(_ service: OpenVPNConnectService) { if !favourites.insert(service.id).inserted { favourites.remove(service.id) }; UserDefaults.standard.set(Array(favourites), forKey: "rebel.openvpn.favourites") }
    var service: OpenVPNConnectService? { services.first { $0.id == selected } }
    var activeService: OpenVPNConnectService? { services.first { $0.status == "Connected" } }
    var isConnected: Bool { activeService != nil }
    var statusText: String { error != nil ? "Unknown" : (activeService?.status ?? service?.status ?? "Unknown") }

    func refresh() {
        guard let (code, output) = run(["list"]), code == 0 else { services = []; error = "Unable to read macOS VPN status."; return }
        services = OpenVPNConnectService.parse(output)
        var changed = false
        for id in services.map(\.id).sorted() where identities[id] == nil {
            let next = (identities.values.map(\.number).max() ?? 0) + 1
            identities[id] = EndpointIdentity(number: next)
            changed = true
        }
        if changed, let data = try? JSONEncoder().encode(identities), let json = String(data: data, encoding: .utf8) {
            UserDefaults.standard.set(json, forKey: "rebel.openvpn.endpointLocations")
        }
        if !services.contains(where: { $0.id == selected }), !services.isEmpty { selected = activeService?.id ?? services.first?.id ?? "" }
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
                ForEach(controller.services) { Text(controller.name(for: $0)).tag($0.id) }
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
            Text("Custom names are unverified. Detected locations approximate the server endpoint, not the VPN exit. Traffic and DNS are not independently verified.").font(.caption).foregroundStyle(.secondary)
            if let error = controller.error { Text(error).foregroundStyle(.red) }
        }.onAppear(perform: controller.refresh).onReceive(timer) { _ in controller.refresh() }
    }
}

struct OpenVPNProfilesList: View {
    @ObservedObject var controller: OpenVPNConnectController
    var body: some View {
        VStack(alignment: .leading) {
            Text("OpenVPN Connect profiles").font(.headline)
            ForEach(controller.services) { service in
                HStack {
                    Button { controller.selected = service.id } label: { Image(systemName: controller.selected == service.id ? "checkmark.circle.fill" : "circle") }.buttonStyle(.plain)
                    TextField("Profile name", text: Binding(get: { controller.editableName(for: service) }, set: { controller.rename(service, to: $0) }))
                    if controller.isCustom(service) { Text("Custom · unverified").font(.caption).foregroundStyle(.secondary) }
                    Text(service.status).font(.caption).foregroundStyle(.secondary)
                    Button { controller.toggleFavourite(service) } label: { Image(systemName: controller.isFavourite(service) ? "star.fill" : "star") }.buttonStyle(.plain)
                }
            }
            Text("Custom names are unverified; detected locations are approximate endpoints, not verified VPN exits. Names and favourites are local to REBEL.").font(.caption).foregroundStyle(.secondary)
        }
    }
}
