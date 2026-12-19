import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthStatusScreen } from '../components/auth/AuthStatusScreen.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getSafeInternalDestination } from '../utils/authRedirect.js';

export function GuestOnlyRoute() {
  const { status, retrySession } = useAuth();
  const location = useLocation();

  if (status === 'loading' || status === 'unavailable') {
    return <AuthStatusScreen onRetry={retrySession} status={status} />;
  }
  if (status === 'authenticated') {
    return (
      <Navigate
        replace
        to={getSafeInternalDestination(location.state?.from)}
      />
    );
  }

  return <Outlet />;
}
