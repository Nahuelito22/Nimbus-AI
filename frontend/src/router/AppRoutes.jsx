import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toolsFor } from '../utils/roles';
import LandingPage from '../pages/LandingPage';

// Cada página se descarga recién al entrar: mapas y gráficos pesan más que todo el resto
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const AccountPage = lazy(() => import('../pages/AccountPage'));
const AdminPage = lazy(() => import('../pages/AdminPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('../pages/VerifyEmailPage'));
const MeteorologistDashboard = lazy(() => import('../pages/MeteorologistDashboard'));
const DataPage = lazy(() => import('../pages/DataPage'));
const TermsPage = lazy(() => import('../pages/TermsPage'));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));

const TITLES = {
  '/register': 'Crear cuenta',
  '/login': 'Iniciar sesión',
  '/verify-email': 'Verificar tu cuenta',
  '/recuperar': 'Recuperar tu contraseña',
  '/restablecer': 'Elegir otra contraseña',
  '/datos': 'Datos abiertos',
  '/terminos': 'Términos',
  '/privacidad': 'Privacidad',
  '/contacto': 'Contacto',
  '/admin': 'Administración',
  '/meteorologist-dashboard': 'Meteorología',
  '/dashboard': 'Tablero',
  '/cuenta': 'Mi cuenta',
};

function AppRoutes() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = TITLES[pathname] ? `${TITLES[pathname]} · Nimbus` : 'Nimbus · Granizo en Mendoza';
    window.scrollTo(0, 0);
  }, [pathname]);

  // Todos entran al mismo tablero; las herramientas de cada rol están en el menú.
  const home = <Navigate to="/dashboard" replace />;
  const allowed = toolsFor(user).map((tool) => tool.path);
  const toolRoute = (path, page) => (
    <Route path={path} element={allowed.includes(path) ? page : <Navigate to={user ? '/dashboard' : '/login'} replace />} />
  );

  return (
    <Suspense fallback={<p role="status" className="min-h-[60vh] flex items-center justify-center text-gray-600 dark:text-gray-300">Cargando…</p>}>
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
      <Route path="/cuenta" element={user ? <AccountPage /> : <Navigate to="/login" replace />} />
      {toolRoute('/admin', <AdminPage />)}
      {toolRoute('/meteorologist-dashboard', <MeteorologistDashboard />)}
      <Route
        path="/dashboard"
        element={user ? <DashboardPage /> : <Navigate to="/login" />}
      />
      
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    </Suspense>
  );
}

export default AppRoutes;
