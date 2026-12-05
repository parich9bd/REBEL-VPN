# Engine verification

| Milestone | Status | Evidence |
| --- | --- | --- |
| Unit runtime lifecycle | VERIFIED | Synthetic executable test starts a loopback listener, validates config and shuts down. |
| Trusted Xray executable | BLOCKED | None is installed or provenance-verified on this Mac. |
| Native validation with actual Xray | BLOCKED | Requires the trusted executable. |
| Controlled protocol traffic | BLOCKED | Requires a locally managed VLESS endpoint and actual Xray. |
| Remote proxy connection | BLOCKED | No authorised external profile exists. |
| System-wide VPN | NOT IMPLEMENTED | Requires supported native networking implementation. |

The Phase 09 native core test suite is separate from this table: it verifies profile parsing and evidence-state behaviour, not the Xray executable or a network protocol path.

Phase 12 did not alter engine evidence: no genuine Xray asset, native validation or controlled proxy traffic is available.

Recovery Sprint acquisition evidence: GitHub's official latest-release API returned `v26.11.9` and the macOS arm64 asset digest above. The downloaded archive did not match that digest and was not a valid ZIP, so it was removed without execution. Acquisition Recovery confirmed an expected size of `15,319,055` bytes, but GitHub's 302 target timed out and Range resume was not safe.

First Real Connection Verification: a locally supplied official archive passed independent size/digest verification, archive-path inspection and arm64 architecture inspection. Its extracted executable retained quarantine, was rejected by `spctl`, and `xray version` exited `137` without output. The runtime was not bypassed or used; genuine Xray validation and traffic remain blocked.

Owner-approval preparation: the verified executable is retained at `/Users/alfa/Desktop/REBEL-Vpn/.local/engines/xray/v26.11.9/xray`, Git-ignored, with SHA-256 `1b2d5ebe3a4c332203db24b81a052c6d6688a7f80705090f031b7416013ee1b2`. It is arm64 Mach-O, ad-hoc signed and retains `com.apple.quarantine`. A normal `xray version` attempt exited `137`; `spctl --assess --type execute --verbose=4` reported `rejected` (exit `3`). No security policy, signature or quarantine attribute was changed.
