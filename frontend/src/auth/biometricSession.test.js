import { Capacitor, registerPlugin } from "@capacitor/core";
import {
  biometricStatus, enrollBiometricSession, unlockBiometricSession,
  rotateBiometricSession, clearBiometricSession,
} from "./biometricSession";
import { startSession, getSession, saveRenewedSession, clearSession } from "./session";

jest.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: jest.fn(), getPlatform: jest.fn(), isPluginAvailable: jest.fn() },
  registerPlugin: jest.fn(() => ({
    status: jest.fn().mockResolvedValue({ available: true, enrolled: true, kind: "biometri" }),
    enroll: jest.fn().mockResolvedValue({}), unlock: jest.fn().mockResolvedValue({ id: "enrolled", refresh: "protected" }),
    rotate: jest.fn().mockResolvedValue({}), clear: jest.fn().mockResolvedValue({}),
  })),
}));
const plugin = registerPlugin.mock.results[0].value;
beforeEach(() => {
  jest.clearAllMocks(); clearSession();
  plugin.status.mockResolvedValue({ available: true, enrolled: true, kind: "biometri" });
  plugin.enroll.mockResolvedValue({});
  plugin.unlock.mockResolvedValue({ id: "enrolled", refresh: "protected" });
  plugin.rotate.mockResolvedValue({});
  plugin.clear.mockResolvedValue({});
  Object.defineProperty(global, "crypto", { configurable: true, value: { randomUUID: () => require("crypto").randomUUID() } });
  Capacitor.isNativePlatform.mockReturnValue(true);
  Capacitor.getPlatform.mockReturnValue("android");
  Capacitor.isPluginAvailable.mockReturnValue(true);
});
test("web and iOS never access the Android credential store", async () => {
  Capacitor.getPlatform.mockReturnValue("ios");
  expect(await biometricStatus()).toEqual({ available: false, enrolled: false });
  expect(await enrollBiometricSession("refresh")).toBeNull();
  await clearBiometricSession(); expect(plugin.clear).not.toHaveBeenCalled();
  Capacitor.getPlatform.mockReturnValue("android"); Capacitor.isNativePlatform.mockReturnValue(false);
  expect(await biometricStatus()).toEqual({available:false,enrolled:false});
});
test("enrollment and rotation send only refresh token to native vault", async () => {
  const id = await enrollBiometricSession("refresh");
  expect(plugin.enroll).toHaveBeenCalledWith({ id, refresh: "refresh" });
  expect(await unlockBiometricSession()).toEqual({ id: "enrolled", refresh: "protected" });
  await rotateBiometricSession(id, "renewed");
  expect(plugin.rotate).toHaveBeenCalledWith({ id, refresh: "renewed" });
  await clearBiometricSession(id);
  expect(plugin.clear).toHaveBeenCalledWith({ id });
});
test("biometric access/refresh and user are not written to persistent web storage", () => {
  const current = startSession({ access: "access", refresh: "refresh" }, true, "vault");
  current.storage.setItem("user", "private");
  expect(getSession().biometricID).toBe("vault");
  expect(saveRenewedSession(current, { access: "new", refresh: "new-refresh" })).toBe(true);
  for (const storage of [localStorage, sessionStorage]) {
    expect(storage.getItem("access")).toBeNull();
    expect(storage.getItem("refresh")).toBeNull();
    expect(storage.getItem("user")).toBeNull();
  }
  clearSession(current); expect(getSession()).toBeNull();
});
test("stale biometric session cannot replace another account", () => {
  const old = startSession({ access: "access", refresh: "refresh" }, false, "vault");
  startSession({ access: "other", refresh: "other-refresh" }, false);
  expect(saveRenewedSession(old, { access: "stale", refresh: "stale-refresh" })).toBe(false);
  expect(getSession().access).toBe("other");
});
