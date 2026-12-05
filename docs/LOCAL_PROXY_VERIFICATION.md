# Local proxy verification

Synthetic runtime tests verify only process ownership, temporary file cleanup, loopback listener detection and stop handling. They are not Xray evidence.

The genuine verification sequence is complete for the local proxy evidence level: the owner-approved `Xray 26.11.9` validated the generated VLESS/TLS configs; curl received `REBEL_VLESS_OK` through loopback SOCKS -> VLESS/TLS client -> VLESS/TLS server -> a destination-allowlisted local SOCKS bridge -> local origin. The operational foreground CLI also completed native validation, reported `RUNNING`, verified HTTP status 200 through its SOCKS listener, and reported `STOPPED` after SIGTERM. The harness proves fail-closed behaviour for a stopped Xray server, invalid TLS trust anchor, invalid VLESS credential and unavailable HTTP origin; its trap removes owned processes, private configs, certificate and credentials.

The Recovery Sprint attempted official Xray acquisition but rejected a truncated/invalid ZIP at the checksum stage. No genuine runtime, client, server, SOCKS listener or traffic test was run. A later locally supplied archive passed integrity checks, but macOS Gatekeeper rejected its ad-hoc-signed quarantined executable. No bypass was attempted; local protocol verification remains blocked.

This verifies application-level proxy traffic only. It does not verify DNS routing for other applications, system-wide VPN, a public exit or NetworkExtension.
