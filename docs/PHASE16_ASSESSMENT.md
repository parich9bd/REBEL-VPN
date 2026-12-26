# Phase 16B packet-tunnel decision record

## Apple signing and provisioning

Apple requires `com.apple.developer.networking.networkextension` with the `packet-tunnel-provider` value to use `NEPacketTunnelProvider`. A Packet Tunnel is an app extension (`com.apple.networkextension.packet-tunnel`) embedded by its containing app; it must read packets from `packetFlow`, carry them to a real tunnel endpoint, and write received packets back. [Apple's provider documentation](https://developer.apple.com/documentation/networkextension/nepackettunnelprovider) and [Network Extensions configuration guide](https://developer.apple.com/documentation/xcode/configuring-network-extensions/) are the source of truth.

For local macOS development, both the containing app and the provider target need their own bundle IDs, matching Network Extensions capability/entitlement, an Apple Development signing certificate, and a development provisioning profile (or Xcode automatic signing) for the enrolled team. Test on a real Mac with the same signed and embedded targets; ad-hoc signing cannot test this capability. For Developer ID distribution, Apple also requires enabling the capability in Certificates, Identifiers & Profiles and generating a matching profile. See [Apple’s entitlement documentation](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.networking.networkextension).

An unpaid Apple Account is a **Personal Team**. Apple states that advanced capabilities require Apple Developer Program or Enterprise membership; current Xcode/Apple Developer Forum evidence reports that Personal Teams do not support Network Extensions. The owner must use an enrolled Individual/Organisation team. This is a signing-policy restriction, not a defect REBEL can or should bypass. [Developer account overview](https://developer.apple.com/help/account/basics/about-your-developer-account) and [Apple DTS discussion](https://developer.apple.com/forums/thread/815456) distinguish Personal Team from an enrolled Individual team.

## Engine decision

**Selected technical direction: Xray’s gVisor TUN inbound, embedded behind a small Apple `packetFlow` bridge.** This keeps VLESS/REALITY behaviour aligned with REBEL’s existing Xray application-proxy runtime and avoids adding a SOCKS-to-TUN layer. The selection is architectural only: no third-party binary, source, Xcode target, entitlement, or live tunnel is added in this phase.

`SwiftyXrayKit` is the strongest *evaluation candidate* for that direction: it documents a direct `NEPacketTunnelFlow` to Xray TUN bridge using a `SOCK_STREAM` socketpair required by the iOS extension sandbox, declares Apache-2.0, supports iOS/macOS, and exposes bounded desktop/mobile tuning. However, it presently depends on a custom patched `libXray-apple`/Xray build (documented as Xray 26.3.27), not REBEL’s checked Xray 26.11.9. Its patch provenance, XCFramework build reproducibility, dependency/SBOM, upstream security response process, ARM64 device evidence, restart/cancellation behaviour, and UDP/DNS behaviour must be independently verified before pinning or shipping it. It is therefore **not yet an approved dependency**.

`xjasonlyu/tun2socks` is **rejected for the Apple Packet Tunnel path**. It is actively maintained, MIT-licensed, supports darwin-arm64 and uses gVisor, but its documented macOS path creates a `utun` device and requires privileged address/route configuration. That conflicts with NetworkExtension ownership and REBEL’s no-privileged-network-command boundary. Its own DNS documentation says DNS setup is the caller’s responsibility and cannot generally redirect encrypted/hard-coded DNS. It remains irrelevant to the existing application-proxy mode. Sources: [tun2socks README](https://github.com/xjasonlyu/tun2socks), [installation](https://xjasonlyu.github.io/tun2socks/docs/getting-started/install/), and [DNS guidance](https://github.com/xjasonlyu/tun2socks/wiki/DNS-Configuration).

## Implemented offline boundary

`RebelAppleCore` now contains a transport-neutral `PacketInspector` and `PacketBatchPump`. They validate raw IPv4/IPv6 framing, classify direct TCP/UDP and DNS UDP packets, fail closed for malformed packets/family mismatches, check cancellation before writing, reject writes outside the lifecycle, and close their writer exactly once. They neither create interfaces nor interpret extension headers, resolve DNS, run Xray, change routes, nor claim a tunnel. Fixture tests cover UDP/DNS classification, malformed input, lifecycle rejection and cleanup.

## Exit criteria before an extension target

1. Owner provides an enrolled Apple Developer Program team and creates/chooses an Apple Development certificate in Xcode.
2. Owner permits signing the app/provider with that team; enable Network Extensions → Packet Tunnel for both targets and confirm the generated profiles carry the entitlement.
3. Review and pin an auditable ARM64 `libXray-apple` build matched to the approved Xray source/version, including licences and SBOM.
4. Add the provider target, then run controlled physical-Mac tests for IPv4/IPv6 packets, TCP, UDP and DNS, cancellation/restart, resource cleanup and route/DNS rollback. Do not claim traffic or leak protection until those tests produce evidence.
