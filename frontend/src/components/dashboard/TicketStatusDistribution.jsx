const statuses = [
  { label: 'Open', color: '#1e40af', swatch: 'bg-blue-800' },
  { label: 'In Progress', color: '#92400e', swatch: 'bg-amber-800' },
  { label: 'Resolved', color: '#065f46', swatch: 'bg-emerald-800' },
  { label: 'Closed', color: '#334155', swatch: 'bg-slate-700' },
];

const radius = 37;
const circumference = 2 * Math.PI * radius;

function formatPercentage(count, total) {
  if (total === 0) return '0%';
  return `${Number(((count / total) * 100).toFixed(1))}%`;
}

export function TicketStatusDistribution({ stats }) {
  let offset = 0;

  return (
    <section aria-labelledby="status-distribution-title" className="card-surface p-5 sm:p-6">
      <div>
        <h3 className="text-base font-semibold text-ink" id="status-distribution-title">
          Ticket status
        </h3>
        <p className="mt-1 text-sm text-slate-500">Distribution by current status</p>
      </div>

      <div className="mt-5 grid items-center gap-5 sm:grid-cols-[minmax(150px,0.8fr)_1fr]">
        <div className="mx-auto w-full max-w-48">
          <svg
            aria-hidden="true"
            className="block h-auto w-full"
            focusable="false"
            viewBox="0 0 100 100"
          >
            <circle
              cx="50"
              cy="50"
              fill="none"
              r={radius}
              stroke="#e7ebf2"
              strokeWidth="12"
            />
            {stats.total > 0 && statuses.map(({ label, color }) => {
              const count = stats.byStatus[label];
              if (count === 0) return null;

              const segment = (count / stats.total) * circumference;
              const segmentOffset = offset;
              offset += segment;

              return (
                <circle
                  key={label}
                  cx="50"
                  cy="50"
                  fill="none"
                  r={radius}
                  stroke={color}
                  strokeDasharray={`${segment} ${circumference}`}
                  strokeDashoffset={-segmentOffset}
                  strokeWidth="12"
                  transform="rotate(-90 50 50)"
                />
              );
            })}
          </svg>
          <p className="sr-only">
            {stats.total === 0
              ? 'No tickets yet.'
              : `Status distribution for ${stats.total} tickets.`}
          </p>
        </div>

        <ul aria-label="Ticket status counts and percentages" className="space-y-3">
          {statuses.map(({ label, swatch }) => {
            const count = stats.byStatus[label];
            return (
              <li className="flex items-center justify-between gap-3" key={label}>
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${swatch}`} />
                  <span className="truncate text-sm font-medium text-slate-700">{label}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-slate-600">
                  {count}
                  <span className="ml-2 text-slate-400">
                    {formatPercentage(count, stats.total)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {stats.total === 0 && (
        <p className="mt-4 text-center text-sm text-slate-500">
          No tickets yet. Status breakdown will appear when tickets are created.
        </p>
      )}
    </section>
  );
}
