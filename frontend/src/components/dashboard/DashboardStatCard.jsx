import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function DashboardStatCard({ label, value, to, icon: Icon, tone }) {
  return (
    <Link
      aria-label={`${label}: ${value}. View matching tickets.`}
      className="card-surface group flex min-w-0 items-center gap-4 p-4 transition-shadow hover:shadow-md sm:p-5"
      to={to}
    >
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon aria-hidden="true" size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block whitespace-normal break-words text-sm font-medium leading-5 text-slate-500">
          {label}
        </span>
        <span className="mt-1 block text-2xl font-bold tracking-tight text-ink">
          {value}
        </span>
      </span>
      <ArrowUpRight
        aria-hidden="true"
        className="shrink-0 text-slate-400 transition-colors group-hover:text-brand-700"
        size={18}
      />
    </Link>
  );
}
