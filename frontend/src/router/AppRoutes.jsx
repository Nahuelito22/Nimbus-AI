import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toolsFor } from '../utils/roles';
import LandingPage from '../pages/LandingPage';
import DashboardPage from '../pages/DashboardPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import AdminPage from '../pages/AdminPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import VerifyEmailPage from '../pages/VerifyEmailPage';
import MeteorologistDashboard from '../pages/MeteorologistDashboard';
import DataPage from '../pages/DataPage';
import TermsPage from '../pages/TermsPage';
import PrivacyPage from '../pages/PrivacyPage';
import ContactPage from '../pages/ContactPage';

function AppRoutes() {
  const { user } = useAuth();

  // Todos entran al mismo tablero; las herramientas de cada rol están en el menú.
  const home = <Navigate to="/dashboard" replace />;
  const allowed = toolsFor(user).map((tool) => tool.path);
  const toolRoute = (path, page) => (
    <Route path={path} element={allowed.includes(path) ? page : <Navigate to={user ? '/dashboard' : '/login'} replace />} />
  );

  return (
    <Routes>
      {/* Landing page for unauthenticated users, redirect for authenticated */}
      <Route path="/" element={user ? home : <LandingPage />} />

      {/* Rutas de autenticación */}
      <Route path="/register" element={!user ? <RegisterPage /> : home} />
      <Route path="/login" element={!user ? <LoginPage /> : home} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/recuperar" element={<ForgotPasswordPage />} />
      <Route path="/restablecer" element={<ResetPasswordPage />} />

      {/* Rutas públicas de información */}
      <Route path="/datos" element={<DataPage />} />
      <Route path="/data-scientist-dashboard" element={<Navigate to="/datos" replace />} />
      <Route path="/terminos" element={<TermsPage />} />
      <Route path="/privacidad" element={<PrivacyPage />} />
      <Route path="/contacto" element={<ContactPage />} />

      {/* Rutas protegidas por rol */}
      {toolRoute('/admin', <AdminPage />)}
      {toolRoute('/meteorologist-dashboard', <MeteorologistDashboard />)}
      <Route
        path="/dashboard"
        element={user ? <DashboardPage /> : <Navigate to="/login" />}
      />
      
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default AppRoutes;
