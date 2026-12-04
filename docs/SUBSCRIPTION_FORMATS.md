# Subscription formats

Implemented preview input formats are newline-delimited supported profile strings and strict standard or URL-safe Base64 that decodes to such a list. Limits are one MiB decoded input, 200 entries and 32 KiB per entry.

Currently supported profile parser formats are WireGuard configuration text and VLESS with TLS or REALITY using the existing strict parameters. Trojan, Shadowsocks, JSON subscription objects and QR scanning are not implemented. Parsing/import support does not imply engine availability, native validation, proxy traffic or VPN capability.

Duplicates use a SHA-256 identity over canonical protocol/security metadata plus the relevant authentication identity. The digest is internal-only and is never returned in preview or diagnostics. Different transport, security or relevant credential settings are not merged.
