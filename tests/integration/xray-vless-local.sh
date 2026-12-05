#!/usr/bin/env bash
set -euo pipefail

: "${REBEL_XRAY_EXECUTABLE:?Set REBEL_XRAY_EXECUTABLE to the approved Xray binary}"
test -x "$REBEL_XRAY_EXECUTABLE"
for required in node openssl curl; do command -v "$required" >/dev/null; done

work_dir=$(mktemp -d "${TMPDIR:-/tmp}/rebel-xray-vless.XXXXXX")
server_pid=''
client_pid=''
origin_pid=''
bridge_pid=''
cli_pid=''
cleanup() {
  for pid in "$cli_pid" "$client_pid" "$server_pid" "$bridge_pid" "$origin_pid"; do test -n "$pid" && kill "$pid" 2>/dev/null || true; done
  for pid in "$cli_pid" "$client_pid" "$server_pid" "$bridge_pid" "$origin_pid"; do test -n "$pid" && wait "$pid" 2>/dev/null || true; done
  rm -rf "$work_dir"
}
trap cleanup EXIT

fail_with_logs() {
  local message=$1
  echo "$message" >&2
  for log in curl.log server.log client.log bad-client.log bridge.log origin.log; do
    if test -f "$work_dir/$log"; then
      echo "--- $log (tail)" >&2
      tail -n 40 "$work_dir/$log" >&2 || true
    fi
  done
  exit 1
}

