import Foundation
import Combine
import Darwin
import SystemConfiguration
import RebelCore

@MainActor final class VPNStatistics: ObservableObject {
    @Published private(set) var history = TrafficHistory()
    @Published private(set) var available = false
    @Published private(set) var observedDuration: TimeInterval?
    private let vpn: OpenVPNConnectController
    private var serviceID: String?
    private var observedStart: Date?
    private var sawDisconnected = false
    private var timer: AnyCancellable?
    private var ticks = 0

    init(vpn: OpenVPNConnectController) {
        self.vpn = vpn
        timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect().sink { [weak self] _ in
            Task { @MainActor in self?.sample() }
        }
        sample()
    }

    private func sample() {
        ticks += 1
        if ticks % 5 == 0 { vpn.refresh() }
        guard vpn.error == nil else { clear(); sawDisconnected = false; return }
        let connected = vpn.services.filter { $0.status == "Connected" }
        guard connected.count == 1, let active = connected.first else {
            clear(); sawDisconnected = !vpn.services.isEmpty && vpn.services.allSatisfy { $0.status == "Disconnected" }; return
        }
        let now = Date()
        if active.id != serviceID {
            clear(); serviceID = active.id
            if sawDisconnected { observedStart = now }
            sawDisconnected = false
        }
        observedDuration = observedStart.map { max(0, now.timeIntervalSince($0)) }
        guard let interface = Self.tunnelInterface(serviceID: active.id), let counters = Self.counters(interface) else {
            history.reset(); available = false; return
        }
        history.record(interface: interface, received: counters.0, sent: counters.1, at: now)
        available = !history.samples.isEmpty
    }

    private func clear() { history.reset(); available = false; serviceID = nil; observedStart = nil; observedDuration = nil }

    /// The service-specific dynamic-store state must identify exactly one utun interface.
    private static func tunnelInterface(serviceID: String) -> String? {
        guard let store = SCDynamicStoreCreate(nil, "REBEL statistics" as CFString, nil, nil) else { return nil }
        var names = Set<String>()
        for entity in [kSCEntNetIPv4, kSCEntNetIPv6] {
            let key = SCDynamicStoreKeyCreateNetworkServiceEntity(nil, kSCDynamicStoreDomainState, serviceID as CFString, entity)
            guard let state = SCDynamicStoreCopyValue(store, key) as? [String: Any],
                  let name = state[kSCPropInterfaceName as String] as? String else { continue }
            names.insert(name)
        }
        guard names.count == 1, let name = names.first,
              name.range(of: #"^utun[0-9]+$"#, options: .regularExpression) != nil else { return nil }
        return name
    }

    private static func counters(_ interface: String) -> (UInt64, UInt64)? {
        var first: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&first) == 0 else { return nil }
        defer { freeifaddrs(first) }
        var node = first
        while let entry = node {
            let value = entry.pointee
            if let address = value.ifa_addr, address.pointee.sa_family == UInt8(AF_LINK),
               String(cString: value.ifa_name) == interface, let data = value.ifa_data {
                let info = data.assumingMemoryBound(to: if_data.self).pointee
                return (UInt64(info.ifi_ibytes), UInt64(info.ifi_obytes))
            }
            node = value.ifa_next
        }
        return nil
    }
}
