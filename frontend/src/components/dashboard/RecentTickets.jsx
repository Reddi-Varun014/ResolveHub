import { ArrowRight, Inbox, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TicketPriorityBadge } from '../tickets/TicketPriorityBadge.jsx';
import { TicketStatusBadge } from '../tickets/TicketStatusBadge.jsx';

function formatCreatedDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export function RecentTickets({
  tickets,
  isLoading,
  isRefreshing,
  error,
  isStale,
  onRetry,
}) {
  return (
    <section aria-labelledby="recent-tickets-title" className="card-surface overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h3 className="text-base font-semibold text-ink" id="recent-tickets-title">
            Recent tickets
          </h3>
          <p className="mt-1 text-sm text-slate-500">Your latest incident activity</p>
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800 focus-visible:outline"
          to="/tickets"
        >
          View all tickets
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>

      {isLoading && !tickets && (
        <div className="flex min-h-40 items-center justify-center gap-2 px-5 text-sm text-slate-500" role="status">
          <LoaderCircle aria-hidden="true" className="text-brand-700" size={18} />
          Loading recent tickets…
        </div>
      )}

      {isRefreshing && (
        <p className="px-5 pt-4 text-sm text-slate-500" role="status">
          Refreshing recent tickets…
        </p>
      )}

      {error && (
        <div className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 p-4 sm:mx-6" role="alert">
          <p className="text-sm font-medium text-red-800">
            {isStale && tickets
              ? 'Recent tickets could not be refreshed. Showing previously loaded data.'
              : 'Recent tickets could not be loaded.'}
          </p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            className="mt-3 min-h-10 rounded-lg px-2 text-sm font-semibold text-red-800 underline underline-offset-2 focus-visible:outline"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && tickets?.length === 0 && !error && (
        <div className="flex flex-col items-center px-5 py-10 text-center">
          <Inbox aria-hidden="true" className="text-slate-400" size={28} />
          <p className="mt-3 text-sm font-semibold text-ink">No tickets yet</p>
          <p className="mt-1 text-sm text-slate-500">Create a ticket to start tracking an incident.</p>
          <Link className="button-primary mt-4" to="/tickets/new">New ticket</Link>
        </div>
      )}

      {tickets?.length > 0 && (
        <>
          {isStale && !error && (
            <p className="px-5 pt-4 text-sm text-slate-500" role="status">
              Showing previously loaded tickets while refreshing.
            </p>
          )}
          <ul className="divide-y divide-line">
            {tickets.map((ticket) => (
              <li
                className="flex min-w-0 flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                key={ticket._id}
              >
                <div className="min-w-0">
                  <Link
                    className="inline-block max-w-full truncate text-sm font-semibold text-ink hover:text-brand-700 focus-visible:outline"
                    to={`/tickets/${encodeURIComponent(ticket._id)}`}
                  >
                    {ticket.title}
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <TicketPriorityBadge priority={ticket.priority} />
                    <TicketStatusBadge status={ticket.status} />
                    <time
                      className="text-xs text-slate-500"
                      dateTime={ticket.createdAt}
                    >
                      Created {formatCreatedDate(ticket.createdAt)}
                    </time>
                  </div>
                </div>
                <Link
                  aria-label={`View ${ticket.title}`}
                  className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-lg px-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline sm:self-auto"
                  to={`/tickets/${encodeURIComponent(ticket._id)}`}
                >
                  View
                  <ArrowRight aria-hidden="true" size={15} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
