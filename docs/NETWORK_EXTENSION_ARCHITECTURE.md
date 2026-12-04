# NetworkExtension architecture

REBEL’s future system VPN is a signed Packet Tunnel Provider extension, not the desktop local-proxy runtime. The containing app would manage an `NETunnelProviderManager` configuration; the extension subclasses `NEPacketTunnelProvider`, applies `NEPacketTunnelNetworkSettings` only after a compatible packet-processing engine is ready, and continuously processes `packetFlow` in both directions.

Required prerequisites are the `com.apple.developer.networking.networkextension` entitlement with `packet-tunnel-provider`, signing for both app and extension, a compatible Apple packet engine, separate app/extension Keychain access planning, route/DNS/IPv4/IPv6 test coverage and physical-device evidence. There is no extension target in this repository yet because those prerequisites cannot be compiled or provisioned here.

Do not set `includeAllNetworks`, DNS servers or default routes until actual packet transport and rollback behaviour are verified. A provider launch, settings application or manager status is not proof of tunnel traffic, DNS safety or public-exit routing.
