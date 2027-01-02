import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { NativeCustomerDashboard, NativeCompanyDashboard, availableOffers } from "./NativeDashboard";
import api from "../../api/axios";
import { billingService } from "../../services/billingService";
jest.mock("react-router-dom", () => { global.TextEncoder = require("util").TextEncoder; return jest.requireActual("react-router"); });
jest.mock("../../api/axios", () => ({ get: jest.fn() }));
jest.mock("../../services/billingService", () => ({ billingService:{ subscription:jest.fn() } }));
const stats={active:2,in_progress:1,total:8,completed:3,closed:2,unpublished:0};
const job={id:24,title:"Renovim i banjës",city_detail:{name:"Prishtinë"},industry_detail:{name:"Ndërtim dhe renovim"},is_active:true,moderation_status:"approved"};
const overview={free_offers_remaining:2,monthly_offers_remaining:3,purchased_offers_remaining:1,credits_remaining:2};
const wrap=(component)=>render(<MemoryRouter>{component}</MemoryRouter>);
beforeEach(()=>{ jest.resetAllMocks(); });
test("customer shows real summary, recent project, and correct links",()=>{
 wrap(<NativeCustomerDashboard user={{first_name:"Test"}} stats={stats} latestJobs={[job]} loading={false}/>);
 expect(screen.getByRole("link",{name:/Krijo kërkesë të re/})).toHaveAttribute("href","/customer/jobrequests/create");
 expect(screen.getByRole("link",{name:/Renovim i banjës/})).toHaveAttribute("href","/customer/jobrequests/24");
 expect(screen.getAllByText("2").some(el => el.parentElement.textContent.includes("Aktive"))).toBe(true);
 expect(screen.getByText("Statistika të tjera")).toBeInTheDocument();
});
test("company calls existing server recommended endpoint and shows actual count and total quota",async()=>{
 api.get.mockResolvedValue({data:{count:17,results:[job]}});
 billingService.subscription.mockResolvedValue({data:{overview}});
 wrap(<NativeCompanyDashboard company={{can_access_marketplace:true}} access="test" stats={stats} loading={false}/>);
 await screen.findByText("17 kërkesa në zonën tuaj");
 expect(api.get).toHaveBeenCalledWith("jobrequests/?without_my_offer=1&page=1&recommended=1");
 expect(screen.getByRole("link",{name:/Shiko kërkesat/})).toHaveAttribute("href","/company/jobrequests?recommended=1");
 expect(screen.getByRole("link",{name:/Renovim i banjës/})).toHaveAttribute("href","/company/jobrequests/24");
 expect(await screen.findByText("8")).toBeInTheDocument();
});
test("locked company does not fetch projects or show false empty result", async()=>{
 billingService.subscription.mockResolvedValue({data:{overview}});
 wrap(<NativeCompanyDashboard company={{can_access_marketplace:false}} access="test" stats={stats} loading={true}/>);
 await screen.findByText("8");
 expect(api.get).not.toHaveBeenCalled();
 expect(screen.getByRole("link",{name:"Shiko profilin"})).toHaveAttribute("href","/company/profile");
 expect(screen.queryByText("0 kërkesa në zonën tuaj")).not.toBeInTheDocument();
});
test("request error retries without presenting fabricated empty results",async()=>{
 api.get.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({data:{count:1,results:[job]}});
 billingService.subscription.mockResolvedValue({data:{overview}});
 wrap(<NativeCompanyDashboard company={{can_access_marketplace:true}} access="test" stats={stats} loading={false}/>);
 await screen.findByRole("alert");
 expect(screen.queryByText("Nuk ka kërkesa të përshtatshme për momentin.")).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Provo përsëri"}));
 await waitFor(()=>expect(screen.getByText("1 kërkesa në zonën tuaj")).toBeInTheDocument());
});
test("quota must use numeric server fields rather than guessing",()=>{
 expect(availableOffers(overview)).toBe(8); expect(availableOffers({monthly_offers_remaining:5})).toBeNull();
});
