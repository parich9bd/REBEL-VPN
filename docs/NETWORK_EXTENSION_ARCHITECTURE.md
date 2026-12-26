# NetworkExtension architecture

REBEL’s future system VPN is a signed Packet Tunnel Provider extension, not the desktop local-proxy runtime. The containing app would manage an `NETunnelProviderManager` configuration; the extension subclasses `NEPacketTunnelProvider`, applies `NEPacketTunnelNetworkSettings` only after a compatible packet-processing engine is ready, and continuously processes `packetFlow` in both directions.

Required prerequisites are the `com.apple.developer.networking.networkextension` entitlement with `packet-tunnel-provider`, signing for both app and extension, a compatible Apple packet engine, separate app/extension Keychain access planning, route/DNS/IPv4/IPv6 test coverage and physical-device evidence. Personal Teams cannot provision this capability; use an enrolled Apple Developer Program team. There is no extension target in this repository yet because a valid team identity and provisioning evidence are absent.

Phase 16B selects direct Xray gVisor TUN processing behind a `packetFlow` bridge as the technical direction. `SwiftyXrayKit` is an unpinned evaluation candidate only; `tun2socks` is unsuitable because its documented macOS mode creates/configures a privileged TUN device instead of consuming `packetFlow`. The portable `PacketInspector`/`PacketBatchPump` boundary validates framing and lifecycle only; it is not a tunnel implementation.

Do not set `includeAllNetworks`, DNS servers or default routes until actual packet transport and rollback behaviour are verified. A provider launch, settings application or manager status is not proof of tunnel traffic, DNS safety or public-exit routing.
