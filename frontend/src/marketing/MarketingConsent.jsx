import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { isNativeApp } from "../platform/mobile";
import {
  CONSENT_KEY, globalPrivacyOptOut, isEligiblePage, isProductionMarketingWeb,
  readMarketingConsent, requestPageView, saveMarketingConsent,
} from "./metaPixel";
import "./MarketingConsent.css";

function readPreference() {
  try { return readMarketingConsent(window.localStorage); }
  catch { return null; }
}

export default function MarketingConsent() {
  const route = useLocation();
  const { user, access, refresh, loading } = useAuth();
  const native = isNativeApp();
  const web = typeof window !== "undefined" && isProductionMarketingWeb(window.location, native);
  const optedOut = web && globalPrivacyOptOut(window);
  const authenticated = Boolean(user || access || refresh);
  const eligible = web && isEligiblePage(route, authenticated, loading);
  const [choice, setChoice] = useState(() => web ? readPreference() : null);
  const [open, setOpen] = useState(() => web && route.hash === "#cookie-settings");
  const [error, setError] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const sentFor = useRef(null);
  const deniedInTab = useRef(false);

  useEffect(() => {
    if (!web) return;
    const sync = () => {
      if (!deniedInTab.current) setChoice(readPreference());
    };
    const storage = event => {
      if (event.key === CONSENT_KEY || event.key === null) sync();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [web]);

  useEffect(() => {
    if (web && route.hash === "#cookie-settings") setOpen(true);
  }, [web, route.hash]);

  useEffect(() => {
    if (!eligible) { sentFor.current = null; return; }
    if (optedOut || choice !== "accepted" || deniedInTab.current) return;
    // React StrictMode runs effects twice on mount. Deduplicate consecutive
    // renders of the same public path, including permitted hash navigation.
    const navigation = `${route.pathname}:${route.search}`;
    if (sentFor.current === navigation) return;
    if (requestPageView(window, route, { native, authenticated, loading })) {
      sentFor.current = navigation;
    }
  }, [eligible, optedOut, choice, route, native, authenticated, loading]);

  if (!web) return null;

  const select = next => {
    // A revocation blocks this tab immediately, even if persistence fails.
    deniedInTab.current = next === "rejected";
    try {
      if (saveMarketingConsent(window.localStorage, next)) {
        deniedInTab.current = false;
        setChoice(next);
        setError("");
        setDismissed(false);
        setOpen(false);
        return;
      }
    } catch { /* storage access may itself fail */ }
    setChoice("rejected");
    deniedInTab.current = true;
    setError("Zgjedhja nuk u ruajt. Matja mbetet e çaktivizuar në këtë skedë. Kontrolloni cilësimet e shfletuesit ose fshini të dhënat e faqes.");
    setOpen(true);
  };

  const prompt = open || (eligible && !optedOut && !choice && !dismissed);
  return (
    <div className={`marketing-consent${authenticated ? " marketing-consent--account" : ""}`}>
      {prompt ? (
        <section className="marketing-consent__panel" aria-labelledby="marketing-consent-title">
          <h2 id="marketing-consent-title">Cookies dhe matja e reklamave</h2>
          <p>Ruajtja e domosdoshme përdoret për funksionimin e faqes. Me pëlqimin tuaj, Meta (Facebook/Instagram) mund të marrë një sinjal vizite në faqet publike, të dhëna teknike si adresa IP dhe cookies të veta, për të matur reklamat tona. Kjo është plotësisht opsionale.</p>
          <p>Pa pëlqim nuk aktivizohet matja. Nuk dërgojmë të dhënat e formularëve, të llogarisë ose të pagesave. Mund ta ndryshoni zgjedhjen në çdo kohë. <a href="/privacy.html">Politika e privatësisë</a>.</p>
          {optedOut && <p role="status">Sinjali i privatësisë së shfletuesit tuaj është aktiv. Matja mbetet e çaktivizuar.</p>}
          {choice && !optedOut && <p role="status">Zgjedhja aktuale: {choice === "accepted" ? "matja e lejuar" : "vetëm ruajtja e domosdoshme"}.</p>}
          {error && <p role="alert">{error}</p>}
          <div className="marketing-consent__actions">
            <button type="button" onClick={() => select("rejected")}>Vetëm të domosdoshmet</button>
            <button type="button" disabled={optedOut} onClick={() => select("accepted")}>Lejo matjen e reklamave</button>
          </div>
          <button type="button" className="marketing-consent__close" onClick={() => { setOpen(false); setDismissed(true); }}>Mbyll</button>
        </section>
      ) : (
        <button type="button" className="marketing-consent__settings" onClick={() => setOpen(true)}>Cilësimet e cookies</button>
      )}
    </div>
  );
}
