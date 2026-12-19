import { useEffect, useRef } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';

export function ConfirmDeleteDialog({
  ticket,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}) {
  const cancelButtonRef = useRef(null);
  const deleteButtonRef = useRef(null);

  useEffect(() => {
    if (!ticket) return undefined;

    const previousFocus = document.activeElement;
    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!isDeleting) onCancel();
      }
      if (event.key !== 'Tab') return;

      const buttons = [cancelButtonRef.current, deleteButtonRef.current]
        .filter((button) => button && !button.disabled);
      if (buttons.length === 0) return;

      const firstButton = buttons[0];
      const lastButton = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [ticket, isDeleting, onCancel]);

  if (!ticket) return null;

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/45 p-4">
      <section
        aria-describedby="delete-ticket-description"
        aria-labelledby="delete-ticket-title"
        aria-modal="true"
        className="card-surface w-full max-w-md p-6 shadow-xl"
        role="alertdialog"
        tabIndex="-1"
      >
        <span className="grid size-11 place-items-center rounded-xl bg-red-50 text-red-700">
          <Trash2 aria-hidden="true" size={21} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-ink" id="delete-ticket-title">
          Delete this ticket?
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600" id="delete-ticket-description">
          <span className="font-semibold text-ink">{ticket.title}</span>
          {' '}will be permanently deleted. This action cannot be undone.
        </p>
        {error && (
          <p aria-live="assertive" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            className="min-h-10 rounded-xl border border-line px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline disabled:opacity-60"
            disabled={isDeleting}
            onClick={onCancel}
            ref={cancelButtonRef}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline disabled:cursor-wait disabled:opacity-70"
            disabled={isDeleting}
            onClick={onConfirm}
            ref={deleteButtonRef}
            type="button"
          >
            {isDeleting && (
              <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
            )}
            {isDeleting ? 'Deleting…' : 'Delete ticket'}
          </button>
        </div>
      </section>
    </div>
  );
}
