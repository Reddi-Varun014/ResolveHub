import { useCallback, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { ConfirmDeleteDialog } from '../components/tickets/ConfirmDeleteDialog.jsx';
import { TicketFeedback } from '../components/tickets/TicketFeedback.jsx';
import { TicketFilters } from '../components/tickets/TicketFilters.jsx';
import { TicketListView } from '../components/tickets/TicketListView.jsx';
import { TicketPagination } from '../components/tickets/TicketPagination.jsx';
import { deleteTicket } from '../services/tickets.js';
import { getTicketErrorMessage } from '../utils/ticketErrors.js';
import { useTicketList } from '../hooks/useTicketList.js';

export default function TicketsPage() {
  const {
    query,
    searchDraft,
    setSearchDraft,
    tickets,
    pagination,
    isLoading,
    error,
    retry,
    refresh,
    setStatus,
    setPriority,
    setSort,
    setLimit,
    setPage,
    clearFilters,
    hasActiveFilters,
  } = useTicketList();
  const [ticketToDelete, setTicketToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setDeleting] = useState(false);
  const deleteLock = useRef(false);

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
      setTicketToDelete(null);
      toast.success('Ticket deleted.');
      refresh();
    } catch (requestError) {
      const message = getTicketErrorMessage(requestError, 'delete');
      if (message) setDeleteError(message);
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }, [refresh, ticketToDelete]);

  function openDeleteDialog(ticket) {
    setDeleteError('');
    setTicketToDelete(ticket);
  }

  return (
    <section aria-labelledby="tickets-title" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-sm font-semibold text-brand-700">Incident tracking</p>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]" id="tickets-title">
            Tickets
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Create, find, and follow up on incidents from one organized workspace.
          </p>
        </div>
        <Link className="button-primary w-fit" to="/tickets/new">
          <Plus aria-hidden="true" size={17} />
          New ticket
        </Link>
      </div>

      <TicketFilters
        hasActiveFilters={hasActiveFilters}
        onClear={clearFilters}
        onPriorityChange={setPriority}
        onSearchChange={setSearchDraft}
        onSortChange={setSort}
        onStatusChange={setStatus}
        query={query}
        searchDraft={searchDraft}
      />

      {isLoading ? (
        <TicketFeedback kind="loading" />
      ) : error ? (
        <TicketFeedback kind="error" message={error} onRetry={retry} />
      ) : pagination?.total === 0 ? (
        <div className="space-y-4">
          <TicketFeedback
            kind={hasActiveFilters ? 'no-results' : 'empty'}
            onClear={clearFilters}
          />
          <TicketPagination
            onLimitChange={setLimit}
            onPageChange={setPage}
            pagination={pagination}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <TicketListView onDelete={openDeleteDialog} tickets={tickets} />
          <TicketPagination
            onLimitChange={setLimit}
            onPageChange={setPage}
            pagination={pagination}
          />
        </div>
      )}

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
