#!/usr/bin/env bash
# Genuine Linux WireGuard integration test. Requires Docker Desktop's Linux VM.
set -Eeuo pipefail

image="${REBEL_WG_TEST_IMAGE:-ubuntu:24.04}"
network="rebel-wg-test-$$"
server="rebel-wg-server-$$"
client="rebel-wg-client-$$"
cleanup() {
  docker rm -f "$server" "$client" >/dev/null 2>&1 || true
  docker network rm "$network" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker network create "$network" >/dev/null
docker image inspect "$image" >/dev/null 2>&1 || docker pull "$image" >/dev/null
for name in "$server" "$client"; do
  docker run -d --rm --privileged --network "$network" --name "$name" --entrypoint sh "$image" -c 'sleep infinity' >/dev/null
  docker exec "$name" sh -ceu '
    if command -v apt-get >/dev/null; then
      apt-get update -qq && apt-get install -y -qq --no-install-recommends wireguard-tools iputils-ping >/dev/null
    elif command -v apk >/dev/null; then
      apk add --no-cache wireguard-tools iputils >/dev/null
    else
      echo "Unsupported test image package manager." >&2; exit 1
    fi'
done

server_private="$(docker exec "$server" wg genkey)"
client_private="$(docker exec "$client" wg genkey)"
server_public="$(printf '%s\n' "$server_private" | docker exec -i "$server" wg pubkey)"
client_public="$(printf '%s\n' "$client_private" | docker exec -i "$client" wg pubkey)"
server_ip="$(docker inspect -f '{{range.NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$server")"

docker exec "$server" sh -ceu "umask 077; printf '%s' '$server_private' | wg set wg0 private-key /dev/stdin listen-port 51820 peer '$client_public' allowed-ips 10.77.0.2/32; ip link set wg0 up; ip address add 10.77.0.1/24 dev wg0"
docker exec "$client" sh -ceu "umask 077; printf '%s' '$client_private' | wg set wg0 private-key /dev/stdin peer '$server_public' endpoint '$server_ip:51820' allowed-ips 10.77.0.1/32 persistent-keepalive 1; ip link set wg0 up; ip address add 10.77.0.2/24 dev wg0"
docker exec "$client" ping -c 3 -W 2 10.77.0.1 >/dev/null

handshake="$(docker exec "$server" wg show wg0 latest-handshakes | awk 'NR==1 {print $2}')"
received="$(docker exec "$server" wg show wg0 transfer | awk 'NR==1 {print $2}')"
[[ "$handshake" =~ ^[1-9][0-9]*$ ]] || { echo 'No WireGuard handshake observed.' >&2; exit 1; }
[[ "$received" =~ ^[1-9][0-9]*$ ]] || { echo 'No encrypted traffic counter observed.' >&2; exit 1; }
echo 'WireGuard integration passed: encrypted peer ping, handshake, and transfer counter verified.'
