# First authorised remote connection

REBEL has no authorised remote VLESS profile in this repository. Do not send a profile in chat, a Git commit, a browser form, shell history, a ticket, or an audit record. The minimum owner action is to provide the profile directly in a terminal session on the intended machine, using the non-echoing workflow below.

Only the existing strict VLESS parser is supported: TLS and REALITY profiles accepted by `npm run proxy -- validate`. Parsing and Xray native validation do not connect. REALITY traffic is **not verified** until an authorised REALITY endpoint completes the same evidence sequence below.

```sh
read -rs 'REBEL_PROFILE?Paste authorised VLESS URI: '; printf '\n'
printf '%s' "$REBEL_PROFILE" | npm run proxy -- validate
printf '%s' "$REBEL_PROFILE" | npm run proxy -- run \
  --xray /absolute/path/to/xray --socks-port 1080
unset REBEL_PROFILE
```

Keep the second command in the foreground. Its JSON output distinguishes redacted profile validity, `RUNNING` listener readiness and `STOPPED` cleanup; none alone proves remote traffic. Press Ctrl-C for controlled disconnection.

With an authorised remote TLS endpoint running, explicitly request the bounded public-exit diagnostic in a second terminal:

```sh
npm run proxy -- diagnose --socks-port 1080
```

It makes one direct and one SOCKS-proxied HTTPS request to `api.ipify.org?format=json`, validates both returned IPs and reports their timestamp and whether the addresses differ. The proxied request sends the hostname through SOCKS, so hostname resolution is proxy-side. The direct request uses normal local DNS. A matching IP is evidence to investigate, not proof that authentication failed. Neither result proves anonymity, DNS-leak protection, or system-wide VPN protection.

For remote evidence, record only redacted command output: native validation result, listener readiness, successful HTTPS request through SOCKS, complete response, diagnostic result, and controlled shutdown. Never record the URI, UUID, subscription URL, private key or generated config.
