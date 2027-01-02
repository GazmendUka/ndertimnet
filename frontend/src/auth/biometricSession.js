import { Capacitor, registerPlugin } from "@capacitor/core";

const vault = typeof registerPlugin === "function" ? registerPlugin("BiometricSession") : null;
export const supportsBiometricSession = () =>
  !!vault && Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable?.("BiometricSession") === true;

export async function biometricStatus() {
  if (!supportsBiometricSession()) return { available: false, enrolled: false };
  try { return await vault.status(); } catch { return { available: false, enrolled: false }; }
}

export async function enrollBiometricSession(refresh) {
  if (!supportsBiometricSession()) return null;
  const id = crypto.randomUUID();
  await vault.enroll({ refresh, id });
  return id;
}

export async function unlockBiometricSession() {
  if (!supportsBiometricSession()) throw new Error("Hyrja biometrike nuk është e disponueshme.");
  return vault.unlock();
}

export async function rotateBiometricSession(id, refresh) {
  if (!id || !supportsBiometricSession()) return;
  await vault.rotate({ id, refresh });
}

export async function clearBiometricSession(id) {
  if (!supportsBiometricSession()) return;
  await vault.clear(id ? { id } : {});
}
