/** @jest-environment node */
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import MarketingConsent from "./MarketingConsent";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));
jest.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ user: null, access: null, refresh: null, loading: false }),
}));
jest.mock("../platform/mobile", () => ({ isNativeApp: () => false }));

test("server-side rendering never inserts pixel or a consent dialog before browser context", () => {
  const html = renderToString(<MemoryRouter initialEntries={["/cati"]}><MarketingConsent /></MemoryRouter>);
  expect(html).toBe("");
  expect(html).not.toContain("facebook.com/tr");
});
