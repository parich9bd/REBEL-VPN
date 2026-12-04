# Engine security

Never execute an imported command, shell fragment or profile as a shell command. Engine configuration must be generated from a typed allowlist and written with owner-only permissions into a private runtime directory. A future engine supervisor must use argument arrays, constrained environment variables, bounded stdout/stderr, timeouts, structured redaction and a validated executable path.

Engine installation requires a pinned version, provenance evidence, checksum/signature verification, architecture check (including macOS arm64), rollback plan and SBOM/licence record. TUN creation, DNS changes and route changes require platform-native permissions and must be rolled back on failure.

The implemented runtime applies this model to a supplied executable: absolute path, fixed `run`/`-test` arguments, process ownership, timeouts, loopback bind confirmation and mode-0600 temporary configuration. Engine acquisition remains unimplemented until a binary can be independently verified.

Engine discovery uses a bounded five-second version probe to avoid false incompatibility under concurrent local test load. It still uses an explicit executable path and never invokes a shell.
