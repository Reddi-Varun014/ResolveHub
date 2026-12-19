const statusStyles = {
  Open: 'bg-blue-50 text-blue-800 ring-blue-200',
  'In Progress': 'bg-amber-50 text-amber-800 ring-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export function TicketStatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status] ?? statusStyles.Closed}`}>
      {status}
    </span>
  );
}
