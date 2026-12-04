# Subscription security

Subscription network fetching is disabled. The implemented import pipeline accepts only user-supplied content and never obtains a URL from the browser, server or native clients.

Subscription URLs, if later stored by a native client, are credentials. URL validation allows HTTPS only and rejects userinfo, localhost/local domains, private IPv4, loopback, link-local, multicast, unspecified, IPv6 loopback, ULA, link-local and IPv4-mapped private/loopback forms. This is a preflight policy, not DNS-rebinding protection by itself.

Actual fetch remains blocked until a transport can resolve each hop, reject mixed/private answers, pin the approved destination while retaining TLS SNI/hostname verification, disable implicit redirects and revalidate every explicit redirect. Proxy environment variables must not silently alter that transport.
