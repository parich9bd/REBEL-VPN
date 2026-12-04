# REBEL WireGuard server agent

The server agent supports only these fixed operations: `health`, `inventory`, `add-peer`, `remove-peer`, and `restore`. Its input validation permits a WireGuard public key and an RFC1918 `10/8` `/32` address only.

The installer creates a root-owned executable, a mode-`0700` state directory, a narrow `sudoers` entry for the dedicated management identity, and a `rebel-wg-restore@` systemd unit. It does not grant a shell or unrestricted passwordless sudo.

Agent output is structured JSON. Inventory deliberately excludes the interface private key and peer preshared keys. The management service also rejects malformed agent output.

Before deployment, review the installer against the exact target host and retain console access for recovery. This agent has not yet been installed on an authorised remote REBEL server.
