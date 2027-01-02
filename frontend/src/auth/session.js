// A response from an old login must never restore or replace a session.
const data = new Map();
// A biometric session lives only in JS memory while the app is unlocked.
// The protected refresh token alone is persisted by the Android Keystore-protected vault.
const memoryStorage = {
  getItem: key => data.has(key) ? data.get(key) : null,
  setItem: (key, value) => data.set(key, String(value)),
  removeItem: key => data.delete(key),
};
const BIOMETRIC = "ndertimnet:biometric-session";
const ID = "ndertimnet:session-id";
export const SESSION_EVENT = "ndertimnet:session-changed";
const announce = () => window.dispatchEvent(new Event(SESSION_EVENT));

export function getSession() {
  const storage = memoryStorage.getItem("refresh") ? memoryStorage :
    (localStorage.getItem("refresh") || localStorage.getItem("access") ? localStorage : sessionStorage);
  const access = storage.getItem("access");
  const refresh = storage.getItem("refresh");
  if (!access && !refresh) return null;
  let id = storage.getItem(ID);
  if (!id) { id = crypto.randomUUID(); storage.setItem(ID, id); }
  return { storage, id, access, refresh, biometricID: storage.getItem(BIOMETRIC) };
}

export function isCurrentSession(session) {
  const current = getSession();
  return !!session && current?.id === session.id && current.storage === session.storage;
}

export function clearSession(expected) {
  if (expected && !isCurrentSession(expected)) return false;
  for (const storage of [localStorage, sessionStorage, memoryStorage]) {
    for (const key of ["access", "refresh", "user", ID, BIOMETRIC]) storage.removeItem(key);
  }
  announce();
  return true;
}

export function startSession(tokens, rememberMe, biometricID = null) {
  clearSession();
  const storage = biometricID ? memoryStorage : rememberMe ? localStorage : sessionStorage;
  if (biometricID) storage.setItem(BIOMETRIC, biometricID);
  storage.setItem(ID, crypto.randomUUID());
  storage.setItem("refresh", tokens.refresh);
  storage.setItem("access", tokens.access);
  announce();
  return getSession();
}

export function saveRenewedSession(expected, tokens) {
  if (!isCurrentSession(expected)) return false;
  expected.storage.setItem("refresh", tokens.refresh);
  expected.storage.setItem("access", tokens.access);
  announce();
  return true;
}
