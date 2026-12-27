import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Building2, Hammer, House, MapPin, MessageSquare, ClipboardList, ArrowRight } from "lucide-react";

const canonical = "https://ndertimnet.com/diaspora";
const title = "Për diasporën: ndërtim, renovim dhe mirëmbajtje në Kosovë | Ndertimnet";
const description = "Jetoni jashtë Kosovës? Publikoni kërkesën për ndërtim, renovim, pastrim apo mirëmbajtje të pronës dhe krahasoni ofertat online me Ndertimnet.";
const pillars = [
  { icon: Building2, title: "Ndërtim në Kosovë", text: "Shtëpi e re, zgjerim, çati apo fasadë. Përshkruani çfarë dëshironi të ndërtoni dhe ku ndodhet prona.", links: [["/ndertime", "Ndërtim shtëpie"], ["/cati", "Punime çatie"], ["/fasada", "Fasadë dhe izolim"]] },
  { icon: Hammer, title: "Renovim i shtëpisë ose banesës", text: "Përgatitni banesën për pushime ose për banim: banjo, kuzhinë, instalime elektrike dhe punime të tjera.", links: [["/renovime", "Renovime"], ["/renovim-banjo", "Renovim banjoje"], ["/elektricist", "Punime elektrike"]] },
  { icon: House, title: "Pastrim dhe mirëmbajtje e pronës", text: "Kërkoni pastrim të shtëpisë, pastrim pas ndërtimit ose mirëmbajtje të pronës gjatë mungesës suaj. Përshkruani nëse nevojitet një punë e vetme apo shërbim periodik.", links: [] },
];
function ProjectLink({ children = "Fillo projektin falas" }) {
  return <Link to="/nis-projektin" className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#17643f] px-6 py-3 font-semibold text-white hover:bg-[#10492e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17643f]">{children}<ArrowRight size={18} aria-hidden="true" /></Link>;
}
export default function Diaspora() {
  return <>
    <Helmet>
      <html lang="sq" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={canonical} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="https://ndertimnet.com/ndertimnet-logo-full-width/ndertimnet-logo-search.jpeg" />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:image" content="https://ndertimnet.com/ndertimnet-logo-full-width/ndertimnet-logo-search.jpeg" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
    </Helmet>
    <main className="bg-white text-[#12251b]">
      <section className="border-b border-[#e5e0d5] bg-[#f7f4ee]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d7d0c2] px-4 py-2 text-sm font-semibold text-[#17643f]"><MapPin size={18} aria-hidden="true" /> Për diasporën • Në gjithë Kosovën</p>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl leading-tight">Jetoni jashtë vendit? Nisni projektin tuaj në Kosovë nga kudo.</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#46584e]">Ndërtoni, renovoni ose kujdesuni për pronën tuaj në Kosovë. Me Ndertimnet mund të publikoni kërkesën online, të krahasoni ofertat që merrni dhe të komunikoni me kompanitë e interesuara, edhe kur jeni jashtë vendit.</p>
            <div className="mt-7"><ProjectLink /></div>
            <p className="mt-3 text-sm leading-6 text-[#46584e]">Publikimi është falas gjatë ofertës hyrëse. Çmimi dhe zbritja shfaqen para dërgimit. Ofertat varen nga interesi dhe disponueshmëria e kompanive.</p>
          </div>
          <aside className="rounded-2xl border border-[#dedacf] bg-white p-6 shadow-sm sm:p-8">
            <MessageSquare className="mb-4 h-8 w-8 text-[#17643f]" aria-hidden="true" />
            <h2 className="text-2xl font-semibold">Nga jashtë vendit, për pronën në Kosovë</h2>
            <ul className="mt-4 space-y-3 text-[#46584e]">
              <li>Një kërkesë me vendndodhjen dhe nevojat tuaja.</li>
              <li>Oferta dhe komunikim online me kompanitë e interesuara.</li>
              <li>Vendosni vetë nëse do të vazhdoni me një ofertë.</li>
            </ul>
          </aside>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 className="text-3xl font-semibold">Çfarë mund të kërkoni?</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {pillars.map(({ icon: Icon, title, text, links }) => <article key={title} className="flex flex-col rounded-2xl border border-[#e5e0d5] p-6">
            <Icon size={32} className="text-[#17643f]" aria-hidden="true" />
            <h3 className="mt-4 text-xl font-semibold">{title}</h3>
            <p className="mt-3 flex-1 leading-7 text-[#46584e]">{text}</p>
            {links.length > 0 && <ul className="mt-4 space-y-2">{links.map(([path, label]) => <li key={path}><Link className="text-[#17643f] underline underline-offset-4" to={path}>{label}</Link></li>)}</ul>}
            <div className="mt-5"><ProjectLink>Fillo kërkesën</ProjectLink></div>
          </article>)}
        </div>
        <p className="mt-5 text-sm leading-6 text-[#46584e]">Menaxhimi i qiradhënies si shërbim i plotë nuk ofrohet aktualisht nga platforma. Për pastrim, riparim dhe mirëmbajtje të një prone me qira, mund të publikoni kërkesën për punimet përkatëse.</p>
      </section>
      <section className="bg-[#f7f4ee] border-y border-[#e5e0d5]">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <h2 className="text-3xl font-semibold">Si funksionon nga distanca?</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ["Përshkruani projektin", "Zgjidhni qytetin ku ndodhet prona në Kosovë, llojin e punimeve dhe afatin e dëshiruar."],
              ["Plotësoni dhe dërgoni kërkesën", "Krijoni llogarinë ose kyçuni. Shtoni informacionin e nevojshëm dhe dërgojeni kërkesën për shqyrtim."],
              ["Krahasoni ofertat online", "Kompanitë e interesuara mund të dërgojnë oferta. Sqaroni materialet, çmimin, afatin dhe kushtet me kompaninë para se të vendosni."],
            ].map(([heading, text], i) => <li key={heading} className="rounded-xl bg-white p-5"><span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#17643f] font-semibold text-white">{i + 1}</span><h3 className="mt-3 text-lg font-semibold">{heading}</h3><p className="mt-2 leading-7 text-[#46584e]">{text}</p></li>)}
          </ol>
          <div className="mt-7"><ProjectLink>Fillo kërkesën për ofertë</ProjectLink></div>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 className="flex items-center gap-3 text-3xl font-semibold"><ClipboardList className="shrink-0 text-[#17643f]" aria-hidden="true" /> Pyetje të shpeshta</h2>
        <dl className="mt-5 divide-y divide-[#e5e0d5]">
          {[
            ["A duhet të jem në Kosovë për të filluar?", "Jo, mund ta filloni kërkesën online nga jashtë vendit. Për vizita në pronë, matje ose dorëzim çelësash, organizoni marrëveshjen drejtpërdrejt me kompaninë."],
            ["A mund të kërkoj shërbim në çdo pjesë të Kosovës?", "Mund të zgjidhni vendndodhjen e projektit në Kosovë nga lista e qyteteve. Kompanitë dhe ofertat varen nga mbulimi dhe disponueshmëria në zonën tuaj."],
            ["Çfarë duhet të përfshij në kërkesë?", "Përshkruani gjendjen e pronës, përmasat e përafërta, punimet, afatin dhe kur prona është e qasshme. Mos vendosni të dhëna kontakti ose informacione të ndjeshme në përshkrimin publik."],
            ["A garantohen ofertat ose punimet?", "Jo. Kompanitë vendosin nëse do të dërgojnë ofertë. Ndertimnet ju ndihmon të krahasoni ofertat; ju dhe kompania përcaktoni marrëveshjen për punimet."],
          ].map(([q, a]) => <div key={q} className="py-5"><dt className="font-semibold text-lg">{q}</dt><dd className="mt-2 leading-7 text-[#46584e]">{a}</dd></div>)}
        </dl>
      </section>
      <section className="bg-[#12251b] text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <h2 className="text-3xl font-semibold">Prona juaj në Kosovë. Hapi i parë nga kudo.</h2>
          <p className="mt-3 max-w-2xl leading-7 text-[#e5e0d5]">Tregoni çfarë ju nevojitet dhe filloni kërkesën tuaj sot.</p>
          <div className="mt-6"><ProjectLink /></div>
        </div>
      </section>
    </main>
  </>;
}
