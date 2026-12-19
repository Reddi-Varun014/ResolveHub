import { ArrowRight, Sparkles } from 'lucide-react';

export function PlaceholderPage({
  eyebrow,
  title,
  description,
  phase,
  icon: Icon,
}) {
  const phaseName = phase.replace(/^Planned for /, '');

  return (
    <section aria-labelledby="page-title" className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold text-brand-700">{eyebrow}</p>
          <h2
            className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]"
            id="page-title"
          >
            {title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            {description}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
          <Sparkles aria-hidden="true" size={14} />
          {phase}
        </span>
      </div>

      <div className="card-surface overflow-hidden">
        <div className="border-b border-line bg-[linear-gradient(120deg,#ffffff_0%,#f7f9ff_100%)] px-6 py-10 sm:px-10 sm:py-14">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl border border-brand-100 bg-white text-brand-700 shadow-sm">
              <Icon aria-hidden="true" size={25} strokeWidth={1.8} />
            </span>
            <p className="text-lg font-semibold tracking-tight text-ink">
              This workspace is taking shape
            </p>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
              This is a foundation-only placeholder. The functional {title.toLowerCase()}
              {' '}experience is planned for {phaseName}. No sample records or
              simulated account state are shown here.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 px-6 py-4 text-xs leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>ResolveHub application foundation</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
            More capabilities are planned
            <ArrowRight aria-hidden="true" size={14} />
          </span>
        </div>
      </div>
    </section>
  );
}
