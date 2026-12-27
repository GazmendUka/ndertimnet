# Ndertimnet website Meta measurement (review-only)

Dataset: **Ndertimnet – Website** (`1360255936226101`), owned by Ndertimnet.com.
Do not use the separately owned Gazmend Uka Pixel or enable CAPI/advanced matching.

## Scope and implementation

The Albanian website lets visitors opt in or reject optional advertising measurement
with equivalent buttons. The choice is stored locally for up to 180 days; the
persistent "Cilësimet e cookies" control (or the privacy page's settings link)
allows withdrawal. Revocation prevents new app-initiated signals; it cannot recall
an already transmitted signal. Storage errors (including a remembered grant in read-only storage), expired preferences and browser
Global Privacy Control fail closed. No functionality is conditioned on acceptance.

Only the signed-out visitor's public landing, about, pricing, service and known city
pages may trigger a minimal `PageView`. The app uses the image request published in
Meta's base-code fallback, dynamically and only after consent. It deliberately does
**not** load the Meta SDK in a document that may later become an authenticated or
project-form screen; the SDK can collect more fields and page/button details than
we need. No noscript tag, CAPI, click IDs, user matching, project/form/payment data,
private/authenticated or dynamic pages, page paths or full referrer are sent.
The image request's referrer policy is `origin` (not the visited page URL); standard
network headers/IP and any Meta cookies allowed by that browser may still be
processed by Meta; this is not a claim of anonymous data or anonymous visitors. Marketing-query values are not copied into the request.
The deployment host must be the exact HTTPS production domain, and the native app
and staging are excluded. To switch off all website pixel UI and requests, rebuild
with `REACT_APP_META_PIXEL_ENABLED=false`. Not a guarantee of legal compliance.

This is intentionally **PageView-only**, not a project publication, registration,
lead, purchase or attribution claim. It cannot safely count actual project
publication without an independently designed and reviewed minimal conversion
event from the authenticated workflow. A public form open is not counted as a
lead. Image fallback may have limited attribution/lower capture due to browser
restrictions, cache, blockers and no advanced matching. Validate Meta reception
before claiming it is active or using it to optimise ad campaigns.

## Release and controlled verification (requires separate production approval)

1. Review the privacy policy update, cookie notice, data processing/transfer terms
   and retention with the operator; consent to measurement must be voluntary.
2. In Events Manager verify the new website dataset and ID; confirm Automatic
   Advanced Matching, automatic events, automatic detailed page/product data
   enrichment and Conversions API are **off**. Do not copy previous personal pixel.
   Admin verification and ad-account assignment are separate steps; no new
   permissions, accounts or cross-business sharing are part of this PR.
3. Deploy the reviewed frontend only after approval. No backend migrations or
   secrets are introduced. Test on a clean browser with synthetic visits: deny,
   accept once, revoke, navigate public -> private/form, check no new request.
   Use Network view to check the exact endpoint and origin-only Referer. Do not
   use a real user's project or payment or native app.
4. With an explicitly permitted post-deployment test, verify a PageView arrives
   in Meta Events Manager/Test Events and that no extra fields/events appear.
   Distinguish this from ad campaign attribution and the ad account connection.

## Primary sources

- [Meta Pixel setup](https://developers.facebook.com/docs/meta-pixel/get-started/):
  official PageView image fallback and default URL/device collection.
- [Meta Pixel](https://developers.facebook.com/docs/meta-pixel/): data collected
  by the full SDK, including technical and field/button-related information.
- [Meta's enhanced automatic page details](https://et-ee.facebook.com/business/news/pixel-conversionsapi-updates):
  automated enrichment is optional; advertisers remain responsible for data.
- [Meta ads compliance](https://business-auth.facebook.com/business/data-privacy/compliance):
  prohibited sensitive data and responsibility for integration.
