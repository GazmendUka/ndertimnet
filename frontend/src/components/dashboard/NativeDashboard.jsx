import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, FileText, Plus, ChevronRight } from "lucide-react";
import api from "../../api/axios";
import { billingService } from "../../services/billingService";
import JobStatusBadge from "../ui/JobStatusBadge";
import jobCategory from "../../utils/jobCategory";

const sectionTitle = "text-lg font-semibold tracking-tight text-[#12251b]";
const card = "min-w-0 rounded-2xl border border-[#e3e8e2] bg-white";
const recommendedPath = "/company/jobrequests?recommended=1";
const jobPath = "/customer/jobrequests";
const primary = "mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ef7d22] px-3 py-3 text-center font-semibold text-[#12251b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";

function Hero({ title, text, to, action, icon: Icon }) {
  return <section className="rounded-2xl bg-[#17643f] p-4 text-white">
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="mt-1 text-sm leading-6 text-[#e2f0e7]">{text}</p>
    <Link to={to} className={primary}>{Icon && <Icon aria-hidden="true" size={18}/>} {action}</Link>
  </section>;
}
function Metric({ value, label }) {
  return <div className={card + " p-3"}><p className="text-2xl font-bold text-[#17643f]">{value ?? "—"}</p><p className="mt-1 text-sm text-[#52645a]">{label}</p></div>;
}
function ListTitle({ title, to }) {
  return <div className="mb-3 flex min-w-0 items-center justify-between gap-2"><h2 className={sectionTitle}>{title}</h2><Link className="shrink-0 py-2 text-sm font-semibold text-[#17643f]" to={to}>Shiko të gjitha</Link></div>;
}
function JobCard({ job, company }) {
  const Icon = company ? Briefcase : FileText;
  return <Link to={company ? `/company/jobrequests/${job.id}` : `${jobPath}/${job.id}`} className={card + " flex min-h-20 items-start gap-3 p-3 focus-visible:outline focus-visible:outline-[#17643f]"}>
    <Icon className="mt-1 shrink-0 text-[#17643f]" aria-hidden="true" size={22}/>
    <div className="min-w-0 flex-1">
      <h3 className="break-words font-semibold leading-5 text-[#12251b]">{job.title || "—"}</h3>
      <p className="mt-1 break-words text-sm text-[#52645a]">{[company && jobCategory(job), job.city_detail?.name].filter(Boolean).join(" · ") || "Pa qytet"}</p>
      {!company && <div className="mt-1"><JobStatusBadge job={job}/></div>}
    </div>
    <ChevronRight className="mt-1 shrink-0 text-[#52645a]" size={17} aria-hidden="true" />
  </Link>;
}
function ErrorMessage({ retry }) {
  return <div role="alert" className={card + " p-3 text-sm text-[#52645a]"}>Të dhënat nuk mund të ngarkoheshin. <button className="min-h-11 font-semibold text-[#17643f] underline" onClick={retry}>Provo përsëri</button></div>;
}
export function NativeCustomerDashboard({ user, stats, latestJobs, loading, error, retry }) {
  return <div className="space-y-5 pb-3 text-[#12251b]">
    <div><h1 className="break-words text-2xl font-bold tracking-tight">Përshëndetje, {user.first_name || user.email?.split("@")[0] || ""}!</h1><p className="mt-1 text-sm text-[#52645a]">Çfarë dëshironi të realizoni sot?</p></div>
    <Hero title="Keni një projekt të ri?" text="Gjeni kompani për punën tuaj." to={jobPath + "/create"} action="Krijo kërkesë të re" icon={Plus}/>
    <section><h2 className={sectionTitle + " mb-3"}>Kërkesat tuaja</h2><div className="grid grid-cols-2 gap-3"><Metric value={stats?.active} label="Aktive"/><Metric value={stats?.in_progress} label="Në proces"/></div></section>
    <section><ListTitle title="Kërkesat e fundit" to={jobPath}/>{error ? <ErrorMessage retry={retry}/> : loading ? <p role="status" className="text-sm text-[#52645a]">Duke ngarkuar…</p> : latestJobs.length ? <div className="space-y-2">{latestJobs.slice(0, 3).map(job => <JobCard key={job.id} job={job}/>)}</div> : <p className={card + " p-4 text-sm text-[#52645a]"}>Ende nuk keni krijuar asnjë kërkesë pune.</p>}</section>
    {stats && <details className={card + " p-3"}><summary className="cursor-pointer font-semibold text-[#17643f]">Statistika të tjera</summary><div className="mt-3 grid grid-cols-2 gap-2"><Metric value={stats.total} label="Kërkesat gjithsej"/><Metric value={stats.completed} label="Të përfunduara"/><Metric value={stats.unpublished} label="Të papublikuara"/><Metric value={stats.closed} label="Të mbyllura / anuluara"/></div></details>}
  </div>;
}
export function availableOffers(overview) {
  const keys = ["monthly_offers_remaining", "free_offers_remaining", "purchased_offers_remaining", "credits_remaining"];
  if (!overview || !keys.every(key => typeof overview[key] === "number" && Number.isFinite(overview[key]) && overview[key] >= 0)) return null;
  return keys.reduce((sum,key) => sum + overview[key],0);
}

