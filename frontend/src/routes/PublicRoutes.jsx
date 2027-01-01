// src/routes/PublicRoutes.jsx

import { Navigate, Route, useParams } from "react-router-dom";
import { isIOSApp } from "../platform/iosAccess";
import PricingPage from "../pages/PricingPage";
import AboutPage from "../pages/about";
import StartProject from "../pages/jobrequests/StartProject";
import ContactPage from "../pages/ContactPage";
import HeroAdvertisementPage from "../pages/HeroAdvertisementPage";
import PerditesimDetailPage from "../pages/PerditesimDetailPage";
import PerditesimePage from "../pages/PerditesimePage";
import PublicLayout from "../components/layout/PublicLayout";

import Login from "../auth/Login";
import RegisterChoice from "../auth/RegisterChoice";
import RegisterCompany from "../auth/RegisterCompany";
import RegisterCustomer from "../auth/RegisterCustomer";
import RegisterSuccess from "../auth/RegisterSuccess";
import VerifyEmail from "../auth/VerifyEmail";
import AuthRedirect from "../auth/AuthRedirect";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import PublicOnlyRoute from "../auth/PublicOnlyRoute";

/* ================= CITY SEO ================= */
import Diaspora from "../pages/seo/Diaspora";
import NdertimPrishtine from "../pages/seo/NdertimPrishtine";
import NdertimTirane from "../pages/seo/NdertimTirane";
import NdertimPrizren from "../pages/seo/NdertimPrizren";
import NdertimMitrovice from "../pages/seo/NdertimMitrovice";
import NdertimDurres from "../pages/seo/NdertimDurres";
import NdertimVlore from "../pages/seo/NdertimVlore";

/* ================= SERVICE SEO ================= */
import RenovimKuzhine from "../pages/seo/services/RenovimKuzhine";
import RenovimBanjo from "../pages/seo/services/RenovimBanjo";
import Renovime from "../pages/seo/services/Renovime";
import Ndertime from "../pages/seo/services/Ndertime";
import Elektricist from "../pages/seo/services/Elektricist";
import Lyerje from "../pages/seo/services/Lyerje";
import Fasada from "../pages/seo/services/Fasada";
import Cati from "../pages/seo/services/Cati";
import Pllakashtrues from "../pages/seo/services/Pllakashtrues";
import Dysheme from "../pages/seo/services/Dysheme";

function LegacyUpdateRedirect() {
  const { slug } = useParams();

  return <Navigate to={`/perditesime/${slug}`} replace />;
}

export default function PublicRoutes() {
  return (
    <>
      {/* ================= PUBLIC LAYOUT ================= */}
      <Route element={<PublicLayout />}>

        {/* CORE */}
        <Route path="/" element={<AuthRedirect />} />
        <Route path="/pricing" element={isIOSApp() ? <Navigate to="/" replace /> : <PricingPage />} />
        {isIOSApp() && <Route path="/pricing/*" element={<Navigate to="/" replace />} />}
        <Route path="/about" element={<AboutPage />} />
        <Route path="/diaspora" element={<Diaspora />} />
        <Route path="/nis-projektin" element={<StartProject />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/reklama/:slug" element={<HeroAdvertisementPage />} />
        <Route path="/perditesime" element={<PerditesimePage />} />
        <Route path="/perditesime/:slug" element={<PerditesimDetailPage />} />
        <Route path="/updates" element={<Navigate to="/perditesime" replace />} />
        <Route path="/updates/:slug" element={<LegacyUpdateRedirect />} />

        {/* ================= CITY PAGES ================= */}
        <Route path="/ndertim/prishtine" element={<NdertimPrishtine />} />
        <Route path="/ndertim/tirane" element={<NdertimTirane />} />
        <Route path="/ndertim/prizren" element={<NdertimPrizren />} />
        <Route path="/ndertim/mitrovice" element={<NdertimMitrovice />} />
        <Route path="/ndertim/durres" element={<NdertimDurres />} />
        <Route path="/ndertim/vlore" element={<NdertimVlore />} />

        {/* ================= SERVICE PAGES ================= */}

        {/* PRIMARY (HUB + CORE) */}
        <Route path="/ndertime" element={<Ndertime />} />
        <Route path="/renovime" element={<Renovime />} />

        {/* HIGH INTENT */}
        <Route path="/renovim-banjo" element={<RenovimBanjo />} />
        <Route path="/renovim-kuzhine" element={<RenovimKuzhine />} />

        {/* PROFESSIONS */}
        <Route path="/elektricist" element={<Elektricist />} />
        <Route path="/lyerje" element={<Lyerje />} />
        <Route path="/pllakashtrues" element={<Pllakashtrues />} />

        {/* STRUCTURE */}
        <Route path="/fasada" element={<Fasada />} />
        <Route path="/cati" element={<Cati />} />
        <Route path="/dysheme" element={<Dysheme />} />

      </Route>

      {/* ================= AUTH (NO LAYOUT) ================= */}

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />

      <Route path="/register" element={isIOSApp() ? <Navigate to="/register/customer" replace /> : <RegisterChoice />} />
      <Route path="/register/company" element={isIOSApp() ? <Navigate to="/login" replace /> : <RegisterCompany />} />
      {isIOSApp() && <Route path="/register/company/*" element={<Navigate to="/login" replace />} />}
      <Route path="/register/customer" element={<RegisterCustomer />} />
      <Route path="/register/success" element={<RegisterSuccess />} />

      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />

    </>
  );
}
