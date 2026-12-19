import { LifeBuoy } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 sm:px-6 sm:py-10">
      <Link
        aria-label="ResolveHub home"
        className="mx-auto flex items-center gap-3 rounded-xl focus-visible:outline"
        to="/dashboard"
      >
        <span className="grid size-10 place-items-center rounded-xl bg-brand-700 text-white shadow-sm">
          <LifeBuoy aria-hidden="true" size={23} strokeWidth={1.8} />
        </span>
        <span className="text-xl font-bold tracking-tight text-ink">
          Resolve<span className="text-brand-700">Hub</span>
        </span>
      </Link>
      <main className="flex flex-1 items-center justify-center py-8">
        <Outlet />
      </main>
      <p className="text-center text-xs text-slate-400">
        Incident management, made clear.
      </p>
    </div>
  );
}
