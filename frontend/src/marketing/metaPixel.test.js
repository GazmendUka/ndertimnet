import {
  CONSENT_KEY, PIXEL_URL, isEligiblePage, isProductionMarketingWeb,
  readMarketingConsent, requestPageView, saveMarketingConsent,
} from "./metaPixel";

const publicURL = (path = "/cati") => new URL(`https://ndertimnet.com${path}`);
const options = { native: false, authenticated: false, loading: false };
const fakeStorage = () => {
  const values = new Map();
  return {
    getItem: jest.fn(key => values.get(key) ?? null),
    setItem: jest.fn((key, value) => values.set(key, value)),
    removeItem: jest.fn(key => values.delete(key)),
  };
};
function fakeBrowser(path) {
  const calls = [];
  const browser = {
    location: publicURL(path),
    navigator: {},
    localStorage: fakeStorage(),
    sessionStorage: fakeStorage(),
    Image: jest.fn(function () {
      Object.defineProperty(this, "src", {
        set(url) { calls.push({ url, referrerPolicy: this.referrerPolicy }); },
      });
    }),
  };
  return { browser, calls };
}

test("no request until an explicit, persisted, unexpired grant", () => {
  const { browser, calls } = fakeBrowser("/cati");
  const route = browser.location;
  expect(requestPageView(browser, route, options)).toBe(false);
  saveMarketingConsent(browser.localStorage, "rejected");
  expect(requestPageView(browser, route, options)).toBe(false);
  expect(calls).toEqual([]);
  saveMarketingConsent(browser.localStorage, "accepted");
  expect(requestPageView(browser, route, options)).toBe(true);
  expect(calls).toEqual([{ url: PIXEL_URL, referrerPolicy: "origin" }]);
  saveMarketingConsent(browser.localStorage, "rejected");
  expect(requestPageView(browser, route, options)).toBe(false);
  expect(calls).toHaveLength(1);
});

test("profile, project, contact, registration, payments, dynamic URLs and unknown routes never qualify", () => {
  for (const route of [
    "/customer", "/customer/jobrequests/create?draft=99", "/company/payments?payment=return",
    "/nis-projektin", "/contact", "/login", "/register/customer",
    "/verify-email?token=secret", "/reset-password/123/token", "/companies/22",
    "/reklama/123", "/perditesime/private", "/search?q=private", "/privacy.html", "/other",
  ]) {
    const { browser, calls } = fakeBrowser(route);
    saveMarketingConsent(browser.localStorage, "accepted");
    expect(requestPageView(browser, browser.location, options)).toBe(false);
    expect(calls).toHaveLength(0);
  }
});

test("a consented campaign landing page sends only the static pixel URL and origin-only referrer policy", () => {
  const { browser, calls } = fakeBrowser("/elektricist?utm_campaign=secret&fbclid=click-id");
  saveMarketingConsent(browser.localStorage, "accepted");
  expect(requestPageView(browser, browser.location, options)).toBe(true);
  expect(calls).toEqual([{ url: "https://www.facebook.com/tr?id=1360255936226101&ev=PageView&noscript=1", referrerPolicy: "origin" }]);
  expect(isEligiblePage(publicURL("/cati?token=secret"), false, false)).toBe(false);
  expect(isEligiblePage(publicURL("/cati#private"), false, false)).toBe(false);
});

test("native, staging, local, http, other hosts, auth loading and auth state are excluded", () => {
  for (const address of [
    "https://ndertimnet-staging-frontend.onrender.com/cati", "http://localhost:3000/cati",
    "https://ndertimnet.com.evil.example/cati", "http://ndertimnet.com/cati", "capacitor://localhost/cati",
  ]) expect(isProductionMarketingWeb(new URL(address), false)).toBe(false);
  expect(isProductionMarketingWeb(publicURL(), true)).toBe(false);
  const { browser, calls } = fakeBrowser("/cati");
  saveMarketingConsent(browser.localStorage, "accepted");
  for (const o of [{native:true}, {authenticated:true}, {loading:true}]) {
    expect(requestPageView(browser, browser.location, { ...options, ...o })).toBe(false);
  }
  expect(calls).toHaveLength(0);
});

