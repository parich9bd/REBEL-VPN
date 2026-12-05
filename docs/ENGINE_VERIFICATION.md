# Engine verification

| Milestone | Status | Evidence |
| --- | --- | --- |
| Unit runtime lifecycle | VERIFIED | Synthetic executable test starts a loopback listener, validates config and shuts down. |
| Trusted Xray executable | VERIFIED | Owner-approved Xray 26.11.9, arm64, retained in Git-ignored `.local`. |
| Native validation with actual Xray | VERIFIED | Genuine `xray run -test` accepted local VLESS/TLS client and server configs. |
| Controlled protocol traffic | VERIFIED | Loopback-only VLESS/TLS server/client, SOCKS5 proxy and HTTP response passed three consecutive runs. |
| Foreground operational CLI | VERIFIED (controlled local path) | Native validation, loopback readiness, SOCKS HTTP response and owned shutdown were exercised with genuine Xray. |
| Remote TLS proxy connection | BLOCKED | No authorised external profile exists. |
| Remote REALITY proxy connection | BLOCKED | Parser/compiler support exists; no authorised REALITY traffic evidence exists. |
| Public exit diagnostic | IMPLEMENTED / BLOCKED | Explicit direct/proxied bounded HTTPS diagnostic exists; it needs a running authorised remote proxy before it can produce evidence. |
| System-wide VPN | NOT IMPLEMENTED | Requires supported native networking implementation. |

The Phase 09 native core test suite is separate from this table: it verifies profile parsing and evidence-state behaviour, not the Xray executable or a network protocol path.

Phase 12 did not alter engine evidence: no genuine Xray asset, native validation or controlled proxy traffic is available.

Recovery Sprint acquisition evidence: GitHub's official latest-release API returned `v26.11.9` and the macOS arm64 asset digest above. The downloaded archive did not match that digest and was not a valid ZIP, so it was removed without execution. Acquisition Recovery confirmed an expected size of `15,319,055` bytes, but GitHub's 302 target timed out and Range resume was not safe.

First Real Connection Verification: a locally supplied official archive passed independent size/digest verification, archive-path inspection and arm64 architecture inspection. Its extracted executable retained quarantine, was rejected by `spctl`, and `xray version` exited `137` without output. The runtime was not bypassed or used; genuine Xray validation and traffic remain blocked.

Owner-approval preparation: the verified executable is retained at `/Users/alfa/Desktop/REBEL-Vpn/.local/engines/xray/v26.11.9/xray`, Git-ignored, with SHA-256 `1b2d5ebe3a4c332203db24b81a052c6d6688a7f80705090f031b7416013ee1b2`. It is arm64 Mach-O, ad-hoc signed and retains `com.apple.quarantine`. A normal `xray version` attempt exited `137`; `spctl --assess --type execute --verbose=4` reported `rejected` (exit `3`). No security policy, signature or quarantine attribute was changed.

After explicit owner approval, Xray reported `26.11.9` (`676eaf6`, `go1.27.3 darwin/arm64`). The controlled harness uses synthetic UUIDs, ephemeral mode-0600 configs, a locally trusted TLS certificate and loopback listeners only. Native logs show SOCKS -> VLESS/TLS client -> VLESS/TLS server -> allowlisted local SOCKS bridge traversal; curl received the complete HTTP marker. The original HTTP-outbound topology deadlocked because that Xray outbound waits for first payload before CONNECT while SOCKS clients send it after connection success. The replacement SOCKS outbound avoids that payload dependency. A later empty-reply defect was an invalid fixture response: shell escaping emitted literal `\\r\\n` rather than HTTP CRLF. No remote endpoint, system route, DNS or system VPN is verified.
