import { Bell, LoaderCircle, LogOut, Menu, Plus, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useAppContext } from '../../hooks/useAppContext.js';
import { pageTitles } from '../../utils/navigation.js';

function getTitle(pathname) {
  return pageTitles[pathname]
    || (pathname.startsWith('/tickets/') ? 'Ticket workspace' : 'ResolveHub');
}

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    isMobileNavigationOpen,
    openMobileNavigation,
    closeMobileNavigation,
  } = useAppContext();
  const [isLoggingOut, setLoggingOut] = useState(false);
  const logoutLock = useRef(false);

  async function handleLogout() {
    if (logoutLock.current) return;

    logoutLock.current = true;
    setLoggingOut(true);
    try {
      const signedOut = await logout();
      if (signedOut) {
        toast.success('You have signed out.');
        navigate('/login', { replace: true });
      }
    } catch {
      toast.error(
        'Could not confirm sign out. Your session may still be active; please try again.',
      );
    } finally {
      logoutLock.current = false;
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur md:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          aria-controls="primary-navigation"
          aria-expanded={isMobileNavigationOpen}
          aria-label={isMobileNavigationOpen ? 'Close navigation' : 'Open navigation'}
          className="icon-button md:hidden"
          onClick={isMobileNavigationOpen ? closeMobileNavigation : openMobileNavigation}
          type="button"
        >
          {isMobileNavigationOpen
            ? <X aria-hidden="true" size={20} />
            : <Menu aria-hidden="true" size={20} />}
        </button>
        <div className="min-w-0">
          <p className="hidden text-xs font-medium text-slate-400 sm:block">
            Incident workspace
          </p>
          <h1 className="truncate text-base font-semibold tracking-tight text-ink sm:text-lg">
            {getTitle(location.pathname)}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          aria-label="Search is available in the ticket management phase"
          className="icon-button hidden sm:inline-flex"
          disabled
          title="Search arrives in Phase 7"
          type="button"
        >
          <Search aria-hidden="true" size={18} />
        </button>
        <button
          aria-label="Notifications are not available yet"
          className="icon-button hidden sm:inline-flex"
          disabled
          title="Notifications are not available yet"
          type="button"
        >
          <Bell aria-hidden="true" size={18} />
        </button>
        {user ? (
          <>
            <span className="max-w-20 truncate text-xs font-medium text-slate-600 sm:max-w-32 sm:text-sm">
              {user.name}
            </span>
            <Link
              className="button-primary hidden sm:inline-flex"
              to="/tickets/new"
            >
              <Plus aria-hidden="true" size={17} />
              <span>New ticket</span>
            </Link>
            <Link
              aria-label="Create a new ticket"
              className="icon-button text-brand-700 sm:hidden"
              to="/tickets/new"
              title="New ticket"
            >
              <Plus aria-hidden="true" size={20} />
            </Link>
            <button
              aria-label={`Sign out${user.name ? `, ${user.name}` : ''}`}
              aria-busy={isLoggingOut}
              className="icon-button gap-2 px-2.5"
              disabled={isLoggingOut}
              onClick={handleLogout}
              title="Sign out"
              type="button"
            >
              {isLoggingOut
                ? <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
                : <LogOut aria-hidden="true" size={18} />}
              <span className="sr-only sm:not-sr-only">Sign out</span>
            </button>
          </>
        ) : (
          <Link className="button-primary" to="/login">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
