# Mobile App Links remediation — 2027-01-01

## Scope and evidence

This is a release-readiness change, not a deployment. The verified Google Play Console
**App signing** page for `com.ndertimnet.app` supplied its Digital Asset Links JSON,
using the **Play App Signing certificate**, not the upload certificate or an APK/AAB
file checksum. The public association is in `frontend/public/.well-known/assetlinks.json`.
No signing keys are changed. The existing Apple AASA file, app ID
`9RHA65H8T8.com.ndertimnet.app`, and iOS entitlements remain unchanged.

Read-only checks on 2027-01-01, without following redirects:

| Host | Android assetlinks | iOS AASA |
| --- | --- | --- |
| ndertimnet.com | 200 text/html, SPA fallback (invalid) | 200 application/json, exact existing AASA |
| www.ndertimnet.com | 301 to apex (invalid) | 301 to apex (invalid) |

The public website is served from **Render**, not Vercel: apex responses include an
`rndr-id` header; Google Public DNS returned apex A `216.24.57.1`, www CNAME
`ndertimnet-frontend.onrender.com`, and authoritative nameservers
`ns01.one.com` and `ns02.one.com`. Render uses a Cloudflare CDN; the presence of
Cloudflare headers does not establish a user-owned Cloudflare DNS zone.
No Vercel configuration, DNS, domain or edge rules are changed in this PR.

Render static hosting serves a real static resource before SPA fallback rewrites.
The static JSON file should therefore replace the invalid HTML response at the apex
when an approved production deployment is made. Do not edit the existing SPA
fallback, prerender routes, canonical links, sitemap, robots, SEO, or pricing.
The Android and Apple files must both be HTTP 200 with application/json and **no
redirects** on any domain retained in native associated-domain configuration.

## Build and verification

From `frontend/`, run:

```sh
npm ci
npm run build
node scripts/verify-app-associations.cjs
# Only after an approved production deployment:
node scripts/verify-app-associations.cjs --live
```

The first verification checks exact source/build contents for both association files.
The live verification independently checks both hostnames, rejects redirect/HTML
responses, and validates the precise Android and Apple association data.

## Remaining www redirect decision (do not change DNS without approval)

Render documents that adding the apex automatically creates a www-to-apex redirect.
That hostname-level redirect is separate from the SPA's path rewrite. Confirm the
existing domain settings and ask Render support whether the auto-generated redirect
can be replaced with direct static alias serving while retaining ordinary 301s.
Do not delete/re-add existing production domains to experiment.

If Render can support an exact path exception, exempt **only**
`/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`;
all ordinary www paths should retain their current 301, path and query preserved.
Validate this on a disposable/pre-production hostname before any cutover.

If direct association on www is unavailable, the low-risk alternative is a coordinated
new native release that declares **only the canonical apex** in Android's HTTPS
autoVerify host list and both iOS associated-domain entitlements, retains the custom
scheme, and ensures generated app-facing links use the apex. Existing www browser
redirects and SEO stay intact, but direct app opening from www is not guaranteed,
and previously installed apps may still have the older two-host manifest.
Do not claim both hostnames open the native app under this alternative. Android 11
and earlier require matching association files for all declared hosts.

A separate host-level proxy for www with valid HTTPS and exact-path association
exceptions is possible, but would require separately approved DNS/TLS/hosting work.
The current one.com DNS zone is not a Cloudflare-managed zone; a Cloudflare Worker
cannot simply be attached to these current DNS records. No new service, billable
plan, or nameserver change is required or approved by this patch.

After the final host decision, test actual Play-signed Android link association on a
disposable phone with `adb shell pm verify-app-links --re-verify com.ndertimnet.app`
and `adb shell pm get-app-links com.ndertimnet.app`, plus actual cold and warm starts.
Test iOS universal links using a TestFlight installation. Do not claim physical-device
verification from the static JSON checks alone.

## Safe Android Firebase configuration procedure

The existing local legacy configuration identified project `ndertimnet-app`;
do not copy it into a new production build. Use the already registered Android app
in Firebase Console → `ndertimnet-production` → Project settings → General → Your apps,
then select package `com.ndertimnet.app` and download **google-services.json**.
There is no need to register another app, create API or service-account keys, or change
APNs, Render credentials, analytics, permissions, or live push settings. Keep the
legacy configuration where it is for old build recovery.

Save the newly downloaded existing client configuration with restricted local access
in the isolated release checkout at `frontend/android/app/google-services.json`
(the path is Git-ignored). Verify that `project_info.project_id` is exactly
`ndertimnet-production` and the matching client's package is exactly
`com.ndertimnet.app`. Compare project number and app ID privately with the Firebase
Console values; do not print the entire file or its API keys into logs/chat.

Build with `REACT_APP_FIREBASE_PROJECT_ID=ndertimnet-production`. Confirm that
`./gradlew :app:processReleaseGoogleServices` succeeds and that the generated
`project_id`, `google_app_id` and `gcm_defaultSenderId` correspond to the existing
owned project and selected app before signing. Leave existing server legacy/current
senders and consent settings unchanged. Test actual push delivery separately using
authorized test accounts before moving beyond internal distribution.

Sources:
- https://developer.android.com/training/app-links/configure-assetlinks
- https://developer.android.com/training/app-links/verify-applinks
- https://render.com/docs/custom-domains
- https://render.com/docs/redirects-rewrites
- https://firebase.google.com/docs/android/setup
- https://firebase.google.com/docs/android/google-services-plugin-and-file
