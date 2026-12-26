#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
package_path="$repo_root/apps/macos"
bundle_path="$package_path/.build/REBEL.app"

swift build --package-path "$package_path" --product REBEL
bin_path="$(swift build --package-path "$package_path" --show-bin-path)/REBEL"
rm -rf "$bundle_path"
mkdir -p "$bundle_path/Contents/MacOS" "$bundle_path/Contents/Resources"
cp "$bin_path" "$bundle_path/Contents/MacOS/REBEL"
cp "$repo_root/branding/REBEL.icns" "$bundle_path/Contents/Resources/REBEL.icns"
cat > "$bundle_path/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleDevelopmentRegion</key><string>en</string>
  <key>CFBundleExecutable</key><string>REBEL</string>
  <key>CFBundleIdentifier</key><string>com.rebelvpn.dev</string>
  <key>CFBundleName</key><string>REBEL VPN</string>
  <key>CFBundleIconFile</key><string>REBEL</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>0.2.0</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSAppleEventsUsageDescription</key><string>REBEL controls your selected Tunnelblick profile and reads its reported status.</string>
</dict></plist>
PLIST
codesign --force --sign - "$bundle_path"
printf '%s\n' "$bundle_path"
