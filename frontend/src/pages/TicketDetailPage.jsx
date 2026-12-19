import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  PencilLine,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { ConfirmDeleteDialog } from '../components/tickets/ConfirmDeleteDialog.jsx';
import { TicketFeedback } from '../components/tickets/TicketFeedback.jsx';
import { TicketPriorityBadge } from '../components/tickets/TicketPriorityBadge.jsx';
import { TicketStatusBadge } from '../components/tickets/TicketStatusBadge.jsx';
import { useTicket } from '../hooks/useTicket.js';
import { deleteTicket } from '../services/tickets.js';
import { getTicketErrorMessage } from '../utils/ticketErrors.js';
import { getTicketListReturnTo } from '../utils/ticketNavigation.js';

function formatTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function TicketDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { ticket, isLoading, error, errorStatus, retry } = useTicket(id);
  const [ticketToDelete, setTicketToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setDeleting] = useState(false);
  const deleteLock = useRef(false);
  const returnTo = getTicketListReturnTo(location.state?.from);

  const closeDeleteDialog = useCallback(() => {
    if (isDeleting) return;
    setTicketToDelete(null);
    setDeleteError('');
  }, [isDeleting]);

  const handleDelete = useCallback(async () => {
    if (!ticketToDelete || deleteLock.current) return;

    deleteLock.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteTicket(ticketToDelete._id);
      toast.success('Ticket deleted.');
      navigate(returnTo, { replace: true });
    } catch (requestError) {
      const message = getTicketErrorMessage(requestError, 'delete');
      if (message) setDeleteError(message);
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }, [navigate, returnTo, ticketToDelete]);

  if (isLoading) {
    return <TicketFeedback kind="loading" />;
  }
  if (error || !ticket) {
    const unavailable = errorStatus === 400 || errorStatus === 404;
    return (
      <section className="mx-auto max-w-3xl space-y-4">
        <TicketFeedback
          kind="error"
          message={error || 'Ticket not found or unavailable.'}
          onRetry={retry}
          showRetry={!unavailable}
          title={unavailable ? 'Ticket not found or unavailable' : 'Ticket could not be loaded'}
        />
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800 focus-visible:outline"
          to={returnTo}
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to tickets
        </Link>
      </section>
    );
  }

  const createdAt = formatTimestamp(ticket.createdAt);
  const updatedAt = formatTimestamp(ticket.updatedAt);

  return (
    <section aria-labelledby="ticket-detail-title" className="mx-auto max-w-4xl space-y-6">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700 focus-visible:outline"
        to={returnTo}
      >
        <ArrowLeft aria-hidden="true" size={17} />
        Back to tickets
      </Link>

      <article className="card-surface overflow-hidden">
        <header className="border-b border-line px-5 py-5 sm:px-8 sm:py-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-brand-700">Ticket details</p>
              <h2 className="mt-1 break-words text-2xl font-bold tracking-tight text-ink" id="ticket-detail-title">
                {ticket.title}
              </h2>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <TicketPriorityBadge priority={ticket.priority} />
                <TicketStatusBadge status={ticket.status} />
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link
                className="button-primary min-h-10 px-3 py-2"
                state={location.state}
                to={`/tickets/${ticket._id}/edit`}
              >
                <PencilLine aria-hidden="true" size={16} />
                Edit
              </Link>
              <button
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline"
                onClick={() => {
                  setDeleteError('');
                  setTicketToDelete(ticket);
                }}
                type="button"
              >
                <Trash2 aria-hidden="true" size={16} />
                Delete
              </button>
            </div>
          </div>
        </header>

        <div className="space-y-6 px-5 py-6 sm:px-8 sm:py-8">
          <section aria-labelledby="ticket-description-title">
            <h3 className="text-sm font-semibold text-slate-700" id="ticket-description-title">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
              {ticket.description}
            </p>
          </section>

          <dl className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <CalendarDays aria-hidden="true" className="mt-0.5 text-slate-400" size={18} />
              <div>
                <dt className="text-xs font-medium text-slate-500">Created</dt>
                <dd className="mt-1 text-sm text-ink">
                  <time dateTime={ticket.createdAt}>{createdAt}</time>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock3 aria-hidden="true" className="mt-0.5 text-slate-400" size={18} />
              <div>
                <dt className="text-xs font-medium text-slate-500">Last updated</dt>
                <dd className="mt-1 text-sm text-ink">
                  <time dateTime={ticket.updatedAt}>{updatedAt}</time>
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </article>

      <ConfirmDeleteDialog
        error={deleteError}
        isDeleting={isDeleting}
        onCancel={closeDeleteDialog}
        onConfirm={handleDelete}
        ticket={ticketToDelete}
      />
    </section>
  );
}
