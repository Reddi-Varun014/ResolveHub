import { Search, X } from 'lucide-react';
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../../utils/ticketValidation.js';

const fieldClass = 'min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100';

export function TicketFilters({
  query,
  searchDraft,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onSortChange,
  onClear,
  hasActiveFilters,
}) {
  return (
    <section aria-label="Ticket filters" className="card-surface p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,2fr)_repeat(3,minmax(140px,1fr))_auto]">
        <div className="relative">
          <label className="sr-only" htmlFor="ticket-search">Search tickets</label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            autoComplete="off"
            className={`${fieldClass} pl-10`}
            id="ticket-search"
            maxLength={100}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search title or description"
            type="search"
            value={searchDraft}
          />
        </div>

        <div>
          <label className="sr-only" htmlFor="ticket-status-filter">Filter by status</label>
          <select
            className={fieldClass}
            id="ticket-status-filter"
            onChange={(event) => onStatusChange(event.target.value)}
            value={query.status}
          >
            <option value="">All statuses</option>
            {TICKET_STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="sr-only" htmlFor="ticket-priority-filter">Filter by priority</label>
          <select
            className={fieldClass}
            id="ticket-priority-filter"
            onChange={(event) => onPriorityChange(event.target.value)}
            value={query.priority}
          >
            <option value="">All priorities</option>
            {TICKET_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="sr-only" htmlFor="ticket-sort">Sort tickets</label>
          <select
            className={fieldClass}
            id="ticket-sort"
            onChange={(event) => onSortChange(event.target.value)}
            value={query.sort}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-ink focus-visible:outline disabled:invisible"
          disabled={!hasActiveFilters}
          onClick={onClear}
          type="button"
        >
          <X aria-hidden="true" size={16} />
          Clear
        </button>
      </div>
    </section>
  );
}
