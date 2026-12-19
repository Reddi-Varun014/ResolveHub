import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthStatusScreen } from '../components/auth/AuthStatusScreen.jsx';
import { useAuth } from '../hooks/useAuth.js';

export function ProtectedRoute() {
  const { status, retrySession } = useAuth();
  const location = useLocation();

  if (status === 'loading' || status === 'unavailable') {
    return <AuthStatusScreen onRetry={retrySession} status={status} />;
  }
  if (status === 'unauthenticated') {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  return <Outlet />;
}
