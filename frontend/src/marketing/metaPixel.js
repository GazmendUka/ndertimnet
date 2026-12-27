// Minimal browser-side website signal. No third-party JS, CAPI, advanced
// matching, first-party tracking cookies, custom data or app identifiers.
// The image endpoint is Meta's documented PageView fallback.
export const PIXEL_ID = "1360255936226101";
export const PIXEL_URL = `https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`;
export const CONSENT_KEY = "ndertimnet:marketing-consent:v1";
const CONSENT_VERSION = 1;
const VALID_FOR_MS = 180 * 24 * 60 * 60 * 1000;
const PUBLIC_ROUTES = new Set([
  "/", "/about", "/pricing",
  "/ndertime", "/renovime", "/renovim-banjo", "/renovim-kuzhine",
  "/elektricist", "/lyerje", "/pllakashtrues", "/fasada", "/cati", "/dysheme",
  "/ndertim/prishtine", "/ndertim/tirane", "/ndertim/prizren",
  "/ndertim/mitrovice", "/ndertim/durres", "/ndertim/vlore",
]);
const MARKETING_PARAMETERS = new Set([
  "fbclid", "utm_source", "utm_medium", "utm_campaign", "utm_content",
  "utm_term", "utm_id",
]);

export function isProductionMarketingWeb(location, native) {
  return !native
    && process.env.REACT_APP_META_PIXEL_ENABLED !== "false"
    && ["https://ndertimnet.com", "https://www.ndertimnet.com"].includes(location?.origin)
    && (!process.env.REACT_APP_API_BASE_URL
      || /^https:\/\/ndertimnet-r5dt\.onrender\.com\/api\/?$/.test(process.env.REACT_APP_API_BASE_URL));
}

// Exact static public routes only, never authenticated or loading sessions.
// Campaign query parameters may be present locally; neither names nor values
// nor the route itself are sent, because the request referrer is origin-only.
export function isEligiblePage(location, authenticated, loading) {
  if (!location || authenticated || loading || !PUBLIC_ROUTES.has(location.pathname)) return false;
  if (location.hash && location.hash !== "#sherbimet") return false;
  return [...new URLSearchParams(location.search || "").keys()]
    .every(key => MARKETING_PARAMETERS.has(key));
}

// Do not rely solely on React auth state: login/refresh can set a token
// before a render, even in a different tab. Storage errors fail closed.
export function hasStoredSession(browser) {
  try {
    return [browser.localStorage, browser.sessionStorage].some(storage =>
      Boolean(storage.getItem("access") || storage.getItem("refresh") || storage.getItem("user"))
    );
  } catch {
    return true;
  }
}

export function readMarketingConsent(storage, now = Date.now()) {
  try {
    const entry = JSON.parse(storage.getItem(CONSENT_KEY));
    if (entry?.version !== CONSENT_VERSION || !["accepted", "rejected"].includes(entry.choice)
      || !Number.isFinite(entry.expiresAt) || entry.expiresAt <= now
      || entry.expiresAt > now + VALID_FOR_MS) return null;
    return entry.choice;
  } catch {
    return null;
  }
}

export function saveMarketingConsent(storage, choice, now = Date.now()) {
  if (!["accepted", "rejected"].includes(choice)) return false;
  try {
    storage.setItem(CONSENT_KEY, JSON.stringify({
      version: CONSENT_VERSION, choice, expiresAt: now + VALID_FOR_MS,
    }));
    return readMarketingConsent(storage, now) === choice;
  } catch {
    // When revoking, also attempt to remove the old grant if the write failed.
    if (choice === "rejected") {
      try { storage.removeItem(CONSENT_KEY); }
      catch { /* caller blocks events in this tab and displays the error */ }
    }
    return false;
  }
}

export function globalPrivacyOptOut(browser) {
  return browser.navigator?.globalPrivacyControl === true;
}

// Check all gates immediately before making a request, rather than relying
// on a previously accepted render. No document/referrer path, query,
// hash, custom event payload or application credentials are added.
export function requestPageView(browser, route, { native, authenticated, loading }) {
  if (!browser || !isProductionMarketingWeb(browser.location, native)
    || globalPrivacyOptOut(browser) || hasStoredSession(browser)
    || !isEligiblePage(route, authenticated, loading)
    || !isEligiblePage(browser.location, authenticated, loading)
    || route.pathname !== browser.location.pathname
    || route.search !== browser.location.search || route.hash !== browser.location.hash) return false;
  try {
    const storage = browser.localStorage;
    if (readMarketingConsent(storage) !== "accepted") return false;
    // A remembered grant must remain revocable. Probe a temporary
    // constant (not the consent key: another tab may revoke concurrently).
    // A read-only/blocked store must fail closed; never refresh a grant.
    const probeKey = CONSENT_KEY + ":storage-check";
    storage.setItem(probeKey, "1");
    storage.removeItem(probeKey);
    if (readMarketingConsent(storage) !== "accepted") return false;
    const pixel = new browser.Image(1, 1);
    // Browser sends only the website origin, never the full URL. Set
    // policy before src, since assigning src triggers the request.
    pixel.referrerPolicy = "origin";
    pixel.src = PIXEL_URL;
    return true;
  } catch {
    return false;
  }
}
