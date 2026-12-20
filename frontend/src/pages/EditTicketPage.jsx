import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { TicketFeedback } from '../components/tickets/TicketFeedback.jsx';
import { TicketForm } from '../components/tickets/TicketForm.jsx';
import { useTicket } from '../hooks/useTicket.js';
import { updateTicket } from '../services/tickets.js';
import {
  getTicketErrorMessage,
  getTicketFieldErrors,
} from '../utils/ticketErrors.js';
import { getTicketListReturnTo } from '../utils/ticketNavigation.js';

export default function EditTicketPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { ticket, isLoading, error, errorStatus, retry } = useTicket(id);
  const [isSubmitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const submissionLock = useRef(false);
  const returnTo = getTicketListReturnTo(location.state?.from);

  async function handleUpdate(payload) {
    if (submissionLock.current) return;

    submissionLock.current = true;
    setSubmitting(true);
    setServerErrors({});
    setRequestError('');
    try {
      return await updateTicket(id, payload);
    } catch (requestError) {
      const fieldErrors = getTicketFieldErrors(requestError);
      setServerErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        const message = getTicketErrorMessage(requestError, 'update');
        setRequestError(message);
        if (message) toast.error(message);
      }
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  function handleUpdateSuccess(updatedTicket) {
    toast.success('Ticket updated.');
    navigate(`/tickets/${updatedTicket._id}`, {
      replace: true,
      state: { from: returnTo },
    });
  }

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

  return (
    <section aria-labelledby="edit-ticket-title" className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700 focus-visible:outline"
          state={{ from: returnTo }}
          to={`/tickets/${ticket._id}`}
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to ticket
        </Link>
        <p className="mb-1.5 text-sm font-semibold text-brand-700">Incident tracking</p>
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]" id="edit-ticket-title">
          Edit ticket
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Update the incident as investigation and resolution progress.
        </p>
      </div>

      {requestError && (
        <p aria-live="assertive" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {requestError}
        </p>
      )}
      <TicketForm
        initialTicket={ticket}
        isSubmitting={isSubmitting}
        key={ticket._id}
        mode="edit"
        onCancel={() => navigate(`/tickets/${ticket._id}`, {
          state: { from: returnTo },
        })}
        onSubmit={handleUpdate}
        onSuccess={handleUpdateSuccess}
        serverErrors={serverErrors}
      />
    </section>
  );
}
