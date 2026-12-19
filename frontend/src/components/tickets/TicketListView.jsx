import { CalendarDays, Eye, PencilLine, Trash2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { TicketPriorityBadge } from './TicketPriorityBadge.jsx';
import { TicketStatusBadge } from './TicketStatusBadge.jsx';

function formatCreatedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(date);
}

function TicketActions({ ticket, onDelete, from }) {
  return (
    <div className="flex items-center gap-1">
      <Link
        aria-label={`View ${ticket.title}`}
        className="icon-button size-9"
        state={{ from }}
        to={`/tickets/${ticket._id}`}
        title="View ticket"
      >
        <Eye aria-hidden="true" size={17} />
      </Link>
      <Link
        aria-label={`Edit ${ticket.title}`}
        className="icon-button size-9"
        state={{ from }}
        to={`/tickets/${ticket._id}/edit`}
        title="Edit ticket"
      >
        <PencilLine aria-hidden="true" size={17} />
      </Link>
      <button
        aria-label={`Delete ${ticket.title}`}
        className="icon-button size-9 text-red-600 hover:text-red-700"
        onClick={() => onDelete(ticket)}
        title="Delete ticket"
        type="button"
      >
        <Trash2 aria-hidden="true" size={17} />
      </button>
    </div>
  );
}

export function TicketListView({ tickets, onDelete }) {
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;

  return (
    <>
      <div className="card-surface hidden overflow-hidden xl:block">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-line bg-slate-50/80">
            <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3.5" scope="col">Ticket</th>
              <th className="px-4 py-3.5" scope="col">Priority</th>
              <th className="px-4 py-3.5" scope="col">Status</th>
              <th className="px-4 py-3.5" scope="col">Created</th>
              <th className="px-4 py-3.5 text-right" scope="col">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tickets.map((ticket) => (
              <tr className="hover:bg-slate-50/60" key={ticket._id}>
                <th className="max-w-[360px] px-5 py-4 text-left font-medium" scope="row">
                  <Link
                    className="block truncate text-sm font-semibold text-ink hover:text-brand-700 focus-visible:outline"
                    state={{ from }}
                    to={`/tickets/${ticket._id}`}
                  >
                    {ticket.title}
                  </Link>
                  <p className="mt-1 truncate text-xs font-normal text-slate-500">
                    {ticket.description}
                  </p>
                </th>
                <td className="px-4 py-4">
                  <TicketPriorityBadge priority={ticket.priority} />
                </td>
                <td className="px-4 py-4">
                  <TicketStatusBadge status={ticket.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                  {formatCreatedAt(ticket.createdAt)}
                </td>
                <td className="px-4 py-4">
                  <div className="flex justify-end">
                    <TicketActions onDelete={onDelete} ticket={ticket} from={from} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label="Tickets" className="space-y-3 xl:hidden">
        {tickets.map((ticket) => (
          <li className="card-surface p-4 sm:p-5" key={ticket._id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  className="break-words text-sm font-semibold text-ink hover:text-brand-700 focus-visible:outline sm:text-base"
                  state={{ from }}
                  to={`/tickets/${ticket._id}`}
                >
                  {ticket.title}
                </Link>
                <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-500 sm:text-sm">
                  {ticket.description}
                </p>
              </div>
              <TicketActions from={from} onDelete={onDelete} ticket={ticket} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <TicketPriorityBadge priority={ticket.priority} />
              <TicketStatusBadge status={ticket.status} />
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-500">
                <CalendarDays aria-hidden="true" size={14} />
                {formatCreatedAt(ticket.createdAt)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
