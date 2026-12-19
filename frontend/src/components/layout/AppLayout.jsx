import { LifeBuoy, ShieldCheck } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { useAppContext } from '../../hooks/useAppContext.js';
import { Header } from './Header.jsx';
import { PrimaryNav } from './PrimaryNav.jsx';

export function AppLayout() {
  const { isMobileNavigationOpen, closeMobileNavigation } = useAppContext();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      {isMobileNavigationOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 cursor-default bg-slate-950/35 md:hidden"
          onClick={closeMobileNavigation}
          type="button"
        />
      )}

      <aside
        aria-label="Application sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-white transition-transform duration-200 md:translate-x-0 ${
          isMobileNavigationOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        id="primary-navigation"
      >
        <Link
          aria-label="ResolveHub home"
          className="flex h-[72px] items-center gap-3 border-b border-line px-6"
          onClick={closeMobileNavigation}
          to="/dashboard"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-brand-700 text-white shadow-sm">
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

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Workspace
          </p>
          <PrimaryNav />

          <div className="mt-8 rounded-xl border border-brand-100 bg-brand-50 p-4">
            <div className="mb-2 flex items-center gap-2 text-brand-800">
              <ShieldCheck aria-hidden="true" size={17} />
              <p className="text-xs font-semibold">Foundation preview</p>
            </div>
            <p className="text-xs leading-5 text-slate-600">
              Authentication and ticket workflows will arrive in later phases.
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

      <div className="min-h-screen md:pl-[264px]">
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
