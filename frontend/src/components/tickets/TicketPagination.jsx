const pageSizes = [10, 20, 50, 100];

export function TicketPagination({
  pagination,
  onPageChange,
  onLimitChange,
}) {
  if (!pagination) return null;

  const { page, limit, total, totalPages } = pagination;
  const visiblePages = Math.max(totalPages, 1);
  const firstItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = total === 0 ? 0 : Math.min(page * limit, total);
  const options = pageSizes.includes(limit)
    ? pageSizes
    : [...pageSizes, limit].sort((first, second) => first - second);

  return (
    <nav
      aria-label="Ticket pages"
      className="flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between"
    >
      <p aria-live="polite">
        Showing {firstItem}–{lastItem} of {total} {total === 1 ? 'ticket' : 'tickets'}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-xs sm:text-sm" htmlFor="ticket-page-size">
          Per page
          <select
            className="min-h-9 rounded-lg border border-line bg-white px-2 text-sm text-ink focus-visible:outline"
            id="ticket-page-size"
            onChange={(event) => onLimitChange(Number(event.target.value))}
            value={limit}
          >
            {options.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
        <span aria-live="polite" className="px-1 text-xs sm:text-sm">
          Page {page} of {visiblePages}
        </span>
        <button
          aria-label="Previous page"
          className="min-h-9 rounded-lg border border-line bg-white px-3 text-sm font-medium hover:bg-slate-50 focus-visible:outline disabled:cursor-not-allowed disabled:opacity-45"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          Previous
        </button>
        <button
          aria-label="Next page"
          className="min-h-9 rounded-lg border border-line bg-white px-3 text-sm font-medium hover:bg-slate-50 focus-visible:outline disabled:cursor-not-allowed disabled:opacity-45"
          disabled={totalPages === 0 || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          Next
        </button>
      </div>
    </nav>
  );
}
