# Native engine integration

The selected boundary is direct native ownership of an explicit, user-reviewed engine executable. There is no localhost control API, generic command bridge, background daemon or administrator privilege requirement.

Before enabling execution, the macOS application must reuse the typed Xray configuration contract, validate with the engine, create a mode-0600 temporary file, bind only loopback and retain a child-process handle. It must report process start and listener readiness separately from protocol traffic and system VPN evidence.

NetworkExtension is future work. A real Packet Tunnel Provider requires full Xcode, NetworkExtension entitlement, code signing, App Groups/Keychain access-group planning and physical-device evidence. No extension target is included because this environment cannot build or provision one.
