import { AlertCircle, Inbox, LoaderCircle, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';

export function TicketFeedback({
  kind,
  message,
  title,
  showRetry = true,
  onRetry,
  onClear,
}) {
  if (kind === 'loading') {
    return (
      <div className="card-surface flex min-h-56 items-center justify-center gap-3 text-sm font-medium text-slate-600" role="status">
        <LoaderCircle aria-hidden="true" className="animate-spin text-brand-700" size={20} />
        Loading tickets…
      </div>
    );
  }

  if (kind === 'error') {
    return (
      <div className="card-surface flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center" role="alert">
        <AlertCircle aria-hidden="true" className="text-red-600" size={28} />
        <h2 className="mt-3 text-base font-semibold text-ink">
          {title ?? 'Tickets could not be loaded'}
        </h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">{message}</p>
        {showRetry && (
          <button className="button-primary mt-5" onClick={onRetry} type="button">
            Try again
          </button>
        )}
      </div>
    );
  }

  const isFiltered = kind === 'no-results';
  return (
    <div className="card-surface flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
      {isFiltered
        ? <SearchX aria-hidden="true" className="text-slate-400" size={30} />
        : <Inbox aria-hidden="true" className="text-slate-400" size={30} />}
      <h2 className="mt-3 text-base font-semibold text-ink">
        {isFiltered ? 'No matching tickets' : 'No tickets yet'}
      </h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
        {isFiltered
          ? 'Try changing your search or filters.'
          : 'Create a ticket to start tracking an incident.'}
      </p>
      {isFiltered ? (
        <button className="button-primary mt-5" onClick={onClear} type="button">
          Clear filters
        </button>
      ) : (
        <Link className="button-primary mt-5" to="/tickets/new">
          Create a ticket
        </Link>
      )}
    </div>
  );
}
