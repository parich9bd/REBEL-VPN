#!/usr/bin/env bash
set -euo pipefail

: "${REBEL_XRAY_EXECUTABLE:?Set REBEL_XRAY_EXECUTABLE to the approved Xray binary}"
test -x "$REBEL_XRAY_EXECUTABLE"

fixture_dir=$(mktemp -d "${TMPDIR:-/tmp}/rebel-native-fixture.XXXXXX")
origin_pid=''
bridge_pid=''
server_pid=''
cleanup() {
  for pid in "$server_pid" "$bridge_pid" "$origin_pid"; do test -n "$pid" && kill "$pid" 2>/dev/null || true; done
  for pid in "$server_pid" "$bridge_pid" "$origin_pid"; do test -n "$pid" && wait "$pid" 2>/dev/null || true; done
  rm -rf "$fixture_dir"
}
trap cleanup EXIT INT TERM

next_port() { node -e 'const net=require("net");const server=net.createServer();server.listen(0,"127.0.0.1",()=>{console.log(server.address().port);server.close()})'; }
uuid=$($REBEL_XRAY_EXECUTABLE uuid)
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$fixture_dir/key.pem" -out "$fixture_dir/ca.pem" -subj /CN=localhost -addext 'subjectAltName=DNS:localhost' -days 1 >/dev/null 2>&1
node -e 'const net=require("net"),fs=require("fs");const server=net.createServer(socket=>socket.once("data",()=>socket.end("HTTP/1.1 200 OK\r\nContent-Length: 14\r\nConnection: close\r\n\r\nREBEL_VLESS_OK")));server.listen(0,"127.0.0.1",()=>fs.writeFileSync(process.argv[1],String(server.address().port)))' "$fixture_dir/origin.port" >"$fixture_dir/origin.log" 2>&1 & origin_pid=$!
for _ in {1..50}; do test -s "$fixture_dir/origin.port" && break; sleep 0.1; done
node tests/integration/helpers/local-socks-bridge.cjs "$(cat "$fixture_dir/origin.port")" "$fixture_dir/bridge.port" >"$fixture_dir/bridge.log" 2>&1 & bridge_pid=$!
for _ in {1..50}; do test -s "$fixture_dir/bridge.port" && break; sleep 0.1; done
server_port=$(next_port)
cat >"$fixture_dir/server.json" <<EOF
{"inbounds":[{"listen":"127.0.0.1","port":$server_port,"protocol":"vless","settings":{"clients":[{"id":"$uuid"}],"decryption":"none"},"streamSettings":{"network":"tcp","security":"tls","tlsSettings":{"certificates":[{"certificateFile":"$fixture_dir/ca.pem","keyFile":"$fixture_dir/key.pem"}]}}}],"outbounds":[{"protocol":"socks","settings":{"servers":[{"address":"127.0.0.1","port":$(cat "$fixture_dir/bridge.port")}]}}]}
EOF
"$REBEL_XRAY_EXECUTABLE" run -test -c "$fixture_dir/server.json" >/dev/null
"$REBEL_XRAY_EXECUTABLE" run -c "$fixture_dir/server.json" >"$fixture_dir/server.log" 2>&1 & server_pid=$!
printf 'vless://%s@127.0.0.1:%s?security=tls&sni=localhost\n' "$uuid" "$server_port" >"$fixture_dir/profile.uri"
printf '%s\n' "$fixture_dir"
while :; do sleep 60; done
