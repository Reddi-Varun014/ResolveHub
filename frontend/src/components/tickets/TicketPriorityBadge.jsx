const priorityStyles = {
  Low: 'bg-slate-100 text-slate-700 ring-slate-200',
  Medium: 'bg-blue-50 text-blue-800 ring-blue-200',
  High: 'bg-orange-50 text-orange-800 ring-orange-200',
  Critical: 'bg-red-50 text-red-800 ring-red-200',
};

export function TicketPriorityBadge({ priority }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${priorityStyles[priority] ?? priorityStyles.Medium}`}>
      {priority}
    </span>
  );
}
