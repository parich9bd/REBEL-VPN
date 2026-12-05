# Blocker register

| Blocker | Classification | Evidence / smallest owner action |
| --- | --- | --- |
| Trusted Xray runtime | Resolved by explicit owner approval | Official `v26.11.9` archive/digest and arm64 executable were independently checked. The verified Git-ignored binary ran normally after owner approval; no Gatekeeper control was bypassed. |
| Genuine VLESS traffic | Resolved for controlled local evidence | Three consecutive loopback-only VLESS/TLS SOCKS runs returned the complete HTTP marker. Remote traffic remains separately blocked. |
| macOS SwiftUI build | Toolchain restriction | `xcode-select` points to CLT and `xcodebuild` requires full Xcode. Install compatible Xcode, select it, then run `swift build --product REBEL` in `apps/macos`. |
| iOS build/simulator | Toolchain/signing restriction | Full Xcode and iOS SDK are absent. Install Xcode, then build on a simulator before signing. |
| Packet Tunnel | Signing/engine requirement | Requires NetworkExtension entitlement, app/provider signing and a packet-processing engine that handles `packetFlow`. |
| First remote VLESS connection | Missing authorised profile | On the intended machine, paste an authorised TLS/REALITY VLESS URI through the non-echoing stdin workflow in `REMOTE_CONNECTION_GUIDE.md`; do not send it through chat, Git, browser storage or logs. |
