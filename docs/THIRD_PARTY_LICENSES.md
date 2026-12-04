# Third-party licence decision record

No third-party connection engine is distributed by this repository today.

- WireGuard userspace/kernel tooling: evaluate packaging licence and platform distribution separately from its protocol.
- sing-box: upstream states GPL-3.0-or-later. Do not bundle, statically link or ship it until counsel has accepted the distribution model and notices/source obligations.
- Xray-core: upstream states MPL-2.0. This remains an evaluation alternative, not an endorsed implementation.
- Apple NetworkExtension: subject to Apple SDK, entitlement, signing and App Store terms.

Before any release, generate a machine-readable SBOM, pin versions and hashes, retain upstream notices, review transitive dependencies and verify current licences from the upstream repositories.
