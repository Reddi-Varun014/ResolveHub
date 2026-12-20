import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { TicketForm } from '../components/tickets/TicketForm.jsx';
import { createTicket } from '../services/tickets.js';
import {
  getTicketErrorMessage,
  getTicketFieldErrors,
} from '../utils/ticketErrors.js';

export default function NewTicketPage() {
  const navigate = useNavigate();
  const [isSubmitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const submissionLock = useRef(false);

  async function handleCreate(payload) {
    if (submissionLock.current) return;

    submissionLock.current = true;
    setSubmitting(true);
    setServerErrors({});
    setRequestError('');
    try {
      return await createTicket(payload);
    } catch (error) {
      const fieldErrors = getTicketFieldErrors(error);
      setServerErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        const message = getTicketErrorMessage(error, 'create');
        setRequestError(message);
        if (message) toast.error(message);
      }
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  function handleCreateSuccess(ticket) {
    toast.success('Ticket created.');
    navigate(`/tickets/${ticket._id}`, {
      replace: true,
      state: { from: '/tickets' },
    });
  }

  return (
    <section aria-labelledby="new-ticket-title" className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700 focus-visible:outline"
          to="/tickets"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to tickets
        </Link>
        <p className="mb-1.5 text-sm font-semibold text-brand-700">Incident tracking</p>
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]" id="new-ticket-title">
          New ticket
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Capture the details your support team needs to investigate an incident.
        </p>
      </div>

      {requestError && (
        <p aria-live="assertive" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {requestError}
        </p>
      )}
      <TicketForm
        isSubmitting={isSubmitting}
        onCancel={() => navigate('/tickets')}
        onSubmit={handleCreate}
        onSuccess={handleCreateSuccess}
        serverErrors={serverErrors}
      />
    </section>
  );
}
