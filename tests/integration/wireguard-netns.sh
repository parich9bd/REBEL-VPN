#!/usr/bin/env bash
# Genuine Linux-only WireGuard integration test. Requires root, iproute2 and wg.
set -Eeuo pipefail
command -v ip >/dev/null && command -v wg >/dev/null && command -v ping >/dev/null || { echo 'ip, wg and ping are required.' >&2; exit 2; }
[[ "$(id -u)" -eq 0 ]] || { echo 'Run as root in a disposable Linux environment.' >&2; exit 2; }
suffix="$$"; server_ns="rebel-server-$suffix"; client_ns="rebel-client-$suffix"
cleanup(){ ip netns del "$server_ns" 2>/dev/null || true; ip netns del "$client_ns" 2>/dev/null || true; }
trap cleanup EXIT
ip netns add "$server_ns"; ip netns add "$client_ns"
ip link add "rebel-s-$suffix" type veth peer name "rebel-c-$suffix"
ip link set "rebel-s-$suffix" netns "$server_ns"; ip link set "rebel-c-$suffix" netns "$client_ns"
ip -n "$server_ns" addr add 192.0.2.1/24 dev "rebel-s-$suffix"; ip -n "$client_ns" addr add 192.0.2.2/24 dev "rebel-c-$suffix"
ip -n "$server_ns" link set lo up; ip -n "$client_ns" link set lo up; ip -n "$server_ns" link set "rebel-s-$suffix" up; ip -n "$client_ns" link set "rebel-c-$suffix" up
server_private="$(wg genkey)"; client_private="$(wg genkey)"
server_public="$(printf '%s\n' "$server_private" | wg pubkey)"; client_public="$(printf '%s\n' "$client_private" | wg pubkey)"
ip netns exec "$server_ns" sh -ceu "printf '%s\n' '$server_private' | wg set wg0 private-key /dev/stdin listen-port 51820 peer '$client_public' allowed-ips 10.77.0.2/32; ip link set wg0 up; ip addr add 10.77.0.1/24 dev wg0"
ip netns exec "$client_ns" sh -ceu "printf '%s\n' '$client_private' | wg set wg0 private-key /dev/stdin peer '$server_public' endpoint 192.0.2.1:51820 allowed-ips 10.77.0.1/32 persistent-keepalive 1; ip link set wg0 up; ip addr add 10.77.0.2/24 dev wg0"
ip netns exec "$client_ns" ping -c 3 -W 2 10.77.0.1 >/dev/null
handshake="$(ip netns exec "$server_ns" wg show wg0 latest-handshakes | awk 'NR==1 {print $2}')"
received="$(ip netns exec "$server_ns" wg show wg0 transfer | awk 'NR==1 {print $2}')"
[[ "$handshake" =~ ^[1-9][0-9]*$ && "$received" =~ ^[1-9][0-9]*$ ]] || { echo 'No confirmed handshake/traffic evidence.' >&2; exit 1; }
ip netns exec "$server_ns" wg set wg0 peer "$client_public" remove
if ip netns exec "$client_ns" ping -c 1 -W 1 10.77.0.1 >/dev/null 2>&1; then echo 'Peer revocation did not stop tunnel traffic.' >&2; exit 1; fi
echo 'WireGuard netns integration passed: handshake, encrypted ping, counters, and peer revocation verified.'
