# Engine security

Never execute an imported command, shell fragment or profile as a shell command. Engine configuration must be generated from a typed allowlist and written with owner-only permissions into a private runtime directory. A future engine supervisor must use argument arrays, constrained environment variables, bounded stdout/stderr, timeouts, structured redaction and a validated executable path.

Engine installation requires a pinned version, provenance evidence, checksum/signature verification, architecture check (including macOS arm64), rollback plan and SBOM/licence record. TUN creation, DNS changes and route changes require platform-native permissions and must be rolled back on failure.
