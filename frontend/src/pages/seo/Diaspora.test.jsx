import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Diaspora from "./Diaspora";
import LandingPage from "../landing_page";
import CustomerProfile from "../profile/CustomerProfile";
import StartProject from "../jobrequests/StartProject";
import { useAuth } from "../../auth/AuthContext";
import api from "../../api/axios";
import { readGuestProject } from "../../utils/guestProject";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  return jest.requireActual("react-router");
});
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../api/axios", () => ({ get: jest.fn(), post: jest.fn(), put: jest.fn() }));
jest.mock("../../components/payments/PlatformBilling", () => ({ PublicSubscriptionPricing: () => null }));
jest.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => false } }));

const originalCrypto = global.crypto;
beforeAll(() => { global.crypto = { randomUUID: require("crypto").randomUUID }; });
afterAll(() => { global.crypto = originalCrypto; });
beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  useAuth.mockReturnValue({ user: null });
  api.get.mockImplementation(url => Promise.resolve({ data: url.includes("cities")
    ? [{ id: 10, name: "Pejë" }, { id: 20, name: "Gjilan" }]
    : url.includes("professions") ? [{ id: 2, name: "Mirëmbajtje prone dhe riparime të vogla", industry_detail: { id: 10, name: "Pastrim dhe mirëmbajtje" } }] : null }));
});
test("a website visitor can find diaspora, read honest service scope, then open a Kosovo project draft and reach registration without posting", async () => {
  render(<MemoryRouter><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/diaspora" element={<Diaspora />} />
    <Route path="/nis-projektin" element={<StartProject />} />
    <Route path="/register/customer" element={<h1>Regjistrimi i klientit</h1>} />
  </Routes></MemoryRouter>);
  fireEvent.click(await screen.findByRole("link", { name: "Për diasporën" }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Kosovë nga kudo/);
  expect(screen.getByText(/Në gjithë Kosovën/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /Pastrim dhe mirëmbajtje/ })).toBeInTheDocument();
  expect(screen.getByText(/Menaxhimi i qiradhënies si shërbim i plotë nuk ofrohet/)).toBeInTheDocument();
  expect(screen.getByText(/Ofertat varen nga interesi dhe disponueshmëria/)).toBeInTheDocument();
  await waitFor(() => expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute("href", "https://ndertimnet.com/diaspora"));
  fireEvent.click(screen.getAllByRole("link", { name: "Fillo projektin falas" })[0]);
  await screen.findByRole("option", { name: "Gjilan" });
  fireEvent.change(screen.getByLabelText("Titulli"), { target: { value: "Projekt testimi" } });
  fireEvent.change(screen.getByLabelText("Përshkrimi"), { target: { value: "Mirëmbajtje e një prone në Kosovë." } });
  fireEvent.change(screen.getByLabelText("Qyteti"), { target: { value: "20" } });
  fireEvent.click(screen.getByRole("button", { name: "Pastrim dhe mirëmbajtje" }));
  fireEvent.click(screen.getByRole("button", { name: "Krijo llogari dhe vazhdo" }));
  expect(await screen.findByRole("heading", { name: "Regjistrimi i klientit" })).toBeInTheDocument();
  expect(readGuestProject()).toMatchObject({ city: "20", industry: "10", category_mode: "" });
  expect(api.post).not.toHaveBeenCalled();
});

test("existing customer profile preserves an international phone in the mocked save payload", async () => {
  useAuth.mockReturnValue({ access: "local-test" });
  api.get.mockImplementation(url => Promise.resolve({ data: url.includes("cities") ? [{ id: 20, name: "Gjilan" }] : { data: {
    first_name: "Test", last_name: "Example", address: "Test street", postal_code: "12345", phone: "", city_detail: { id: 20 }, email: "example@example.test"
  } } }));
  api.put.mockResolvedValue({ data: {} });
  render(<MemoryRouter><CustomerProfile /></MemoryRouter>);
  const phone = await screen.findByLabelText("Numri i telefonit");
  expect(phone).toHaveAttribute("type", "tel");
  fireEvent.change(phone, { target: { value: "+46 70 123 45 67" } });
  fireEvent.click(screen.getByRole("button", { name: "Ruaj ndryshimet" }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith("accounts/profile/customer/", expect.objectContaining({ phone: "+46 70 123 45 67" })));
});
