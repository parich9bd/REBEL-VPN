# Local WireGuard integration test

`tests/integration/wireguard-tunnel.sh` creates two privileged Ubuntu containers in Docker Desktop’s Linux VM, installs `wireguard-tools`, creates an encrypted tunnel, pings the server tunnel IP, and asserts a current handshake plus non-zero encrypted receive bytes.

It neither changes macOS routing nor the host firewall, and removes its containers and network on exit. It does **not** prove macOS/iOS tunnel operation, remote UDP reachability, DNS handling, exit routing, or restricted-network access.

Run it only where Docker Desktop is authorised and its daemon is available:

```sh
bash tests/integration/wireguard-tunnel.sh
```

If the default Ubuntu image cannot be retrieved but a suitable local Linux image exists, set `REBEL_WG_TEST_IMAGE` to its exact image reference. The test detects `apt` or `apk`; package installation still needs the image's package repository to be reachable.

This test requires the Docker Linux VM to allow privileged containers and WireGuard support in its kernel. If either is unavailable, it fails rather than emitting a simulated pass.

On this development machine, a run on 2026-12-04 could not reach a verdict: Docker Hub returned HTTP 403 for `ubuntu:24.04`; the official registry `/v2/` endpoint and Docker token service also both returned HTTP 403. DNS resolved and HTTPS completed, so this is consistent with a registry access policy/proxy restriction rather than a DNS or TLS failure. The local Alpine fallback did not finish package setup within the controlled execution window. Temporary REBEL resources from that interrupted attempt were explicitly removed. This is a test-environment/network access blocker, not evidence of a tunnel.
