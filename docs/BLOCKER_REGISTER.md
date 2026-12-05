# Blocker register

| Blocker | Classification | Evidence / smallest owner action |
| --- | --- | --- |
| Trusted Xray runtime | Operating-system execution policy | The owner supplied the official `v26.11.9` macOS arm64 asset. Independent checks confirmed size `15,319,055`, SHA-256 `233f0c66681cd0726f81a6b2b6ed6a5710869e312047b522e46ed53035bebd26`, flat archive paths and arm64 Mach-O architecture. `spctl --assess --type execute --verbose=4` rejected the extracted binary; it has an ad-hoc signature, no TeamIdentifier and active quarantine. `xray version` ended with exit `137` and no output. No Gatekeeper bypass occurred; the temporary extraction was removed. Owner action: explicitly approve the verified binary through macOS security controls, or provide an Apple-notarized/appropriately signed official distribution. |
| Genuine VLESS traffic | Missing verified dependency | Depends on the Xray asset. A local server/client harness can then use synthetic credentials. |
| macOS SwiftUI build | Toolchain restriction | `xcode-select` points to CLT and `xcodebuild` requires full Xcode. Install compatible Xcode, select it, then run `swift build --product REBEL` in `apps/macos`. |
| iOS build/simulator | Toolchain/signing restriction | Full Xcode and iOS SDK are absent. Install Xcode, then build on a simulator before signing. |
| Packet Tunnel | Signing/engine requirement | Requires NetworkExtension entitlement, app/provider signing and a packet-processing engine that handles `packetFlow`. |
| Remote connection | Missing authorised infrastructure | Supply an authorised profile/endpoint; REBEL will not use scraped public credentials. |