test("check real browser path and query immediately and fail closed on mismatches", () => {
  const { browser, calls } = fakeBrowser("/customer");
  saveMarketingConsent(browser.localStorage, "accepted");
  expect(requestPageView(browser, publicURL("/cati"), options)).toBe(false);
  browser.location = publicURL("/cati?utm_source=meta");
  expect(requestPageView(browser, publicURL("/cati"), options)).toBe(false);
  expect(calls).toHaveLength(0);
});

test("stored tokens and user state, including in another tab, are excluded even when auth appears signed-out", () => {
  const { browser, calls } = fakeBrowser("/cati");
  saveMarketingConsent(browser.localStorage, "accepted");
  for (const storage of [browser.localStorage, browser.sessionStorage]) {
    for (const key of ["access", "refresh", "user"]) {
      storage.setItem(key, "private-value");
      expect(requestPageView(browser, browser.location, options)).toBe(false);
      storage.removeItem(key);
    }
  }
  expect(calls).toHaveLength(0);
});

test("GPC, disabled storage, expired/malformed preferences prevent tracking", () => {
  const { browser, calls } = fakeBrowser("/cati");
  saveMarketingConsent(browser.localStorage, "accepted", Date.now() - 181 * 86400000);
  expect(requestPageView(browser, browser.location, options)).toBe(false);
  browser.localStorage.setItem(CONSENT_KEY, "{not-json");
  expect(readMarketingConsent(browser.localStorage)).toBeNull();
  saveMarketingConsent(browser.localStorage, "accepted");
  browser.navigator.globalPrivacyControl = true;
  expect(requestPageView(browser, browser.location, options)).toBe(false);
  browser.navigator.globalPrivacyControl = false;
  browser.localStorage.getItem.mockImplementation(() => { throw Error("blocked"); });
  expect(requestPageView(browser, browser.location, options)).toBe(false);
  expect(calls).toHaveLength(0);
});

test("failed revocation attempts to remove the previous grant and reports failed persistence", () => {
  const { browser } = fakeBrowser("/cati");
  saveMarketingConsent(browser.localStorage, "accepted");
  browser.localStorage.setItem.mockImplementation(() => { throw Error("blocked"); });
  expect(saveMarketingConsent(browser.localStorage, "rejected")).toBe(false);
  expect(browser.localStorage.removeItem).toHaveBeenCalledWith(CONSENT_KEY);
  expect(readMarketingConsent(browser.localStorage)).toBeNull();
});

test("feature kill switch prevents all marketing web activity", () => {
  const before = process.env.REACT_APP_META_PIXEL_ENABLED;
  process.env.REACT_APP_META_PIXEL_ENABLED = "false";
  expect(isProductionMarketingWeb(publicURL(), false)).toBe(false);
  if (before === undefined) delete process.env.REACT_APP_META_PIXEL_ENABLED;
  else process.env.REACT_APP_META_PIXEL_ENABLED = before;
});

test("an old grant in readable but non-writable storage cannot send a signal", () => {
  const { browser, calls } = fakeBrowser("/cati");
  saveMarketingConsent(browser.localStorage, "accepted");
  browser.localStorage.setItem.mockImplementation(() => { throw Error("read-only"); });
  expect(readMarketingConsent(browser.localStorage)).toBe("accepted");
  expect(requestPageView(browser, browser.location, options)).toBe(false);
  expect(calls).toHaveLength(0);
});

test("even a persisted acceptance on a staging hostname cannot emit events", () => {
  const { browser, calls } = fakeBrowser("/cati");
  browser.location = new URL("https://ndertimnet-staging-frontend.onrender.com/cati");
  saveMarketingConsent(browser.localStorage, "accepted");
  expect(requestPageView(browser, browser.location, options)).toBe(false);
  expect(calls).toHaveLength(0);
});
