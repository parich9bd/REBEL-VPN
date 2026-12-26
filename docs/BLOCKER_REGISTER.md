# Blocker register

Phase 16A update: Xcode first-launch completed successfully, but zero valid code-signing identities were found. Packet Tunnel provisioning and entitlement availability for the intended team remain unverified. No system tunnel implementation is claimed.

| Blocker | Classification | Evidence / smallest owner action |
| --- | --- | --- |
| Trusted Xray runtime | Resolved by explicit owner approval | Official `v26.11.9` archive/digest and arm64 executable were independently checked. The verified Git-ignored binary ran normally after owner approval; no Gatekeeper control was bypassed. |
| Genuine VLESS traffic | Resolved for controlled local evidence | Three consecutive loopback-only VLESS/TLS SOCKS runs returned the complete HTTP marker. Remote traffic remains separately blocked. |
| Native macOS adapter traffic | Resolved for controlled local evidence | The built SwiftUI app imported a synthetic profile from Keychain, started the verified CLI/Xray path against a loopback-only VLESS/TLS fixture, carried the HTTP marker, and cleaned up on disconnect, child failure and app termination. Remote traffic remains separately blocked. |
| macOS SwiftUI build | Resolved for development | Xcode 27.3 is selected; native core tests, SwiftUI executable build and ad-hoc-signed local `REBEL.app` launch were verified. `xcodebuild -checkFirstLaunchStatus` still returned exit 69, so complete first-launch steps if Xcode UI requires them. Distribution signing/notarisation remain unverified. |
| iOS build/simulator | Signing/verification restriction | Xcode 27.3 and the iOS SDK are available, but no simulator build, signing team or device evidence has been completed. |
| Packet Tunnel | Owner signing/engine review | A free Personal Team cannot provision Network Extensions. Owner needs an enrolled Apple Developer Program team, Apple Development identity and entitlement-bearing app/provider profiles; then review/pin an ARM64 Xray packetFlow bridge and run authorised controlled tests. |
| First remote VLESS connection | Missing authorised profile | On the intended machine, paste an authorised TLS/REALITY VLESS URI through the non-echoing stdin workflow in `REMOTE_CONNECTION_GUIDE.md`; do not send it through chat, Git, browser storage or logs. |