uuid=$($REBEL_XRAY_EXECUTABLE uuid)
bad_uuid=$($REBEL_XRAY_EXECUTABLE uuid)
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$work_dir/key.pem" -out "$work_dir/cert.pem" -subj /CN=localhost -addext 'subjectAltName=DNS:localhost' -days 1 >/dev/null 2>&1
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$work_dir/untrusted-key.pem" -out "$work_dir/untrusted-cert.pem" -subj /CN=localhost -addext 'subjectAltName=DNS:localhost' -days 1 >/dev/null 2>&1
node -e 'const net=require("net"); const fs=require("fs"); const server=net.createServer(socket=>socket.once("data",()=>socket.end("HTTP/1.1 200 OK\r\nContent-Length: 14\r\nConnection: close\r\n\r\nREBEL_VLESS_OK"))); server.listen(0,"127.0.0.1",()=>fs.writeFileSync(process.argv[1],String(server.address().port)));' "$work_dir/origin.port" >"$work_dir/origin.log" 2>&1 & origin_pid=$!
for _ in {1..50}; do test -s "$work_dir/origin.port" && break; sleep 0.1; done
origin_port=$(cat "$work_dir/origin.port")
node tests/integration/helpers/local-socks-bridge.cjs "$origin_port" "$work_dir/bridge.port" >"$work_dir/bridge.log" 2>&1 & bridge_pid=$!
for _ in {1..50}; do test -s "$work_dir/bridge.port" && break; sleep 0.1; done
bridge_port=$(cat "$work_dir/bridge.port")
server_port=$(node -e 'const n=require("net"); const s=n.createServer(); s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
socks_port=$(node -e 'const n=require("net"); const s=n.createServer(); s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')

cat >"$work_dir/server.json" <<EOF
{"log":{"loglevel":"debug"},"inbounds":[{"listen":"127.0.0.1","port":$server_port,"protocol":"vless","tag":"vless-in","settings":{"clients":[{"id":"$uuid"}],"decryption":"none"},"streamSettings":{"network":"tcp","security":"tls","tlsSettings":{"certificates":[{"certificateFile":"$work_dir/cert.pem","keyFile":"$work_dir/key.pem"}]}}}],"outbounds":[{"protocol":"socks","tag":"local-origin-bridge","settings":{"servers":[{"address":"127.0.0.1","port":$bridge_port}]}}],"routing":{"rules":[{"type":"field","inboundTag":["vless-in"],"outboundTag":"local-origin-bridge"}]}}
EOF
cat >"$work_dir/client.json" <<EOF
{"log":{"loglevel":"debug"},"inbounds":[{"listen":"127.0.0.1","port":$socks_port,"protocol":"socks","settings":{"auth":"noauth","udp":false}}],"outbounds":[{"tag":"proxy","protocol":"vless","settings":{"vnext":[{"address":"127.0.0.1","port":$server_port,"users":[{"id":"$uuid","encryption":"none"}]}]},"streamSettings":{"network":"tcp","security":"tls","tlsSettings":{"serverName":"localhost","allowInsecure":false,"certificates":[{"usage":"verify","certificateFile":"$work_dir/cert.pem"}]}}}]}
EOF
cat >"$work_dir/bad-client.json" <<EOF
{"inbounds":[{"listen":"127.0.0.1","port":$socks_port,"protocol":"socks","settings":{"auth":"noauth","udp":false}}],"outbounds":[{"tag":"proxy","protocol":"vless","settings":{"vnext":[{"address":"127.0.0.1","port":$server_port,"users":[{"id":"$bad_uuid","encryption":"none"}]}]},"streamSettings":{"network":"tcp","security":"tls","tlsSettings":{"serverName":"localhost","allowInsecure":false,"certificates":[{"usage":"verify","certificateFile":"$work_dir/cert.pem"}]}}}]}
EOF
cat >"$work_dir/untrusted-client.json" <<EOF
{"inbounds":[{"listen":"127.0.0.1","port":$socks_port,"protocol":"socks","settings":{"auth":"noauth","udp":false}}],"outbounds":[{"tag":"proxy","protocol":"vless","settings":{"vnext":[{"address":"127.0.0.1","port":$server_port,"users":[{"id":"$uuid","encryption":"none"}]}]},"streamSettings":{"network":"tcp","security":"tls","tlsSettings":{"serverName":"localhost","allowInsecure":false,"certificates":[{"usage":"verify","certificateFile":"$work_dir/untrusted-cert.pem"}]}}}]}
EOF
"$REBEL_XRAY_EXECUTABLE" run -test -c "$work_dir/server.json"
"$REBEL_XRAY_EXECUTABLE" run -test -c "$work_dir/client.json"
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/server.json" >"$work_dir/server.log" 2>&1 & server_pid=$!
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/client.json" >"$work_dir/client.log" 2>&1 & client_pid=$!
for _ in {1..3}; do curl --noproxy '' --silent --fail --show-error --max-time 3 --socks5-hostname "127.0.0.1:$socks_port" 'http://example.test/' >"$work_dir/response" 2>"$work_dir/curl.log" && break; sleep 0.1; done
test "$(cat "$work_dir/response")" = REBEL_VLESS_OK || fail_with_logs 'local VLESS/TLS SOCKS request did not reach the origin'
kill "$client_pid"; wait "$client_pid" || true; client_pid=''
cli_socks_port=$(node -e 'const n=require("net"); const s=n.createServer(); s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
printf 'vless://%s@127.0.0.1:%s?security=tls&sni=localhost' "$uuid" "$server_port" | node scripts/rebel-proxy.js run --xray "$REBEL_XRAY_EXECUTABLE" --socks-port "$cli_socks_port" --ca-file "$work_dir/cert.pem" --verify-url http://example.test/ >"$work_dir/cli.log" 2>&1 & cli_pid=$!
for _ in {1..50}; do grep -q '"status":"RUNNING"' "$work_dir/cli.log" 2>/dev/null && grep -q '"verification"' "$work_dir/cli.log" && break; sleep 0.1; done
grep -q '"status":"RUNNING"' "$work_dir/cli.log" && grep -q '"status":200' "$work_dir/cli.log" || fail_with_logs 'operational proxy CLI did not start and verify traffic'
kill -TERM "$cli_pid"; wait "$cli_pid" || true; cli_pid=''
grep -q '"status":"STOPPED"' "$work_dir/cli.log" || fail_with_logs 'operational proxy CLI did not shut down cleanly'
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/client.json" >"$work_dir/client.log" 2>&1 & client_pid=$!
kill "$server_pid"; wait "$server_pid" || true; server_pid=''
if curl --noproxy '' --silent --fail --max-time 2 --socks5-hostname "127.0.0.1:$socks_port" 'http://example.test/' >/dev/null 2>&1; then echo 'negative control failed: traffic survived stopped Xray server' >&2; exit 1; fi
kill "$client_pid"; wait "$client_pid" || true; client_pid=''
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/server.json" >"$work_dir/server.log" 2>&1 & server_pid=$!
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/untrusted-client.json" >"$work_dir/untrusted-client.log" 2>&1 & client_pid=$!
sleep 0.5
if curl --noproxy '' --silent --fail --max-time 2 --socks5-hostname "127.0.0.1:$socks_port" 'http://example.test/' >/dev/null 2>&1; then echo 'negative control failed: invalid TLS trust accepted' >&2; exit 1; fi
kill "$client_pid"; wait "$client_pid" || true; client_pid=''
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/bad-client.json" >"$work_dir/bad-client.log" 2>&1 & client_pid=$!
sleep 0.5
if curl --noproxy '' --silent --fail --max-time 2 --socks5-hostname "127.0.0.1:$socks_port" 'http://example.test/' >/dev/null 2>&1; then echo 'negative control failed: invalid VLESS credential accepted' >&2; exit 1; fi
kill "$client_pid"; wait "$client_pid" || true; client_pid=''
"$REBEL_XRAY_EXECUTABLE" run -c "$work_dir/client.json" >"$work_dir/client.log" 2>&1 & client_pid=$!
sleep 0.5
kill "$origin_pid"; wait "$origin_pid" || true; origin_pid=''
if curl --noproxy '' --silent --fail --max-time 2 --socks5-hostname "127.0.0.1:$socks_port" 'http://example.test/' >/dev/null 2>&1; then echo 'negative control failed: unavailable HTTP origin accepted' >&2; exit 1; fi
echo 'VERIFIED local VLESS/TLS SOCKS traffic; stopped Xray server, invalid TLS trust, invalid credential and unavailable origin controls failed as expected.'
