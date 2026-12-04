# Infrastructure engine

REBEL uses a deliberately narrow control path:

`browser → same-origin web boundary → management API (unprivileged) → OpenSSH → restricted server agent → wg`

The API never opens an SSH port, stores SSH private keys in SQLite, or accepts a command string. A remote host is managed only after its metadata, host-key fingerprint, and exact known-host entry have been explicitly registered.

## Enabling SSH mode

Set these **outside the repository** on the management host:

```sh
REBEL_INFRA_MODE=ssh
REBEL_SSH_IDENTITY_FILE=/absolute/path/to/rebel-agent-ed25519
REBEL_SSH_KNOWN_HOSTS_FILE=/absolute/path/to/rebel-known-hosts
```

The identity file must not be group/world-readable. `known_hosts` must contain the host's already-verified key. The adapter runs OpenSSH with `StrictHostKeyChecking=yes`, isolated known-hosts, `BatchMode`, bounded connection attempts, and timeouts. A changed or missing host key fails closed.

## Server onboarding

1. Acquire a Linux host you legitimately control and provision WireGuard using the reviewed bootstrap.
2. Create a dedicated non-interactive management user and an SSH keypair stored only on the management host.
3. Verify the host key through an independent trusted channel, then add that exact key to the dedicated `known_hosts` file. Do not use `ssh-keyscan` as trust establishment.
4. Copy [rebel-wg-agent](/Users/alfa/Desktop/REBEL-Vpn/infrastructure/wireguard/rebel-wg-agent) and [install-rebel-agent.sh](/Users/alfa/Desktop/REBEL-Vpn/infrastructure/wireguard/install-rebel-agent.sh) to the server. Run the installer as root with `REBEL_MANAGEMENT_USER` and `REBEL_WG_INTERFACE` set.
5. Register the server's management host, port, username, verified host-key fingerprint, and WireGuard interface as a complete set. Partial management metadata is rejected.

The agent persists managed public-key/address pairs under root-owned `/etc/rebel-vpn`, applies them live with `wg set`, and enables a restore unit for restart recovery. It never accepts a private key or an arbitrary command.

## Reconciliation and evidence

`GET /api/v1/servers/:id/reconciliation` compares active database devices with remote inventory. It reports missing peers, unexpected peers, and address drift without deleting or changing unknown remote peers.

An available agent proves only that the management path responded. It does not prove a client handshake, internet routing, public exit IP, DNS safety, IPv6 safety, or restricted-network access.
