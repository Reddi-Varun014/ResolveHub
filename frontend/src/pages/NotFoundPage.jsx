import { ArrowLeft, CircleHelp } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="card-surface mx-auto max-w-2xl px-6 py-16 text-center sm:px-10">
      <span className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <CircleHelp aria-hidden="true" size={26} />
      </span>
      <p className="text-sm font-semibold text-brand-700">Page not found</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
        We couldn’t find that page
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        The address may be outdated or the page may have moved.
      </p>
      <Link className="button-primary mx-auto mt-6 w-fit" to="/dashboard">
        <ArrowLeft aria-hidden="true" size={16} />
        Back to dashboard
      </Link>
    </section>
  );
}
