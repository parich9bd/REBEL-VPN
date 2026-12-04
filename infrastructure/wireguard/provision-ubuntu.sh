#!/usr/bin/env bash
# Run only on a newly provisioned Ubuntu server as root. Review before use.
set -Eeuo pipefail
umask 077

WG_INTERFACE="${WG_INTERFACE:-wg0}"
WG_PORT="${WG_PORT:-51820}"
WG_NETWORK="${WG_NETWORK:-10.8.0.0/24}"
WG_ADDRESS="${WG_ADDRESS:-10.8.0.1/24}"
WG_DNS="${WG_DNS:-1.1.1.1}"

[[ "$(id -u)" -eq 0 ]] || { echo 'Run as root.' >&2; exit 1; }
valid_ipv4() {
  local address="$1" octet
  [[ "$address" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] || return 1
  IFS=. read -r -a octets <<< "$address"
  for octet in "${octets[@]}"; do (( 10#$octet <= 255 )) || return 1; done
}
[[ "$WG_INTERFACE" =~ ^[a-zA-Z0-9_.-]{1,15}$ ]] || { echo 'Unsafe interface name.' >&2; exit 1; }
[[ "$WG_PORT" =~ ^[0-9]{1,5}$ ]] && (( WG_PORT >= 1 && WG_PORT <= 65535 )) || { echo 'Invalid WG_PORT.' >&2; exit 1; }
[[ "$WG_NETWORK" =~ ^10\.([0-9]{1,3}\.){2}0/24$ ]] && valid_ipv4 "${WG_NETWORK%/24}" || { echo 'WG_NETWORK must be an aligned RFC1918 10/8 /24 CIDR.' >&2; exit 1; }
[[ "$WG_ADDRESS" =~ ^10\.([0-9]{1,3}\.){2}[0-9]{1,3}/24$ ]] && valid_ipv4 "${WG_ADDRESS%/24}" || { echo 'WG_ADDRESS must be an RFC1918 IPv4 CIDR.' >&2; exit 1; }
[[ "${WG_ADDRESS%.*}" == "${WG_NETWORK%/24}" ]] || { echo 'WG_ADDRESS must belong to WG_NETWORK.' >&2; exit 1; }
valid_ipv4 "$WG_DNS" || { echo 'WG_DNS must be an IPv4 address.' >&2; exit 1; }

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends wireguard iptables qrencode

UPLINK="$(ip route show default | awk '/default/ {print $5; exit}')"
[[ -n "$UPLINK" ]] || { echo 'Could not determine default uplink.' >&2; exit 1; }
install -d -m 700 /etc/wireguard
KEY_FILE="/etc/wireguard/${WG_INTERFACE}.key"
if [[ ! -s "$KEY_FILE" ]]; then
  wg genkey | tee "$KEY_FILE" | wg pubkey > "/etc/wireguard/${WG_INTERFACE}.pub"
  chmod 600 "$KEY_FILE" "/etc/wireguard/${WG_INTERFACE}.pub"
fi

cat > "/etc/sysctl.d/99-rebel-vpn.conf" <<EOF
net.ipv4.ip_forward=1
net.ipv4.conf.all.src_valid_mark=1
EOF
sysctl --system

PRIVATE_KEY="$(<"$KEY_FILE")"
cat > "/etc/wireguard/${WG_INTERFACE}.conf" <<EOF
[Interface]
Address = ${WG_ADDRESS}
ListenPort = ${WG_PORT}
PrivateKey = ${PRIVATE_KEY}
SaveConfig = false
PostUp = iptables -C FORWARD -i %i -j ACCEPT 2>/dev/null || iptables -A FORWARD -i %i -j ACCEPT; iptables -C FORWARD -o %i -j ACCEPT 2>/dev/null || iptables -A FORWARD -o %i -j ACCEPT; iptables -t nat -C POSTROUTING -s ${WG_NETWORK} -o ${UPLINK} -j MASQUERADE 2>/dev/null || iptables -t nat -A POSTROUTING -s ${WG_NETWORK} -o ${UPLINK} -j MASQUERADE
PostDown = iptables -D FORWARD -i %i -j ACCEPT 2>/dev/null || true; iptables -D FORWARD -o %i -j ACCEPT 2>/dev/null || true; iptables -t nat -D POSTROUTING -s ${WG_NETWORK} -o ${UPLINK} -j MASQUERADE 2>/dev/null || true
EOF
chmod 600 "/etc/wireguard/${WG_INTERFACE}.conf"

if command -v ufw >/dev/null; then
  ufw allow "${WG_PORT}/udp"
else
  iptables -C INPUT -p udp --dport "$WG_PORT" -j ACCEPT 2>/dev/null || iptables -A INPUT -p udp --dport "$WG_PORT" -j ACCEPT
fi
systemctl enable --now "wg-quick@${WG_INTERFACE}"
wg show "$WG_INTERFACE"
echo "Provisioned. Server public key: $(<"/etc/wireguard/${WG_INTERFACE}.pub")"
echo "Do not paste the private key into chat or commit generated files. Client DNS suggestion: ${WG_DNS}"

