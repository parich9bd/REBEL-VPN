# Subscriptions

Subscriptions are not fetched by the management backend. A future native importer needs explicit user authorisation for each URL and must use HTTPS, short timeouts, a redirect limit, a one-megabyte response cap, content-type policy, DNS resolution with private/link-local/loopback rejection after every redirect, and no credential logging.

The present core validates HTTPS URLs, rejects URL credentials and private/loopback IPv4 and IPv6 forms, caps content, safely decodes Base64 lists, previews redacted profiles, calculates internal duplicate identities and tracks explicit refresh states. That is input validation only, not an SSRF-complete fetcher; DNS rebinding protection belongs at the actual network fetch boundary.

No subscription fetcher exists in Phase 08. This is intentional: a correct fetcher must pin and revalidate the resolved destination for each redirect rather than trusting only the URL text.
