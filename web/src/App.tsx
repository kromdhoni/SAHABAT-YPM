import { Navigate, Route, Routes } from "react-router-dom";
import { ScrollToTop } from "./components/Layout";
import HomePage from "./pages/HomePage";
import ReportPage from "./pages/ReportPage";
import TrackPage from "./pages/TrackPage";
import EducationPage from "./pages/EducationPage";
import { AboutPage, HelpPage, PrivacyPage } from "./pages/InfoPages";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ReportDetailPage from "./pages/ReportDetailPage";
import SettingsPage from "./pages/SettingsPage";
import StatisticsPage from "./pages/StatisticsPage";

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/lapor" element={<ReportPage />} />
        <Route path="/cek-laporan" element={<TrackPage />} />
        <Route path="/edukasi" element={<EducationPage />} />
        <Route path="/tentang" element={<AboutPage />} />
        <Route path="/privasi" element={<PrivacyPage />} />
        <Route path="/bantuan" element={<HelpPage />} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/admin/laporan/:id" element={<ReportDetailPage />} />
        <Route path="/admin/pengaturan" element={<SettingsPage />} />
        <Route path="/admin/statistik" element={<StatisticsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
