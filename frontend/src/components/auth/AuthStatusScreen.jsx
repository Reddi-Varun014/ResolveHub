import { AlertCircle, LoaderCircle } from 'lucide-react';

export function AuthStatusScreen({ status, onRetry }) {
  if (status === 'loading') {
    return (
      <main
        aria-live="polite"
        className="grid min-h-screen place-items-center bg-canvas px-5"
        role="status"
      >
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <LoaderCircle aria-hidden="true" className="animate-spin text-brand-700" size={20} />
          Verifying your session…
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-5 py-10">
      <section
        aria-labelledby="session-unavailable-title"
        className="card-surface w-full max-w-md p-7 text-center sm:p-9"
      >
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-amber-50 text-amber-700">
          <AlertCircle aria-hidden="true" size={23} />
        </span>
        <h1 className="mt-4 text-xl font-bold text-ink" id="session-unavailable-title">
          Unable to verify your session
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          ResolveHub could not connect to the account service. Check your connection and retry.
        </p>
        <button className="button-primary mt-6 w-full" onClick={onRetry} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
