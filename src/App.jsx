import { useI18n } from './i18n/useI18n.js';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import AppLayout from './layouts/AppLayout.jsx';
import FaqPage from './pages/FaqPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import FavoritesPage from './pages/FavoritesPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ErrorPage from './pages/ErrorPage.jsx';
import Loading from './components/Loading.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { AuthProvider } from './auth.jsx';
import { hasRole, useAuth } from './auth-context.js';
import AdminPage from './pages/AdminPage.jsx';
function ProtectedRoute({ children }) {
  const { t } = useI18n();
  const { user, profileUnavailable, loading, unavailable, retry } = useAuth();
  if (loading) return <Loading fullPage>{t('auth.checkingProfile')}</Loading>;
  if (unavailable || profileUnavailable) return <ErrorPage code={503} retry={retry} />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
function RoleRequired({ role, children }) {
  const { user } = useAuth();
  return hasRole(user, role) ? children : <Navigate to="/403" replace />;
}
function ProfileRequired({ children }) {
  const { profile } = useAuth();
  return profile ? children : <Navigate to="/profile/setup" replace />;
}
export default function App() {
  return <ErrorBoundary><AuthProvider><Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/legal" element={<LegalPage />} />
    <Route element={<ProtectedRoute><AppLayout><Outlet /></AppLayout></ProtectedRoute>}>
    <Route path="/" element={<ProfileRequired><CatalogPage /></ProfileRequired>} />
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/favorites" element={<ProfileRequired><FavoritesPage /></ProfileRequired>} />
    <Route path="/profile/setup" element={<ProfilePage />} />
    <Route path="/faq" element={<FaqPage />} />
    <Route path="/admin" element={<RoleRequired role="Admin"><AdminPage /></RoleRequired>} />
    </Route>
    <Route path="/403" element={<ErrorPage code={403} />} />
    <Route path="/500" element={<ErrorPage code={500} retry={() => window.location.reload()} />} />
    <Route path="*" element={<ErrorPage />} />
  </Routes></AuthProvider></ErrorBoundary>;
}
