# First genuine connection

This checklist begins only after an authorised Linux host exists. It intentionally does not change the Mac's routes or VPN configuration by itself.

1. On the Linux host, inspect existing services and firewall rules. Run the reviewed WireGuard provisioning script only if it will not overwrite an existing WireGuard deployment.
2. Create a dedicated non-interactive management identity and keypair. Keep the private identity file on the management machine, mode `0600`; add the public half to the server identity.
3. Verify the server SSH host key through a trusted out-of-band channel. Add the exact key to a dedicated `known_hosts` file; record its `SHA256:` fingerprint.
4. Install the restricted agent and restore unit following [INFRASTRUCTURE.md](INFRASTRUCTURE.md). Configure the management process with SSH mode variables outside the repository.
5. Register the server metadata and perform a capability/health check. This verifies management access only.
6. Generate a device keypair locally using the official WireGuard app or trusted local `wg` tooling. Submit only its public key.
7. Assemble the client profile locally, never in the browser:

```sh
chmod 600 device-private.key
npm run assemble:client-config -- \
  --private-key-file device-private.key \
  --metadata server-metadata.json \
  --output rebel-client.conf
```

`server-metadata.json` must contain a real `address`, `serverPublicKey`, `endpoint`, and optional `dns`; do not invent values. The output is created once with mode `0600`.

8. Before importing or activating the profile on macOS, obtain explicit owner approval because it changes system routing. Then collect evidence in this order: direct public IP; endpoint reachability; recent WireGuard handshake; tunnel IP ping; transfer counters; DNS result; tunneled public IP; disconnect restoration; peer revocation.

IPv6 is not configured by the initial IPv4-only profile. Do not call the connection full-device private or leak-protected until IPv6/DNS tests have passed.
