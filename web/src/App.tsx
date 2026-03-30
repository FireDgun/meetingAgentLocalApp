import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth, AuthProvider } from "@/hooks/useAuth";
import Login from "@/pages/Login";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Dashboard from "@/pages/Dashboard";
import MeetingDetail from "@/pages/MeetingDetail";
import Team from "@/pages/Team";
import Settings from "@/pages/Settings";
import OrgSettings from "@/pages/OrgSettings";
import AdminDashboard from "@/pages/AdminDashboard";
import Templates from "@/pages/Templates";
import Privacy from "@/pages/Privacy";
import NotFound from "@/pages/NotFound";
import Layout from "@/components/Layout";
import CookieConsent from "@/components/CookieConsent";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-base">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }
  return user ? <>{children}</> : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="meetings/:id" element={<MeetingDetail />} />
          <Route path="team" element={<Team />} />
          <Route path="settings" element={<Settings />} />
          <Route path="templates" element={<Templates />} />
          <Route path="org/:orgId" element={<OrgSettings />} />
          <Route path="org/:orgId/admin" element={<AdminDashboard />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <CookieConsent />
    </AuthProvider>
  );
}
