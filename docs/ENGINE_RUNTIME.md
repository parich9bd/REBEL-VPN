# Engine runtime

Xray-core is the initial executable-runtime candidate, used only as an externally supplied, explicit absolute-path executable. REBEL does not download, install, bundle or redistribute it. The registry reports `NOT_INSTALLED`, `AVAILABLE`, `INCOMPATIBLE`, `BLOCKED`, or `UNAVAILABLE`; a parser alone never makes a protocol runtime-capable.

`LocalEngineRuntime` uses argument arrays, a private mode-0600 temporary configuration, loopback-only SOCKS listener, bounded start/stop windows, owned-child-only termination and automatic temporary-directory cleanup. It does not alter system proxy settings, DNS, routes or TUN interfaces. Local-proxy readiness is not a verified proxy connection, and is never a system VPN claim.

At review time, Xray-core `v26.9.9` is an upstream pre-release candidate rather than a pinned deployment. The host has no trusted Xray executable, checksum-verified release asset or authorised remote profile, therefore actual Xray validation, protocol traffic and remote connectivity are blocked.

Phase 09 rechecked the local executable path, Homebrew installation record and common cache locations: none contained Xray. No download was attempted because the project has no verified checksum/provenance workflow for a selected release asset yet.
