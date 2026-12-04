# WireGuard deployment

## Scope and trust boundary

This script provisions a **single** Ubuntu server as a WireGuard exit node. It does not create client keys, users, database records, or a public API. Those actions need authenticated control-plane design first.

## Prerequisites

1. A legitimate Ubuntu 24.04 ARM server with a public IPv4 address. Oracle Cloud Always Free is the selected zero-cost candidate, subject to account registration, identity/payment-card verification, regional capacity, and its terms.
2. An Oracle security-list/NSG ingress rule for UDP 51820 from intended client networks. Do not open SSH globally; use the provider console or a restricted source CIDR.
3. Root access through the provider console or an already secured SSH path.

## Provision

Copy only the reviewed repository script to the server, then run it as root:

```sh
sudo bash provision-ubuntu.sh
sudo wg show wg0
```

The script enables forwarding, NAT, a UDP listener, and a persistent `wg-quick@wg0` service. It intentionally prints only the **public** server key.

## Required evidence before claiming VPN support

- `wg show wg0` has a recent peer handshake and non-zero transfer counters.
- Client public IP differs from its direct public IP and matches the server egress.
- DNS resolution succeeds over the tunnel.
- Disconnecting restores direct routing.
- A leak test and an IPv6 policy test are performed from an actual client.

No generated client configuration belongs in the repository.

