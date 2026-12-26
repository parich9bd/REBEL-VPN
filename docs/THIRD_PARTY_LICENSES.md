# Third-party licence decision record

No third-party connection engine is distributed by this repository today.

- WireGuard userspace/kernel tooling: evaluate packaging licence and platform distribution separately from its protocol.
- sing-box: upstream states GPL-3.0-or-later. Do not bundle, statically link or ship it until counsel has accepted the distribution model and notices/source obligations.
- Xray-core: upstream states MPL-2.0. REBEL has an unbundled separate-process integration candidate only. MPL obligations can apply to modified covered source files and executable distribution still requires notices/source availability for covered code; obtain legal review before distribution.
- Apple NetworkExtension: subject to Apple SDK, entitlement, signing and App Store terms.

Before any release, generate a machine-readable SBOM, pin versions and hashes, retain upstream notices, review transitive dependencies and verify current licences from the upstream repositories.

Commercial use is not itself prohibited by GPL-3.0-or-later or MPL-2.0, but the compliance consequences depend on what is conveyed and modified. This document is an engineering decision record, not legal advice.

The native macOS source links only Apple system frameworks and contains no bundled Xray/sing-box code or binary. Apple SDK and App Store terms will apply once a signed application is prepared.

The shared Apple package and iOS source also bundle no third-party engine. Any future WireGuardKit, sing-box or Xray-compatible library selection needs an independent licence, source-distribution and App Store review.

Phase 16B assessment: `SwiftyXrayKit` declares Apache-2.0 but wraps a patched `libXray-apple`/Xray build; do not adopt it until its exact source revision, generated XCFramework, transitive notices/SBOM and compatibility with REBEL’s approved Xray version are reviewed. `tun2socks` declares MIT, but its gVisor and other Go dependencies require a complete transitive review and it is not selected for Apple Packet Tunnel use.
