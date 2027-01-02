import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import api from "../api/axios";
import AuthRedirect from "../auth/AuthRedirect";
import PublicOnlyRoute from "../auth/PublicOnlyRoute";
import CompanyRoutes from "./CompanyRoutes";

jest.mock("react-router-dom", () => { global.TextEncoder = require("util").TextEncoder; return jest.requireActual("react-router"); });
jest.mock("@capacitor/core", () => {
  const actual = jest.requireActual("@capacitor/core");
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true, getPlatform: () => "ios" } };
});
jest.mock("../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../api/axios", () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock("../components/layout/Layout", () => () => { const { Outlet } = require("react-router-dom"); return <Outlet />; });

test("an existing company session reaches its real dashboard, profile and offers in iOS", async () => {
  useAuth.mockReturnValue({ user: { role: "company", id: 21, company_name: "Synthetic Existing Company" }, access: "synthetic-token", loading: false, isCompany: true });
  api.get.mockImplementation(async url => {
    if (url === "/accounts/profile/company/") return {data: {id: 5, can_access_marketplace: true}};
    if (url === "/offers/mine/") return {data: [{id: 7, status: "accepted", created_at: "2026-12-01", job_request: {title: "Synthetic renovation", city_detail: {name: "Prishtina"}}}]};
    if (url === "billing/subscription/") return {data: {overview: {free_offers_remaining: 4, introductory_offers_granted: 5}}};
    return {data: {results: []}};
  });
  render(<MemoryRouter initialEntries={["/login"]}><Routes>
    <Route path="/login" element={<PublicOnlyRoute><h1>Login</h1></PublicOnlyRoute>} />
    <Route path="/" element={<AuthRedirect />} />
    <Route path="/company/*" element={<CompanyRoutes />} />
  </Routes></MemoryRouter>);
  expect(await screen.findByRole("heading", {name: /Synthetic Existing Company/})).toBeInTheDocument();
  fireEvent.click(screen.getByText("Më shumë statistika dhe vlerësime"));
  expect(await screen.findByText("Synthetic renovation")).toBeInTheDocument();
  expect(await screen.findByText("4 nga 5 të mbetura")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Shiko profilin publik" })).toHaveAttribute("href", "/companies/5");
  expect(screen.getByRole("link", { name: "Shiko →" })).toHaveAttribute("href", "/company/offers/7");
  expect(document.querySelector('a[href="/register/company"]')).not.toBeInTheDocument();
  await waitFor(() => expect(api.post).not.toHaveBeenCalled());
});
