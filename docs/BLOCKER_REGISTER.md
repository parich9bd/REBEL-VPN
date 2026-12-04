# Blocker register

| Blocker | Classification | Evidence / smallest owner action |
| --- | --- | --- |
| Trusted Xray runtime | Network restriction / incomplete download | Official GitHub API identified `v26.11.9`, `Xray-macos-arm64-v8a.zip`, published SHA-256 `233f0c66681cd0726f81a6b2b6ed6a5710869e312047b522e46ed53035bebd26`. A bounded HTTPS transfer produced SHA-256 `7dc5da6a50155b67a7d1f862a392cf0068dcd26a73c4d84abe587937a0e9fc8d`, and `unzip` rejected it as incomplete. It was never executed and was removed. Owner action: provide the official asset intact or permit a reliable official GitHub transfer. |
| Genuine VLESS traffic | Missing verified dependency | Depends on the Xray asset. A local server/client harness can then use synthetic credentials. |
| macOS SwiftUI build | Toolchain restriction | `xcode-select` points to CLT and `xcodebuild` requires full Xcode. Install compatible Xcode, select it, then run `swift build --product REBEL` in `apps/macos`. |
| iOS build/simulator | Toolchain/signing restriction | Full Xcode and iOS SDK are absent. Install Xcode, then build on a simulator before signing. |
| Packet Tunnel | Signing/engine requirement | Requires NetworkExtension entitlement, app/provider signing and a packet-processing engine that handles `packetFlow`. |
| Remote connection | Missing authorised infrastructure | Supply an authorised profile/endpoint; REBEL will not use scraped public credentials. |
