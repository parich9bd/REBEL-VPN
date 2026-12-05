# macOS security

The native prototype uses Keychain generic-password items scoped to `com.rebelvpn.profile`, with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`. Secrets are not stored in UserDefaults, profile metadata, logs or plain files. A Keychain error aborts import; there is no fallback storage.

The UI has a development-only Connect action after explicit Node, CLI and Xray absolute paths are configured. It launches only the reviewed CLI with argument arrays and provides the raw profile only on stdin. It does not set macOS proxy settings, routes, DNS, firewall rules or NetworkExtension preferences. A listener-ready local proxy is not represented as a system VPN or successful remote connection.

Shared profile repository tests cover duplicate rejection, secret rollback after metadata failure, explicit credential removal and URI redaction. They use fake stores only and do not touch the user’s Keychain.

The macOS source does not fetch subscriptions. It can only surface explicit import validation until a secure destination-pinned transport is available.
