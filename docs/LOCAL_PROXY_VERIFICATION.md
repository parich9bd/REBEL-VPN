# Local proxy verification

Synthetic runtime tests verify only process ownership, temporary file cleanup, loopback listener detection and stop handling. They are not Xray evidence.

The genuine verification sequence is blocked pending a trusted Xray binary: run `xray version`; verify expected architecture; run native configuration validation; start a local Xray server with synthetic credentials and a local HTTP origin; start the REBEL client SOCKS proxy; make an HTTP request through the proxy; use invalid credentials as a negative control; stop both owned processes; confirm their private temporary directories were removed.

The Recovery Sprint attempted official Xray acquisition but rejected a truncated/invalid ZIP at the checksum stage. No genuine runtime, client, server, SOCKS listener or traffic test was run. A later locally supplied archive passed integrity checks, but macOS Gatekeeper rejected its ad-hoc-signed quarantined executable. No bypass was attempted; local protocol verification remains blocked.

This verifies application-level proxy traffic only. It does not verify DNS routing for other applications, system-wide VPN, a public exit or NetworkExtension.
