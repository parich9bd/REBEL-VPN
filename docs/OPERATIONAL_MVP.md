# Operational MVP

The local-proxy MVP is **VERIFIED for a controlled loopback VLESS/TLS path**. It must not be described as a system-wide VPN, public exit or remote service.

The safe current workflow is offline only: validate an authorised profile through the parser, inspect `npm run doctor`, and keep all profile secrets out of command-line arguments and browser storage. Do not start a runtime until a verified executable and local test harness are available.

When an official Xray macOS arm64 asset is supplied, the next operator workflow is: verify the published checksum/signature and architecture; configure its absolute path; run engine discovery and native validation using a mode-0600 temporary config; run a controlled local server/client test; then verify cleanup. No remote endpoint is required for that controlled test.

The current official target is GitHub release `v26.11.9`, asset `Xray-macos-arm64-v8a.zip` (expected size `15,319,055` bytes). Verify SHA-256 against `233f0c66681cd0726f81a6b2b6ed6a5710869e312047b522e46ed53035bebd26` before extraction or execution. A failed transfer must be deleted rather than retried as an executable. On this Mac the verified archive's ad-hoc-signed quarantined binary is Gatekeeper-rejected; explicit owner approval or an appropriately signed distribution is required before execution.

After macOS approval, run exactly:

```sh
/Users/alfa/Desktop/REBEL-Vpn/.local/engines/xray/v26.11.9/xray version
```

Approve through **System Settings → Privacy & Security**, using the macOS prompt/allow action for this verified binary. Do not remove quarantine, disable Gatekeeper, re-sign the executable or use `sudo`.

The owner approved this exact binary and local verification subsequently passed. The fixture keeps TLS verification enabled, uses only synthetic credentials, does not alter DNS/routes/proxies, and accepts only `example.test:80` at its local bridge.
