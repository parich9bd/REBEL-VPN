# Blocker register

| Blocker | Classification | Evidence / smallest owner action |
| --- | --- | --- |
| Trusted Xray runtime | Network restriction / incomplete download | Official GitHub API confirms `v26.11.9`, `Xray-macos-arm64-v8a.zip`, size `15,319,055`, SHA-256 `233f0c66681cd0726f81a6b2b6ed6a5710869e312047b522e46ed53035bebd26`. A recovery transfer advanced slowly then resume replaced the partial with `1,560,576` bytes, demonstrating unusable Range semantics. A header probe received GitHub's 302 but timed out at `release-assets.githubusercontent.com` after 7.672 seconds. No artifact was executed; both temporary directories were removed. Owner action: provide the intact official asset plus digest or permit reliable access to GitHub release assets. |
| Genuine VLESS traffic | Missing verified dependency | Depends on the Xray asset. A local server/client harness can then use synthetic credentials. |
| macOS SwiftUI build | Toolchain restriction | `xcode-select` points to CLT and `xcodebuild` requires full Xcode. Install compatible Xcode, select it, then run `swift build --product REBEL` in `apps/macos`. |
| iOS build/simulator | Toolchain/signing restriction | Full Xcode and iOS SDK are absent. Install Xcode, then build on a simulator before signing. |
| Packet Tunnel | Signing/engine requirement | Requires NetworkExtension entitlement, app/provider signing and a packet-processing engine that handles `packetFlow`. |
| Remote connection | Missing authorised infrastructure | Supply an authorised profile/endpoint; REBEL will not use scraped public credentials. |
