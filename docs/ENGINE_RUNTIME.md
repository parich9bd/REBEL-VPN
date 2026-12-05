# Engine runtime

Xray-core is the initial executable-runtime candidate, used only as an externally supplied, explicit absolute-path executable. REBEL does not download, install, bundle or redistribute it. The registry reports `NOT_INSTALLED`, `AVAILABLE`, `INCOMPATIBLE`, `BLOCKED`, or `UNAVAILABLE`; a parser alone never makes a protocol runtime-capable.

`LocalEngineRuntime` uses argument arrays, a private mode-0600 temporary configuration, loopback-only SOCKS listener, bounded start/stop windows, owned-child-only termination and automatic temporary-directory cleanup. It does not alter system proxy settings, DNS, routes or TUN interfaces. Local-proxy readiness is not a verified proxy connection, and is never a system VPN claim.

## Foreground operator CLI

`npm run proxy -- validate` and `npm run proxy -- run` accept a VLESS URI only from standard input. They reject profile arguments, do not persist a profile, and show only redacted profile fields. `run` requires an explicit absolute Xray executable and a port in the unprivileged range. It validates the generated configuration with Xray before it starts the owned process, then reports its loopback listener as `RUNNING` and stays in the foreground. `SIGINT`/`SIGTERM` stops the owned child and removes the private configuration.

If the owned Xray process exits unexpectedly, the foreground CLI removes its private runtime resources and returns a classified termination error; it does not pretend to remain connected and does not reconnect automatically. A bound listener is only readiness evidence; protocol and exit evidence require explicit successful diagnostics.

For a controlled path only, `--verify-url http://host/path` sends a SOCKS5 request and requires a 2xx HTTP response. This is proxy-path evidence, not a connectivity or system-VPN claim. `--ca-file /absolute/path` may supply an explicit local trust anchor for a controlled self-signed TLS test. It is not a bypass: compiler output always keeps `allowInsecure: false`.
