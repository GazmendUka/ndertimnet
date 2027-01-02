import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "./AuthContext";
import api from "../api/axios";
import * as vault from "./biometricSession";
import { clearSession, getSession } from "./session";
import { deactivateCurrentPushDevice } from "../services/notificationService";

jest.mock("../api/axios", () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock("../services/notificationService", () => ({ deactivateCurrentPushDevice: jest.fn() }));
jest.mock("./biometricSession", () => ({
 supportsBiometricSession: jest.fn(), enrollBiometricSession: jest.fn(),
 unlockBiometricSession: jest.fn(), rotateBiometricSession: jest.fn(), clearBiometricSession: jest.fn(),
}));
const user = { id: 5, role: "company", email_verified: true };
function Controls() {
 const auth = useAuth();
 return <><span>{auth.user ? "signed in" : "signed out"}</span>
 <button onClick={() => auth.login("fixture@example.invalid", "synthetic-password", true, true).catch(() => undefined)}>Enroll</button>
 <button onClick={() => auth.loginWithBiometrics().catch(() => undefined)}>Unlock</button>
 <button onClick={() => auth.logout().catch(() => undefined)}>Logout</button></>;
}
beforeEach(() => {
 clearSession(); jest.clearAllMocks();
 Object.defineProperty(global, "crypto", { configurable: true, value: { randomUUID: () => require("crypto").randomUUID() } });
 vault.supportsBiometricSession.mockReturnValue(true);
 vault.enrollBiometricSession.mockResolvedValue("vault");
 vault.unlockBiometricSession.mockResolvedValue({ id: "vault", refresh: "protected-old" });
 vault.rotateBiometricSession.mockResolvedValue();
 vault.clearBiometricSession.mockResolvedValue();
 api.get.mockResolvedValue({ data: user });
 deactivateCurrentPushDevice.mockResolvedValue();
});
test("password sign-in enrolls only the refresh token and logout clears vault", async () => {
 api.post.mockResolvedValue({ data: { user, access: "access", refresh: "refresh" } });
 render(<AuthProvider><Controls /></AuthProvider>);
 fireEvent.click(screen.getByText("Enroll"));
 expect(await screen.findByText("signed in")).toBeInTheDocument();
 expect(vault.enrollBiometricSession).toHaveBeenCalledWith("refresh");
 expect(getSession().biometricID).toBe("vault");
 expect(localStorage.getItem("refresh")).toBeNull(); expect(sessionStorage.getItem("refresh")).toBeNull();
 fireEvent.click(screen.getByText("Logout"));
 await screen.findByText("signed out"); expect(vault.clearBiometricSession).toHaveBeenCalledWith("vault");
 expect(getSession()).toBeNull();
});
test("biometric unlock requires a server refresh and server profile, not a local success alone", async () => {
 api.post.mockResolvedValue({ data: { access: "new-access", refresh: "new-refresh" } });
 render(<AuthProvider><Controls /></AuthProvider>);
 fireEvent.click(screen.getByText("Unlock"));
 expect(await screen.findByText("signed in")).toBeInTheDocument();
 expect(api.post).toHaveBeenCalledWith("token/refresh/", { refresh: "protected-old" }, expect.objectContaining({ skipAuth: true }));
 expect(vault.rotateBiometricSession).toHaveBeenCalledWith("vault", "new-refresh");
 expect(api.get).toHaveBeenCalledWith("accounts/me/");
 expect(getSession().refresh).toBe("new-refresh");
});
test("biometric cancellation does not authenticate or contact server", async () => {
 vault.unlockBiometricSession.mockRejectedValue(new Error("cancelled"));
 render(<AuthProvider><Controls /></AuthProvider>);
 fireEvent.click(screen.getByText("Unlock"));
 await waitFor(() => expect(vault.unlockBiometricSession).toHaveBeenCalled());
 expect(api.post).not.toHaveBeenCalled(); expect(getSession()).toBeNull();
 expect(vault.clearBiometricSession).not.toHaveBeenCalled();
});
test("expired server session clears enrollment without authenticating", async () => {
 api.post.mockRejectedValue({ response: { status: 401 } });
 render(<AuthProvider><Controls /></AuthProvider>);
 fireEvent.click(screen.getByText("Unlock"));
 await waitFor(() => expect(vault.clearBiometricSession).toHaveBeenCalledWith("vault"));
 expect(getSession()).toBeNull();
 expect(api.get).not.toHaveBeenCalled();
});
