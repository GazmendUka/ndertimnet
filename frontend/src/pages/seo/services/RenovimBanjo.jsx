// src/pages/seo/services/RenovimBanjo.jsx

import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import {
  Bath,
  CheckCircle2,
  ShieldCheck,
  HelpCircle,
} from "lucide-react";

export default function RenovimBanjo() {
  return (
    <>
      <Helmet>
        <html lang="sq" />

        <title>Renovim banjo në Kosovë dhe Shqipëri | Oferta | Ndertimnet</title>

        <meta
          name="description"
          content="Planifikon renovim banjoje, pllaka, instalime apo hidroizolim? Përshkruaj projektin në Ndertimnet dhe krahaso ofertat që merr."
        />

        <meta
          name="keywords"
          content="renovim banjo, banjo moderne, pllaka banjo, hidraulik banjo, instalime banjo"
        />

        <meta name="robots" content="index, follow" />

        <link rel="canonical" href="https://ndertimnet.com/renovim-banjo" />
      </Helmet>

      <main className="bg-white text-slate-900">

        {/* HERO */}
        <section className="border-b bg-slate-50">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Bath className="h-4 w-4" />
                Renovim profesional banjo
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight">
                Renovo banjon: krahaso oferta për punimet
              </h1>

              <p className="mt-6 text-lg text-slate-600">
                Po mendon të rinovosh banjon nga fillimi apo të ndërrosh vetëm pllakat dhe pajisjet? Përshkruaj projektin në Ndertimnet dhe krahaso ofertat e kompanive të interesuara në Kosovë e Shqipëri.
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
            Shëno sipërfaqen e banjos, çfarë duhet të hiqet, nëse ndryshon pozicioni i dushit ose lavamanit dhe çfarë pajisjesh e materialesh do të përfshihen. Jep afatin e dëshiruar dhe nëse banja duhet të mbetet në përdorim.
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
            Çfarë përfshin renovimi i banjos?
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-700">
            Renovimi i banjos përfshin transformimin e plotë ose të pjesshëm
            të hapësirës. Ky proces mund të përfshijë pllaka të reja,
            instalime hidraulike, ndriçim dhe elemente sanitare.
          </p>

          <p className="mt-6 text-lg leading-8 text-slate-700">
            Një banjo moderne duhet të jetë funksionale, higjienike dhe
            estetikisht e këndshme.
          </p>
        </section>

        {/* INCLUDES */}
        <section className="bg-slate-50 border-y">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold">
              Çfarë përfshin zakonisht renovimi
            </h2>

            <div className="mt-10 grid md:grid-cols-2 gap-6">
              {[
                "Prishje dhe përgatitje",
                "Punime hidraulike",
                "Instalime elektrike",
                "Hidroizolim",
                "Vendosje pllakash",
                "Montim pajisjesh sanitare",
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
                Kur duhet të renovosh banjon?
              </h2>

              <p className="mt-6 text-lg text-slate-700">
                Renovimi i banjos është i nevojshëm kur hapësira është e
                vjetëruar, ka probleme me lagështinë ose nuk është më funksionale.
              </p>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl">
              {[
                "Lagështirë dhe myk",
                "Pllaka të dëmtuara",
                "Instalime të vjetra",
                "Dëshirë për stil modern",
                "Rritje e vlerës së pronës",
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
              ["/renovime", "Renovim shtëpie dhe banese"],
              ["/pllakashtrues", "Vendosje pllakash"],
              ["/elektricist", "Instalime elektrike"],
              ["/dysheme", "Dysheme dhe parket"],
              ["/ndertim/prishtine", "Kompani ndërtimi në Prishtinë"],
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
                  Sa kushton renovimi i banjos?
                </h3>
                <p className="text-slate-600">
                  Çmimi varet nga sipërfaqja, prishja, hidroizolimi, instalimet hidraulike e elektrike, pllakat dhe pajisjet sanitare. Kërko ofertë të ndarë për punën, materialet, largimin e mbetjeve dhe përfundimet.
                </p>
              </div>

              <div>
                <h3 className="font-semibold">
                  A duhet të porosis pajisjet sanitare përpara ofertës?
                </h3>
                <p className="text-slate-600">
                  Jo patjetër. Trego preferencat dhe nëse dëshiron që kompania t’i furnizojë. Kjo ndihmon të krahasosh ofertat me të njëjtën listë punimesh.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <h2 className="text-3xl font-bold">
              Gati për të renovuar banjon?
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
