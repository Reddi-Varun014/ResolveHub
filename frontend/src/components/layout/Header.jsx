import { Bell, Menu, Plus, Search, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAppContext } from '../../hooks/useAppContext.js';
import { pageTitles } from '../../utils/navigation.js';

function getTitle(pathname) {
  return pageTitles[pathname]
    || (pathname.startsWith('/tickets/') ? 'Ticket workspace' : 'ResolveHub');
}

export function Header() {
  const location = useLocation();
  const {
    isMobileNavigationOpen,
    openMobileNavigation,
    closeMobileNavigation,
  } = useAppContext();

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
      </div>
    </header>
  );
}
