import { useEffect, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import {
  DEFAULT_TICKET_VALUES,
  getChangedTicketFields,
  normalizeTicketValues,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  validateTicketValues,
} from '../../utils/ticketValidation.js';

const editableFields = ['title', 'description', 'priority', 'status'];

function getInitialValues(ticket) {
  if (!ticket) return { ...DEFAULT_TICKET_VALUES };

  return {
    title: ticket.title ?? '',
    description: ticket.description ?? '',
    priority: ticket.priority ?? DEFAULT_TICKET_VALUES.priority,
    status: ticket.status ?? DEFAULT_TICKET_VALUES.status,
  };
}

function TicketTextField({
  error,
  id,
  label,
  maxLength,
  onChange,
  value,
}) {
  const errorId = `${id}-error`;
  const count = value.trim().length;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      {id === 'ticket-description' ? (
        <textarea
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          className={`min-h-40 w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm text-ink focus:outline-none focus:ring-4 focus:ring-brand-100 ${
            error ? 'border-red-400 focus:border-red-500' : 'border-line focus:border-brand-500'
          }`}
          id={id}
          onChange={(event) => onChange(event.target.value)}
          required
          value={value}
        />
      ) : (
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-4 focus:ring-brand-100 ${
            error ? 'border-red-400 focus:border-red-500' : 'border-line focus:border-brand-500'
          }`}
          id={id}
          onChange={(event) => onChange(event.target.value)}
          required
          value={value}
        />
      )}
      <div className="mt-1 flex items-start justify-between gap-3">
        {error ? (
          <p className="text-sm text-red-700" id={errorId}>{error}</p>
        ) : <span />}
        <p aria-live="polite" className="ml-auto shrink-0 text-xs text-slate-400">
          {count}/{maxLength}
        </p>
      </div>
    </div>
  );
}

export function TicketForm({
  initialTicket,
  mode = 'create',
  serverErrors = {},
  isSubmitting = false,
  onCancel,
  onSubmit,
}) {
  const location = useLocation();
  const startingValues = getInitialValues(initialTicket);
  const [originalValues] = useState(() => normalizeTicketValues(startingValues));
  const [values, setValues] = useState(startingValues);
  const [validationErrors, setValidationErrors] = useState({});
  const [clearedServerErrors, setClearedServerErrors] = useState({});
  const [submitNotice, setSubmitNotice] = useState('');
  const submissionLock = useRef(false);
  const normalizedValues = normalizeTicketValues(values);
  const hasChanges = editableFields.some(
    (field) => normalizedValues[field] !== originalValues[field],
  );
  const isDirty = hasChanges || (
    mode === 'create'
    && (values.title.length > 0 || values.description.length > 0)
  );

  useEffect(() => {
    if (!isDirty) return undefined;

    function warnBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }

    function guardInternalLinks(event) {
      const link = event.target.closest?.('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;

      const destination = new URL(link.href, window.location.href);
      if (
        destination.origin !== window.location.origin
        || (
          destination.pathname === location.pathname
          && destination.search === location.search
          && destination.hash === location.hash
        )
      ) {
        return;
      }

      if (!window.confirm('Discard your unsaved ticket changes?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener('beforeunload', warnBeforeUnload);
    document.addEventListener('click', guardInternalLinks, true);
    return () => {
      window.removeEventListener('beforeunload', warnBeforeUnload);
      document.removeEventListener('click', guardInternalLinks, true);
    };
  }, [isDirty, location.hash, location.pathname, location.search]);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setValidationErrors((current) => ({ ...current, [field]: undefined }));
    setClearedServerErrors((current) => ({ ...current, [field]: true }));
    setSubmitNotice('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submissionLock.current || isSubmitting) return;

    const errors = validateTicketValues(values);
    setValidationErrors(errors);
    setSubmitNotice('');
    if (Object.keys(errors).length > 0) return;

    const payload = mode === 'edit'
      ? getChangedTicketFields(values, originalValues)
      : normalizedValues;
    if (Object.keys(payload).length === 0) {
      setSubmitNotice('There are no ticket changes to save.');
      return;
    }

    setClearedServerErrors({});
    submissionLock.current = true;
    try {
      await onSubmit(payload);
    } finally {
      submissionLock.current = false;
    }
  }

  function handleCancel() {
    if (isDirty && !window.confirm('Discard your unsaved ticket changes?')) {
      return;
    }
    onCancel();
  }

  const getFieldError = (field) => validationErrors[field]
    || (!clearedServerErrors[field] ? serverErrors[field] : '');

  return (
    <form className="card-surface space-y-5 p-5 sm:p-7" noValidate onSubmit={handleSubmit}>
      {submitNotice && (
        <p aria-live="polite" className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800" role="status">
          {submitNotice}
        </p>
      )}
      <TicketTextField
        error={getFieldError('title')}
        id="ticket-title"
        label="Title"
        maxLength={120}
        onChange={(value) => updateField('title', value)}
        value={values.title}
      />
      <TicketTextField
        error={getFieldError('description')}
        id="ticket-description"
        label="Description"
        maxLength={5000}
        onChange={(value) => updateField('description', value)}
        value={values.description}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="ticket-priority">
            Priority
          </label>
          <select
            aria-describedby={getFieldError('priority') ? 'ticket-priority-error' : undefined}
            aria-invalid={Boolean(getFieldError('priority'))}
            className="min-h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            id="ticket-priority"
            onChange={(event) => updateField('priority', event.target.value)}
            value={values.priority}
          >
            {TICKET_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
          {getFieldError('priority') && (
            <p className="mt-1.5 text-sm text-red-700" id="ticket-priority-error">
              {getFieldError('priority')}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="ticket-status">
            Status
          </label>
          <select
            aria-describedby={getFieldError('status') ? 'ticket-status-error' : undefined}
            aria-invalid={Boolean(getFieldError('status'))}
            className="min-h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            id="ticket-status"
            onChange={(event) => updateField('status', event.target.value)}
            value={values.status}
          >
            {TICKET_STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          {getFieldError('status') && (
            <p className="mt-1.5 text-sm text-red-700" id="ticket-status-error">
              {getFieldError('status')}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <button
          className="min-h-11 rounded-xl border border-line px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline"
          disabled={isSubmitting}
          onClick={handleCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="button-primary min-h-11 disabled:cursor-wait disabled:opacity-70"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting && (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
          )}
          {isSubmitting
            ? (mode === 'edit' ? 'Saving changes…' : 'Creating ticket…')
            : (mode === 'edit' ? 'Save changes' : 'Create ticket')}
        </button>
      </div>
    </form>
  );
}
