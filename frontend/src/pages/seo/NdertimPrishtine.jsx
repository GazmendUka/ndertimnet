// src/pages/seo/NdertimPrishtine.jsx

import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";

export default function NdertimPrishtine() {
  return (
    <>
      {/* ================= SEO ================= */}
      <Helmet>
        <meta name="robots" content="index, follow" />

        <title>Kompani ndërtimi në Prishtinë | Kërko oferta | Ndertimnet</title>

        <meta
          name="description"
          content="Kërkoni kompani ndërtimi në Prishtinë për renovim banese, ndërtim shtëpie ose izolim fasade? Përshkruani projektin dhe krahasoni ofertat që merrni në Ndertimnet."
        />

        <link
          rel="canonical"
          href="https://ndertimnet.com/ndertim/prishtine"
        />

        {/* Open Graph */}
        <meta property="og:title" content="Kompani ndërtimi në Prishtinë | Kërko oferta | Ndertimnet" />
        <meta
          property="og:description"
          content="Kërkoni kompani ndërtimi në Prishtinë për renovim banese, ndërtim shtëpie ose izolim fasade? Përshkruani projektin dhe krahasoni ofertat që merrni në Ndertimnet."
        />
        <meta
          property="og:url"
          content="https://ndertimnet.com/ndertim/prishtine"
        />
      </Helmet>

      {/* ================= PAGE ================= */}
      <div className="max-w-5xl mx-auto px-6 py-20">

        {/* HERO */}
        <h1 className="text-4xl md:text-5xl font-bold mb-6">
          Gjeni kompani ndërtimi në Prishtinë
        </h1>

        <p className="text-lg text-gray-600 mb-8 max-w-2xl">
          Po planifikoni renovim banese, ndërtim shtëpie ose izolim fasade në Prishtinë? Paraqiteni kërkesën në Ndertimnet. Kompanitë që interesohen për projektin mund të dërgojnë oferta, të cilat i krahasoni para se të vendosni.
        </p>

        {/* CTA */}
        <Link
          to="/nis-projektin"
          className="inline-block bg-slate-900 text-white px-8 py-4 rounded-xl font-semibold hover:bg-slate-800 transition"
        >
          Fillo projektin falas
        </Link>
        <p className="mt-3 text-sm text-gray-600">
          Publikimi është falas gjatë ofertës hyrëse. Çmimi dhe zbritja shfaqen para dërgimit.
          {" "}Ofertat varen nga interesi i kompanive.
        </p>


        {/* ================= CONTENT ================= */}
        <div className="mt-16 space-y-6 text-gray-700">

          {/* SECTION 1 */}
          <h2 className="text-2xl font-semibold">Si të kërkoni një ofertë ndërtimi në Prishtinë?</h2>
          <p>Për renovim në një apartament, përmendni katin, ashensorin, qasjen për materiale, orarin e mundshëm të punës dhe mënyrën e largimit të mbetjeve. Për ndërtim shtëpie, shënoni sipërfaqen, fazën e projektit dhe nëse kërkoni konstruksion apo punime të plota.</p>
          <p>Në ofertë kërkoni ndarje të punës, materialeve, transportit dhe mbetjeve. Nëse jetoni në banesë gjatë renovimit, tregoni cilat dhoma duhet të mbeten funksionale.</p>
          <Link to="/nis-projektin" className="inline-block rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800">
            Fillo kërkesën për ofertë
          </Link>

          {/* SECTION 2 */}
          <h2 className="text-2xl font-semibold">
            Çfarë punimesh mund të kërkoni në Prishtinë?
          </h2>

          <ul className="list-disc pl-6 space-y-2">
            <li>Ndërtim shtëpish dhe vilash moderne</li>
            <li>Renovim i plotë i banesave</li>
            <li>Fasada dhe izolim termik</li>
            <li>Instalime elektrike dhe hidraulike</li>
            <li>Projekte afariste dhe objekte komerciale</li>
          </ul>

          {/* SECTION 3 */}
          <h2 className="text-2xl font-semibold">Si funksionon Ndertimnet?</h2>
          <ol className="list-decimal pl-6 space-y-2">
            <li>Përshkruani projektin dhe zgjidhni qytetin përkatës.</li>
            <li>Krijoni llogarinë ose kyçuni, plotësoni të dhënat dhe dërgojeni kërkesën për shqyrtim.</li>
            <li>Kompanitë e interesuara mund t'ju dërgojnë oferta. Krahasoni punimet, çmimet dhe kushtet; ju vendosni si të vazhdoni.</li>
          </ol>

          {/* SECTION 4 */}
          <h2 className="text-2xl font-semibold">
            Zonat kryesore në Prishtinë
          </h2>

          <p>
            Nëse projekti ndodhet në një nga këto zona ose në rrethinë, përmendni vendndodhjen në përshkrim. Disponueshmëria e kompanive varet nga projekti.
          </p>

          <ul className="list-disc pl-6 space-y-2">
            <li>Ulpiana</li>
            <li>Dardania</li>
            <li>Arbëria (Dragodan)</li>
            <li>Bregu i Diellit</li>
            <li>Mati 1</li>
          </ul>

          {/* SECTION 5 */}
          <h2 className="text-2xl font-semibold">
            Pse të përdorni Ndertimnet?
          </h2>

          <ul className="list-disc pl-6 space-y-2">
            <li>Paraqiteni projektin në një kërkesë të vetme.</li>
            <li>Krahasoni ofertat që merrni, përfshirë materialet, punën dhe afatin.</li>
            <li>Vendosni vetë nëse dhe me cilën kompani dëshironi të vazhdoni.</li>
          </ul>

          {/* INTERNAL LINKS */}
          <div className="pt-8 border-t">

            <h3 className="font-semibold mb-3">
              Shërbime të tjera
            </h3>

            <div className="flex flex-wrap gap-4 text-sm">

              <Link to="/renovime" className="text-orange-700 underline hover:text-orange-900">
                Renovime
              </Link>

              <Link to="/elektricist" className="text-orange-700 underline hover:text-orange-900">
                Elektricist
              </Link>

              <Link to="/renovim-banjo" className="text-orange-700 underline hover:text-orange-900">
                Renovim i banjos
              </Link>
              <Link to="/cati" className="text-orange-700 underline hover:text-orange-900">
                Ndërtim dhe riparim çatie
              </Link>

              <Link to="/fasada" className="text-orange-700 underline hover:text-orange-900">
                Fasadë dhe izolim
              </Link>


            </div>

          </div>

        </div>

        {/* FINAL CTA */}
        <div className="mt-16 text-center">
          <Link
            to="/nis-projektin"
            className="inline-block bg-slate-900 text-white px-8 py-4 rounded-xl text-lg font-semibold hover:bg-slate-800"
          >
            Fillo projektin falas
          </Link>
        </div>

      </div>
    </>
  );
}
