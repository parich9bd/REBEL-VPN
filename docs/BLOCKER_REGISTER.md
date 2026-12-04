# Blocker register

| Blocker | Classification | Evidence / smallest owner action |
| --- | --- | --- |
| Trusted Xray runtime | Missing verified dependency | No `xray` executable, Homebrew record or local cache was found. Supply an official macOS arm64 release asset plus its upstream integrity material; do not provide an unverified mirror. |
| Genuine VLESS traffic | Missing verified dependency | Depends on the Xray asset. A local server/client harness can then use synthetic credentials. |
| macOS SwiftUI build | Toolchain restriction | `xcode-select` points to CLT and `xcodebuild` requires full Xcode. Install compatible Xcode, select it, then run `swift build --product REBEL` in `apps/macos`. |
| iOS build/simulator | Toolchain/signing restriction | Full Xcode and iOS SDK are absent. Install Xcode, then build on a simulator before signing. |
| Packet Tunnel | Signing/engine requirement | Requires NetworkExtension entitlement, app/provider signing and a packet-processing engine that handles `packetFlow`. |
| Remote connection | Missing authorised infrastructure | Supply an authorised profile/endpoint; REBEL will not use scraped public credentials. |
