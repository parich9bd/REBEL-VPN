# Subscription security

Subscription network fetching is disabled. The implemented import pipeline accepts only user-supplied content and never obtains a URL from the browser, server or native clients.

Subscription URLs, if later stored by a native client, are credentials. URL validation allows HTTPS only and rejects userinfo, localhost/local domains, private IPv4, loopback, link-local, multicast, unspecified, IPv6 loopback, ULA, link-local and IPv4-mapped private/loopback forms. This is a preflight policy, not DNS-rebinding protection by itself.

`fetchPinnedSubscription` now resolves all answers before connection, rejects mixed/private sets, pins the selected public IP through Node's `lookup` callback, preserves the original hostname for SNI/certificate verification, disables an HTTP agent and accepts identity encoding only. It checks the connected socket address and rejects implicit redirects rather than forwarding URL credentials.

Controlled TLS integration, explicit authorised redirect handling and persistent native credential storage remain required before manual refresh is enabled in an application workflow.
