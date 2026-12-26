# macOS privileged execution decision

## Decision

For macOS 13 and later, REBEL's only candidate for a privileged OpenVPN
operation is a narrowly-scoped `SMAppService.daemon(plistName:)` LaunchDaemon
with a fixed XPC interface. This is Apple's supported replacement for the
deprecated `SMJobBless`; it is not a shell command, a setuid binary, or a
general-purpose root executor. Apple documents that a LaunchDaemon runs as
root and responds through low-level IPC such as XPC. [Service Management](https://developer.apple.com/documentation/servicemanagement)
and [SMAppService](https://developer.apple.com/documentation/servicemanagement/smappservice)
are the authoritative references.

The daemon design, if approved, must accept only: a validated profile identity,
an explicit start/cancel request, and a bounded status reply. It must not expose
arbitrary commands, paths, arguments, or network configuration. The client
must monitor XPC interruption/invalidation and treat either as failure; XPC is
managed by `launchd` and supports privilege isolation. [XPC](https://developer.apple.com/documentation/xpc)

Credential data must remain in the Keychain until a user-authorised start. The
daemon must never log it, receive it in argv, or persist it beyond an owned,
mode-0600, short-lived OpenVPN credential file. Cleanup and process ownership
must be completed before reporting terminal state.

## Why this remains disabled

The current SwiftPM development app is not a fully code-signed app bundle with
a daemon target, XPC contract, packaging, registration/status handling, and
direct user approval evidence. Apple's packaging guidance keeps helper plists
inside a fully code-signed bundle and explicitly requires selecting a signing
team for the app and package targets. [Apple's Service Management sample](https://developer.apple.com/documentation/servicemanagement/updating-your-app-package-installer-to-use-the-new-service-management-api)

No privileged helper or OpenVPN process may be registered until the owner
approves the narrow interface and supplies signing. Real tunnelling, routes,
DNS changes and tunnel-success claims remain disabled.

## Exact owner action to unblock local development

1. In Xcode, sign in with an Apple ID and select a local Personal Team (or the
   organisation's team) for the REBEL app, daemon and installer-package targets.
   This is a signing/identity decision; it does not require a paid membership
   for this local development experiment.
2. Provide approval to create a signed macOS app bundle containing the daemon,
   its launchd plist and an allow-listed XPC protocol, then register it via the
   app so macOS can request user approval in System Settings.
3. Only after that, provide a separately authorised, certificate-authenticated
   test endpoint and explicit approval for a controlled tunnel test.

Do not use `sudo`, `AuthorizationExecuteWithPrivileges`, a setuid helper,
manual `/Library/LaunchDaemons` copying, or a security-control bypass as a
substitute.
