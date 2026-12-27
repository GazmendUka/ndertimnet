// src/pages/seo/services/Cati.jsx

import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import {
  Home,
  CheckCircle2,
  ShieldCheck,
  HelpCircle,
} from "lucide-react";

export default function Cati() {
  return (
    <>
      <Helmet>
        <html lang="sq" />

        <title>Ndërtim dhe riparim çatie | Oferta në Kosovë e Shqipëri | Ndertimnet</title>

        <meta
          name="description"
          content="Kërkon kompani për çati të re, riparim çatie, izolim apo ulluqe? Përshkruaj projektin në Ndertimnet dhe krahaso ofertat që merr në Kosovë e Shqipëri."
        />

        <meta
          name="keywords"
          content="cati, ndërtim çatie, riparim çatie, çati Shqipëri, çati Kosovë"
        />

        <meta name="robots" content="index, follow" />

        <link rel="canonical" href="https://ndertimnet.com/cati" />
      </Helmet>

      <main className="bg-white text-slate-900">

        {/* HERO */}
        <section className="border-b bg-slate-50">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Home className="h-4 w-4" />
                Ndërtim dhe riparim çatie
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight">
                Gjej mjeshtër për ndërtim dhe riparim çatie
              </h1>

              <p className="mt-6 text-lg text-slate-600">
                Po kërkon një kompani për çati të re, riparim të rrjedhjeve apo izolim? Përshkruaj punimet në Ndertimnet, në Kosovë ose Shqipëri, dhe krahaso ofertat që merr nga kompanitë e interesuara.
              </p>

              <div className="mt-8 flex gap-4">
                <Link
                  to="/nis-projektin"
                  className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Fillo projektin falas
                </Link>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                Publikimi është falas gjatë ofertës hyrëse. Çmimi dhe zbritja shfaqen para dërgimit.
                {" "}Ofertat varen nga interesi i kompanive.
              </p>
            </div>
          </div>
        </section>

        {/* PROJECT PREPARATION */}
        <section className="max-w-5xl mx-auto px-6 py-10" aria-label="Përgatit kërkesën për ofertë">
          <h2 className="text-2xl font-bold">Çfarë të përfshish në kërkesën për ofertë?</h2>
          <p className="mt-4 leading-7 text-slate-700">
            Përcakto nëse kërkon çati të re apo riparim, sipërfaqen e përafërt, llojin e mbulesës, gjendjen e konstruksionit dhe nëse duhet izolim apo ulluqe. Fotot e gjendjes ekzistuese mund të ndihmojnë në vlerësim. Mos u ngjit në çati për t’i bërë ato.
          </p>
          <h3 className="mt-6 text-lg font-semibold">Si funksionon Ndertimnet?</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-6 text-slate-700">
            <li>Përshkruaj projektin dhe zgjidh qytetin.</li>
            <li>Krijo llogarinë ose kyçu, plotëso të dhënat dhe dërgo kërkesën për shqyrtim.</li>
            <li>Kompanitë e interesuara mund të dërgojnë oferta; krahasoji dhe vendos vetë.</li>
          </ol>
          <Link to="/nis-projektin" className="mt-5 inline-block rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800">
            Fillo kërkesën për ofertë
          </Link>
        </section>

        {/* INTRO */}
        <section className="max-w-5xl mx-auto px-6 py-16">
          <h2 className="text-3xl font-bold">
            Çfarë përfshin puna e çatisë?
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-700">
            Punimet e çatisë përfshijnë ndërtimin, riparimin dhe mirëmbajtjen
            e strukturës së sipërme të objektit. Kjo përfshin materialet
            mbrojtëse, izolimin dhe elementët strukturorë.
          </p>

          <p className="mt-6 text-lg leading-8 text-slate-700">
            Një çati e realizuar mirë ndihmon në mbrojtjen nga lagështia dhe
            faktorët atmosferikë, duke rritur jetëgjatësinë e ndërtesës.
          </p>
        </section>

        {/* INCLUDES */}
        <section className="bg-slate-50 border-y">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold">
              Çfarë përfshijnë punimet e çatisë
            </h2>

            <div className="mt-10 grid md:grid-cols-2 gap-6">
              {[
                "Ndërtim çatie të re",
                "Riparim dhe mirëmbajtje",
                "Izolim i çatisë",
                "Vendosje tjegullash ose materialesh",
                "Sisteme kullimi (ulluqe)",
                "Kontroll dhe përforcim strukturor",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-3 bg-white p-4 rounded-xl border"
                >
                  <CheckCircle2 className="h-5 w-5 mt-1" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHEN */}
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid lg:grid-cols-2 gap-10">
            <div>
              <h2 className="text-3xl font-bold">
                Kur ke nevojë për çati?
              </h2>

              <p className="mt-6 text-lg text-slate-700">
                Problemet me çatinë mund të shkaktojnë dëme serioze në
                strukturën e objektit, prandaj është e rëndësishme të
                ndërhyhet në kohë.
              </p>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl">
              {[
                "Rrjedhje uji",
                "Dëmtime nga moti",
                "Materiale të vjetruara",
                "Ndërtim i ri",
                "Nevojë për izolim më të mirë",
              ].map((item) => (
                <div key={item} className="flex gap-3 mt-3">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHY NDERTIMNET */}
        <section className="border-y">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold">
              Pse të përdorësh Ndertimnet?
            </h2>

            <div className="grid md:grid-cols-3 gap-6 mt-10">
              {[
                "Një kërkesë për projektin tënd",
                "Krahaso ofertat që merr",
                "Ti vendos nëse do të vazhdosh",
              ].map((item) => (
                <div key={item} className="p-6 bg-slate-50 rounded-xl">
                  <ShieldCheck className="h-6 w-6 mb-2" />
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* INTERNAL LINKS */}
        <section className="max-w-7xl mx-auto px-6 py-16">
          <h3 className="font-semibold mb-4">Shërbime të tjera</h3>

          <div className="flex flex-wrap gap-4">
            {[
              ["/ndertime", "Ndërtim shtëpie dhe objektesh"],
              ["/fasada", "Fasadë dhe izolim"],
              ["/renovime", "Renovim shtëpie dhe banese"],
              ["/ndertim/prishtine", "Kompani ndërtimi në Prishtinë"],
              ["/ndertim/durres", "Kompani ndërtimi në Durrës"],
            ].map(([path, label]) => (
              <Link key={path} to={path} className="text-blue-700 underline hover:text-blue-900">
                {label}
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-slate-50 border-t">
          <div className="max-w-5xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold flex items-center gap-2">
              <HelpCircle className="h-6 w-6" />
              Pyetje të shpeshta
            </h2>

            <div className="mt-10 space-y-6">
              <div>
                <h3 className="font-semibold">
                  Sa kushton një çati?
                </h3>
                <p className="text-slate-600">
                  Çmimi ndikohet nga sipërfaqja, pjerrësia, lloji i mbulesës, gjendja e konstruksionit, izolimi, ulluqet dhe qasja për punë. Kërko që oferta të dallojë materialet, punën, skelat dhe largimin e mbetjeve.
                </p>
              </div>

              <div>
                <h3 className="font-semibold">
                  A duhet të ndërroj gjithë çatinë nëse ka rrjedhje?
                </h3>
                <p className="text-slate-600">
                  Jo domosdoshmërisht. Përshkruaj vendin e rrjedhjes dhe kërko vlerësim profesional nëse mjafton riparimi lokal ose nevojiten punime më të gjera.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold">
              Gati për të ndërtuar ose riparuar çatinë?
            </h2>

            <div className="mt-6 flex gap-4">
              <Link
                to="/nis-projektin"
                className="inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                Fillo projektin falas
              </Link>
            </div>
          </div>
        </section>

      </main>
    </>
  );
}
