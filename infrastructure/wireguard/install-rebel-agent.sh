#!/usr/bin/env bash
# Run as root after copying rebel-wg-agent to the server. This grants no shell.
set -Eeuo pipefail
identity="${REBEL_MANAGEMENT_USER:?Set REBEL_MANAGEMENT_USER}"
interface="${REBEL_WG_INTERFACE:-wg0}"
[[ "$identity" =~ ^[a-z_][a-z0-9_-]{0,31}$ ]] || { echo 'Invalid management user.' >&2; exit 64; }
[[ "$interface" =~ ^[a-zA-Z0-9_.-]{1,15}$ ]] || { echo 'Invalid WireGuard interface.' >&2; exit 64; }
install -D -o root -g root -m 0755 rebel-wg-agent /usr/local/libexec/rebel-wg-agent
install -d -o root -g root -m 0700 /etc/rebel-vpn
cat > /etc/sudoers.d/rebel-wg-agent <<EOF
${identity} ALL=(root) NOPASSWD: /usr/local/libexec/rebel-wg-agent *
EOF
chmod 440 /etc/sudoers.d/rebel-wg-agent
visudo -cf /etc/sudoers.d/rebel-wg-agent
cat > /etc/systemd/system/rebel-wg-restore@.service <<'EOF'
[Unit]
Description=Restore REBEL managed WireGuard peers on %i
After=wg-quick@%i.service
Requires=wg-quick@%i.service

[Service]
Type=oneshot
ExecStart=/usr/local/libexec/rebel-wg-agent %i restore
RemainAfterExit=yes
EOF
systemctl daemon-reload
systemctl enable "rebel-wg-restore@${interface}.service"
echo 'Installed restricted REBEL WireGuard agent. Review sudoers before use.'
