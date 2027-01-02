import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import StartProject from "../jobrequests/StartProject";
import { useAuth } from "../../auth/AuthContext";
import api from "../../api/axios";
import { readGuestProject } from "../../utils/guestProject";
import Cati from "./services/Cati";
import Elektricist from "./services/Elektricist";
import RenovimBanjo from "./services/RenovimBanjo";
import RenovimKuzhine from "./services/RenovimKuzhine";
import Renovime from "./services/Renovime";
import Ndertime from "./services/Ndertime";
import Fasada from "./services/Fasada";
import Lyerje from "./services/Lyerje";
import Pllakashtrues from "./services/Pllakashtrues";
import Dysheme from "./services/Dysheme";
import NdertimPrishtine from "./NdertimPrishtine";
import NdertimDurres from "./NdertimDurres";
import NdertimTirane from "./NdertimTirane";
import NdertimPrizren from "./NdertimPrizren";
import NdertimMitrovice from "./NdertimMitrovice";
import NdertimVlore from "./NdertimVlore";

jest.mock("react-router-dom", () => {
  global.TextEncoder = require("util").TextEncoder;
  return jest.requireActual("react-router");
});
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../api/axios", () => ({ get: jest.fn(), post: jest.fn() }));

const pages = [
  ["/cati", Cati, /ndërtim dhe riparim çatie/i],
  ["/elektricist", Elektricist, /elektricist/i],
  ["/renovim-banjo", RenovimBanjo, /renovo banjon/i],
  ["/renovim-kuzhine", RenovimKuzhine, /renovo kuzhinën/i],
  ["/renovime", Renovime, /renovim shtëpie ose banese/i],
  ["/ndertime", Ndertime, /kompani ndërtimi/i],
  ["/fasada", Fasada, /fasadë dhe izolim/i],
  ["/lyerje", Lyerje, /lyerje dhe bojatisje/i],
  ["/pllakashtrues", Pllakashtrues, /pllakashtrues/i],
  ["/dysheme", Dysheme, /dysheme, parket dhe laminat/i],
  ["/ndertim/prishtine", NdertimPrishtine, /Prishtinë/i],
  ["/ndertim/durres", NdertimDurres, /Durrës/i],
  ["/ndertim/tirane", NdertimTirane, /Tiranë/i],
  ["/ndertim/prizren", NdertimPrizren, /Prizren/i],
  ["/ndertim/mitrovice", NdertimMitrovice, /Mitrovicë/i],
  ["/ndertim/vlore", NdertimVlore, /Vlorë/i],
];
const originalCrypto = global.crypto;
beforeAll(() => { global.crypto = { randomUUID: require("crypto").randomUUID }; });
afterAll(() => { global.crypto = originalCrypto; });
beforeEach(() => {
  jest.resetAllMocks();
  sessionStorage.clear();
  useAuth.mockReturnValue({ user: null });
  api.get.mockImplementation(url => Promise.resolve({ data: url.includes("cities") ? [{ id: 1, name: "Prishtinë" }] : [{ id: 2, name: "Çati, fasadë dhe izolim", industry_detail: { id: 10, name: "Ndërtim dhe renovim" } }] }));
});

function show(path) {
  return render(<MemoryRouter initialEntries={[path]}><Routes>
    {pages.map(([url, Page]) => <Route key={url} path={url} element={<Page />} />)}
    <Route path="/nis-projektin" element={<StartProject />} />
    <Route path="/register/customer" element={<h1>Regjistrimi i klientit</h1>} />
  </Routes></MemoryRouter>);
}

test.each(pages)("%s exposes useful content, three project entry points and descriptive internal links", async (path, _, heading) => {
  show(path);
  const h1 = screen.getAllByRole("heading", { level: 1 });
  expect(h1).toHaveLength(1);
  expect(h1[0]).toHaveTextContent(heading);
  const primary = screen.getAllByRole("link", { name: "Fillo projektin falas" });
  expect(primary).toHaveLength(2);
  for (const link of [...primary, screen.getByRole("link", { name: "Fillo kërkesën për ofertë" })]) {
    expect(link).toHaveAttribute("href", "/nis-projektin");
  }
  expect(screen.getByText(/Publikimi është falas gjatë ofertës hyrëse/i)).toBeInTheDocument();
  expect(screen.getByText(/Ofertat varen nga interesi i kompanive/i)).toBeInTheDocument();
  for (const link of screen.getAllByRole("link")) {
    const href = link.getAttribute("href");
    if (href !== "/nis-projektin") {
      expect(pages.map(([url]) => url)).toContain(href);
      expect(href).not.toBe(path);
      expect(link.textContent.trim()).not.toBe(href.slice(1));
    }
  }
  await waitFor(() => {
    expect(document.title).toMatch(/Ndertimnet/);
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute("href", "https://ndertimnet.com" + path);
    expect(document.head.querySelector('meta[name="description"]').content).toMatch(/oferta/i);
  });
  fireEvent.click(primary[0]);
  expect(await screen.findByRole("heading", { name: "Na tregoni për projektin tuaj" })).toBeInTheDocument();
  await screen.findByRole("option", { name: "Prishtinë" });
  expect(api.post).not.toHaveBeenCalled();
});

test.each(["/cati", "/elektricist"])("%s lets an anonymous visitor fill a real draft and continue to registration", async path => {
  show(path);
  fireEvent.click(screen.getAllByRole("link", { name: "Fillo projektin falas" })[0]);
  await screen.findByRole("option", { name: "Prishtinë" });
  fireEvent.change(screen.getByLabelText("Titulli"), { target: { value: "Projekt testimi" } });
  fireEvent.change(screen.getByLabelText("Përshkrimi"), { target: { value: "Përshkrim i detajuar i projektit për testim." } });
  fireEvent.change(screen.getByLabelText("Qyteti"), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: "Ndërtim dhe renovim" }));
  fireEvent.click(screen.getByRole("button", { name: "Krijo llogari dhe vazhdo" }));
  expect(await screen.findByRole("heading", { name: "Regjistrimi i klientit" })).toBeInTheDocument();
  expect(readGuestProject()).toMatchObject({ title: "Projekt testimi", city: "1", industry: "10", category_mode: "" });
  expect(api.post).not.toHaveBeenCalled();
});
