#!/bin/sh
# Distribution builds may not use the legacy Firebase app configuration.
# The shared React notification client defaults to ndertimnet-production;
# the new native bundle must use the same project (see deployment migration).
set -eu

[ "${CONFIGURATION:-}" = "Release" ] || exit 0

fail() {
    echo "error: $1" >&2
    exit 1
}

expected_project=ndertimnet-production
expected_bundle=com.ndertimnet.app
config="${SRCROOT:?Xcode source root missing}/App/GoogleService-Info.plist"

[ -f "$config" ] || fail "Release requires the owned Firebase project's GoogleService-Info.plist."
/usr/bin/plutil -lint "$config" >/dev/null 2>&1 || fail "Invalid GoogleService-Info.plist."

read_key() {
    /usr/libexec/PlistBuddy -c "Print :$1" "$config" 2>/dev/null
}

project=$(read_key PROJECT_ID) || fail "Firebase project ID is missing."
bundle=$(read_key BUNDLE_ID) || fail "Firebase bundle ID is missing."
sender=$(read_key GCM_SENDER_ID) || fail "Firebase sender ID is missing."
app_id=$(read_key GOOGLE_APP_ID) || fail "Firebase app ID is missing."

[ "$project" = "$expected_project" ] || fail "Use the owned Firebase production project, not the legacy configuration."
[ "$bundle" = "$expected_bundle" ] || fail "Firebase bundle identifier does not match Ndertimnet."
[ "${PRODUCT_BUNDLE_IDENTIFIER:-$expected_bundle}" = "$expected_bundle" ] || fail "Unexpected iOS bundle identifier."
[ -n "$sender" ] && [ -n "$app_id" ] || fail "Firebase sender or app ID is empty."
[ "${REACT_APP_FIREBASE_PROJECT_ID:-$expected_project}" = "$expected_project" ] || fail "Native and web Firebase project settings must agree."

echo "Firebase release configuration verified for the expected project and app."
