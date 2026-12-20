import { LifeBuoy, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAppContext } from '../../hooks/useAppContext.js';
import { Header } from './Header.jsx';
import { PrimaryNav } from './PrimaryNav.jsx';

export function AppLayout() {
  const {
    closeMobileNavigation,
    isMobileNavigationOpen,
    restoreMobileMenuFocus,
    shouldRestoreMenuFocus,
  } = useAppContext();
  const [isDesktopViewport, setDesktopViewport] = useState(
    () => window.matchMedia?.('(min-width: 768px)').matches ?? false,
  );
  const sidebarRef = useRef(null);
  const isMobileDrawerOpen = isMobileNavigationOpen && !isDesktopViewport;

  useEffect(() => {
    if (!window.matchMedia) return undefined;

    const desktopQuery = window.matchMedia('(min-width: 768px)');
    const handleViewportChange = (event) => {
      setDesktopViewport(event.matches);
      if (event.matches) {
        closeMobileNavigation({ restoreFocus: false });
      } else {
        closeMobileNavigation();
      }
    };

    desktopQuery.addEventListener('change', handleViewportChange);
    return () => desktopQuery.removeEventListener('change', handleViewportChange);
  }, [closeMobileNavigation]);

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const firstFocusable = sidebarRef.current?.querySelector(
      'a[href], button:not([disabled])',
    );
    firstFocusable?.focus();
  }, [isMobileDrawerOpen]);

  useEffect(() => {
    if (!isMobileDrawerOpen && shouldRestoreMenuFocus) {
      restoreMobileMenuFocus();
    }
  }, [isMobileDrawerOpen, restoreMobileMenuFocus, shouldRestoreMenuFocus]);

  useEffect(() => () => {
    closeMobileNavigation({ restoreFocus: false });
  }, [closeMobileNavigation]);

  function handleSidebarKeyDown(event) {
    if (!isMobileDrawerOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMobileNavigation();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusableElements = Array.from(
      sidebarRef.current.querySelectorAll('a[href], button:not([disabled])'),
    );
    if (focusableElements.length === 0) {
      event.preventDefault();
      sidebarRef.current.focus();
      return;
    }

    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];
    const focusIsOutsideDrawer = !sidebarRef.current.contains(document.activeElement);
    if (focusIsOutsideDrawer || (event.shiftKey && document.activeElement === firstFocusable)) {
      event.preventDefault();
      lastFocusable.focus();
    } else if (!event.shiftKey && document.activeElement === lastFocusable) {
      event.preventDefault();
      firstFocusable.focus();
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        aria-hidden={isMobileDrawerOpen}
        className="skip-link"
        href="#main-content"
        inert={isMobileDrawerOpen}
      >
        Skip to content
      </a>

      {isMobileDrawerOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 cursor-default bg-slate-950/35 md:hidden"
          data-mobile-navigation-backdrop
          onClick={() => closeMobileNavigation()}
        />
      )}

      <aside
        aria-hidden={!isDesktopViewport && !isMobileNavigationOpen}
        aria-label="Application sidebar"
        aria-modal={isMobileDrawerOpen ? 'true' : undefined}
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-white transition-transform duration-200 md:translate-x-0 ${
          isMobileNavigationOpen
            ? 'visible translate-x-0'
            : 'invisible -translate-x-full md:visible'
        }`}
        id="primary-navigation"
        inert={!isDesktopViewport && !isMobileNavigationOpen}
        onKeyDown={handleSidebarKeyDown}
        ref={sidebarRef}
        role={isMobileDrawerOpen ? 'dialog' : undefined}
        tabIndex="-1"
      >
        <div className="flex h-[72px] items-center justify-between border-b border-line px-6">
          <Link
            aria-label="ResolveHub home"
            className="flex min-w-0 items-center gap-3"
            onClick={() => closeMobileNavigation()}
            to="/dashboard"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white shadow-sm">
              <LifeBuoy aria-hidden="true" size={23} strokeWidth={1.8} />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold tracking-tight text-ink">
                Resolve<span className="text-brand-700">Hub</span>
              </span>
              <span className="block text-[11px] font-medium tracking-wide text-slate-400">
                INCIDENT MANAGEMENT
              </span>
            </span>
          </Link>
          <button
            aria-label="Close navigation"
            className="icon-button ml-2 md:hidden"
            onClick={() => closeMobileNavigation()}
            type="button"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Workspace
          </p>
          <PrimaryNav />

          <div className="mt-8 rounded-xl border border-brand-100 bg-brand-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-brand-800">
              <ShieldCheck aria-hidden="true" size={17} />
              <p className="text-xs font-semibold">Your account is protected</p>
            </div>
            <p className="text-xs leading-5 text-slate-600">
              Sign-in is required to access your incident workspace.
            </p>
          </div>
        </div>

        <div className="border-t border-line p-4">
          <div className="rounded-xl bg-slate-50 px-3 py-3">
            <p className="text-xs font-semibold text-slate-700">Need a hand?</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              ResolveHub support resources will be available here.
            </p>
          </div>
        </div>
      </aside>

      <div
        className="min-h-screen md:pl-[264px]"
        inert={isMobileDrawerOpen}
      >
        <Header />
        <main
          className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10"
          id="main-content"
          tabIndex="-1"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
