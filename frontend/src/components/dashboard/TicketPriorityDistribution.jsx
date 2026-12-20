const priorities = [
  { label: 'Critical', color: 'bg-red-700' },
  { label: 'High', color: 'bg-orange-600' },
  { label: 'Medium', color: 'bg-blue-800' },
  { label: 'Low', color: 'bg-slate-600' },
];

function formatPercentage(count, total) {
  if (total === 0) return '0%';
  return `${Number(((count / total) * 100).toFixed(1))}%`;
}

export function TicketPriorityDistribution({ stats }) {
  return (
    <section aria-labelledby="priority-distribution-title" className="card-surface p-5 sm:p-6">
      <div>
        <h3 className="text-base font-semibold text-ink" id="priority-distribution-title">
          Ticket priority
        </h3>
        <p className="mt-1 text-sm text-slate-500">Distribution by urgency</p>
      </div>

      <ul aria-label="Ticket priority counts and percentages" className="mt-6 space-y-5">
        {priorities.map(({ label, color }) => {
          const count = stats.byPriority[label];
          const percentage = stats.total === 0 ? 0 : (count / stats.total) * 100;
          return (
            <li key={label}>
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-slate-700">{label}</span>
                <span className="shrink-0 tabular-nums text-slate-500">
                  {count}
                  <span className="ml-2 text-slate-400">
                    {formatPercentage(count, stats.total)}
                  </span>
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2.5 overflow-hidden rounded-full bg-slate-100"
              >
                <span
                  className={`block h-full rounded-full ${color}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {stats.total === 0 && (
        <p className="mt-5 text-sm text-slate-500">
          No tickets yet. Priority breakdown will appear when tickets are created.
        </p>
      )}
    </section>
  );
}
