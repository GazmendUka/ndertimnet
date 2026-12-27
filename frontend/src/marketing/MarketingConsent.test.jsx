import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MarketingConsent from "./MarketingConsent";
import { useAuth } from "../auth/AuthContext";
import { isNativeApp } from "../platform/mobile";
import * as pixel from "./metaPixel";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  return jest.requireActual("react-router");
});
jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../platform/mobile", () => ({ isNativeApp: jest.fn() }));
jest.mock("./metaPixel", () => ({
  ...jest.requireActual("./metaPixel"),
  isProductionMarketingWeb: jest.fn(),
  requestPageView: jest.fn(),
  globalPrivacyOptOut: jest.fn(),
}));

const auth = { user: null, access: null, refresh: null, loading: false };
function show(path = "/cati") {
  return render(<React.StrictMode><MemoryRouter initialEntries={[path]}><MarketingConsent /></MemoryRouter></React.StrictMode>);
}

beforeEach(() => {
  localStorage.clear();
  useAuth.mockReturnValue(auth);
  isNativeApp.mockReturnValue(false);
  pixel.isProductionMarketingWeb.mockReturnValue(true);
  pixel.globalPrivacyOptOut.mockReturnValue(false);
  pixel.requestPageView.mockReset().mockReturnValue(true);
});

test("equal opt-in and refusal choices, opt-in once despite StrictMode, revoke from preferences", () => {
  show();
  expect(pixel.requestPageView).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Vetëm të domosdoshmet" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Lejo matjen e reklamave" }));
  expect(pixel.readMarketingConsent(localStorage)).toBe("accepted");
  expect(pixel.requestPageView).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Cilësimet e cookies" }));
  fireEvent.click(screen.getByRole("button", { name: "Vetëm të domosdoshmet" }));
  expect(pixel.readMarketingConsent(localStorage)).toBe("rejected");
  expect(pixel.requestPageView).toHaveBeenCalledTimes(1);
});

test("reject persists across reload; never auto accept", () => {
  const { unmount } = show();
  fireEvent.click(screen.getByRole("button", { name: "Vetëm të domosdoshmet" }));
  unmount();
  show();
  expect(screen.queryByRole("button", { name: "Lejo matjen e reklamave" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cilësimet e cookies" })).toBeInTheDocument();
  expect(pixel.requestPageView).not.toHaveBeenCalled();
});

test("private route and authenticated public route never prompt automatically or track", () => {
  pixel.saveMarketingConsent(localStorage, "accepted");
  const { unmount } = show("/customer");
  expect(pixel.requestPageView).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Lejo matjen e reklamave" })).not.toBeInTheDocument();
  unmount();
  useAuth.mockReturnValue({ ...auth, access: "token" });
  show();
  expect(pixel.requestPageView).not.toHaveBeenCalled();
  // Revoking remains available from a signed-in page.
  expect(screen.getByRole("button", { name: "Cilësimet e cookies" })).toBeInTheDocument();
});

test("non-production or native platform never prompts or tracks", () => {
  pixel.isProductionMarketingWeb.mockReturnValue(false);
  pixel.saveMarketingConsent(localStorage, "accepted");
  show();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(pixel.requestPageView).not.toHaveBeenCalled();
});

test("GPC denies tracking and disables opt-in", () => {
  pixel.globalPrivacyOptOut.mockReturnValue(true);
  pixel.saveMarketingConsent(localStorage, "accepted");
  show();
  fireEvent.click(screen.getByRole("button", { name: "Cilësimet e cookies" }));
  expect(screen.getByRole("button", { name: "Lejo matjen e reklamave" })).toBeDisabled();
  expect(pixel.requestPageView).not.toHaveBeenCalled();
});

test("privacy-page settings link opens the preferences", () => {
  pixel.saveMarketingConsent(localStorage, "rejected");
  show("/#cookie-settings");
  expect(screen.getByRole("button", { name: "Vetëm të domosdoshmet" })).toBeInTheDocument();
  expect(pixel.requestPageView).not.toHaveBeenCalled();
});

test("another tab's revocation updates visible preference without another request", () => {
  pixel.saveMarketingConsent(localStorage, "accepted");
  show();
  expect(pixel.requestPageView).toHaveBeenCalledTimes(1);
  act(() => {
    pixel.saveMarketingConsent(localStorage, "rejected");
    window.dispatchEvent(new StorageEvent("storage", { key: pixel.CONSENT_KEY }));
  });
  fireEvent.click(screen.getByRole("button", { name: "Cilësimet e cookies" }));
  expect(screen.getByRole("status")).toHaveTextContent("vetëm ruajtja e domosdoshme");
  expect(pixel.requestPageView).toHaveBeenCalledTimes(1);
});
