#!/bin/sh
# Uses synthetic plist fixtures; no real Firebase config or network required.
set -eu
script="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/verify-release-firebase.sh"
fixture=$(mktemp -d)
trap 'rm -rf "$fixture"' EXIT HUP INT TERM
mkdir "$fixture/App"
config="$fixture/App/GoogleService-Info.plist"

test_release() {
    CONFIGURATION=Release SRCROOT="$fixture" PRODUCT_BUNDLE_IDENTIFIER=com.ndertimnet.app REACT_APP_FIREBASE_PROJECT_ID=ndertimnet-production /bin/sh "$script"
}

expect_failure() {
    if test_release >"$fixture/result.log" 2>&1; then
        echo "Expected failure: $1" >&2
        exit 1
    fi
    grep -F "$2" "$fixture/result.log" >/dev/null
}

expect_failure missing "Release requires"
printf 'not a plist' > "$config"
expect_failure invalid "Invalid GoogleService"
cat > "$config" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>PROJECT_ID</key><string>ndertimnet-app</string>
  <key>BUNDLE_ID</key><string>com.ndertimnet.app</string>
  <key>GCM_SENDER_ID</key><string>fixture-sender</string>
  <key>GOOGLE_APP_ID</key><string>fixture-app</string>
</dict></plist>
PLIST
expect_failure legacy "owned Firebase production project"
CONFIGURATION=Debug SRCROOT="$fixture" /bin/sh "$script"
/usr/libexec/PlistBuddy -c 'Set :PROJECT_ID ndertimnet-production' "$config"
test_release
/usr/libexec/PlistBuddy -c 'Set :BUNDLE_ID incorrect.bundle' "$config"
expect_failure bundle "bundle identifier"
echo "Firebase release preflight tests passed."