export function NativeCompanyDashboard({ user, company, access, stats, loading, profileLoading, profileError, retryProfile, children }) {
  const canAccess = company?.can_access_marketplace === true;
  const [results, setResults] = useState(null);
  const [quota, setQuota] = useState(null);
  const [jobError, setJobError] = useState(false);
  const [quotaError, setQuotaError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const refresh = () => setRevision(v => v + 1);
    window.addEventListener("ndertimnet:push", refresh);
    window.addEventListener("ndertimnet:account-refresh", refresh);
    return () => { window.removeEventListener("ndertimnet:push", refresh); window.removeEventListener("ndertimnet:account-refresh", refresh); };
  }, []);
  useEffect(() => {
    if (!access || !canAccess) { setResults(null); setJobError(false); return; }
    let live = true;
    setResults(null); setJobError(false);
    api.get("jobrequests/?without_my_offer=1&page=1&recommended=1").then(({data}) => {
      if (!Array.isArray(data?.results) || !Number.isInteger(data.count) || data.count < 0) throw new Error("Invalid results");
      if (live) setResults(data);
    }).catch(() => { if (live) setJobError(true); });
    return () => { live = false; };
  }, [access, canAccess, revision]);
  useEffect(() => {
    if (!access) return;
    let live = true;
    setQuota(null); setQuotaError(false);
    billingService.subscription().then(({data}) => {
      const remaining = availableOffers(data?.overview);
      if (remaining === null) throw new Error("Invalid quota");
      if (live) setQuota(remaining);
    }).catch(() => { if (live) setQuotaError(true); });
    return () => { live = false; };
  }, [access, revision]);
  const retry = () => setRevision(v => v + 1);
  // An unavailable or locked profile is never shown phony zero results.
  const text = profileLoading ? "Duke ngarkuar profilin…" : profileError ? "Profili nuk mund të ngarkohet." : canAccess ? jobError ? "Kërkesat nuk mund të ngarkoheshin." : results ? `${results.count} kërkesa në zonën tuaj` : "Duke ngarkuar kërkesat…" : "Plotësoni profilin për të parë kërkesat.";
  return <div className="space-y-5 pb-3 text-[#12251b]">
    <div><h1 className="break-words text-2xl font-bold tracking-tight">Mirë se vini{company?.company_name || user?.company_name ? `, ${company?.company_name || user?.company_name}` : ""}!</h1><p className="mt-1 text-sm text-[#52645a]">Gjeni punë të reja për kompaninë tuaj.</p></div>
    <Hero title="Kërkesa të përshtatshme" text={text} to={canAccess ? recommendedPath : "/company/profile"} action={canAccess ? "Shiko kërkesat →" : "Shiko profilin"}/>
    {profileError && <ErrorMessage retry={retryProfile}/>}
    <section><h2 className={sectionTitle + " mb-3"}>Ofertat tuaja</h2><div className="grid grid-cols-2 gap-3"><Metric value={loading ? null : stats.active} label="Aktive"/><Metric value={quota} label="Oferta të mbetura"/></div>{quotaError && <p className="mt-2 text-sm text-[#52645a]">Kuota nuk mund të ngarkohet. <button onClick={retry} className="min-h-11 underline">Provo përsëri</button></p>}</section>
    {canAccess && <section><ListTitle title="Kërkesat e reja" to={recommendedPath}/>{jobError ? <ErrorMessage retry={retry}/> : !results ? <p role="status" className="text-sm text-[#52645a]">Duke ngarkuar…</p> : results.results.length ? <div className="space-y-2">{results.results.slice(0,3).map(job => <JobCard key={job.id} job={job} company/>)}</div> : <p className={card + " p-4 text-sm text-[#52645a]"}>Nuk ka kërkesa të përshtatshme për momentin.</p>}</section>}
    <Link to="/company/leads/mine" className={card + " flex min-h-12 items-center justify-between p-3 font-semibold text-[#17643f]"}>Ofertat e mia <ChevronRight size={18}/></Link>
    <details className={card + " p-3"}><summary className="cursor-pointer font-semibold text-[#17643f]">Më shumë statistika dhe vlerësime</summary><div className="mt-3 space-y-3">{children}</div></details>
  </div>;
}
