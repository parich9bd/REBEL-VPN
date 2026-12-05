# Native engine integration

The selected development boundary is native ownership of an explicit child process that invokes the existing reviewed CLI, rather than a second Swift Xray compiler/runtime. There is no localhost control API, generic shell command bridge, background daemon or administrator privilege requirement. The `Process` adapter uses absolute Node/CLI/Xray paths, structured arguments and stdin-only credential delivery; it observes child termination and reports it as failure.

The existing CLI performs engine validation, mode-0600 temporary configuration, loopback binding, owned-child shutdown and cleanup. The macOS UI reports process start/listener readiness separately from protocol traffic and system VPN evidence.

NetworkExtension is future work. A real Packet Tunnel Provider requires full Xcode, NetworkExtension entitlement, code signing, App Groups/Keychain access-group planning and physical-device evidence. No extension target is included because this environment cannot build or provision one.
