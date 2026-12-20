import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Clock3,
  LoaderCircle,
  Plus,
  RefreshCw,
  Ticket,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardStatCard } from '../components/dashboard/DashboardStatCard.jsx';
import { RecentTickets } from '../components/dashboard/RecentTickets.jsx';
import { TicketPriorityDistribution } from '../components/dashboard/TicketPriorityDistribution.jsx';
import { TicketStatusDistribution } from '../components/dashboard/TicketStatusDistribution.jsx';
import { useDashboardData } from '../hooks/useDashboardData.js';
import { useAuth } from '../hooks/useAuth.js';

const statusDestinations = {
  Open: `/tickets?${new URLSearchParams({ status: 'Open' })}`,
  'In Progress': `/tickets?${new URLSearchParams({ status: 'In Progress' })}`,
  Resolved: `/tickets?${new URLSearchParams({ status: 'Resolved' })}`,
  Closed: `/tickets?${new URLSearchParams({ status: 'Closed' })}`,
};

function StatisticsError({ error, hasData, isStale, onRetry }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4" role="alert">
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-red-700" size={19} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-red-900">
            {hasData && isStale
              ? 'Statistics could not be refreshed. Showing previously loaded data.'
              : 'Dashboard statistics could not be loaded.'}
          </p>
          <p className="mt-1 text-sm text-red-800">{error}</p>
          <button
            className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-red-900 underline underline-offset-2 focus-visible:outline"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

function StatisticsLoading() {
  return (
    <div className="card-surface flex min-h-40 items-center justify-center gap-3 text-sm font-medium text-slate-600" role="status">
      <LoaderCircle aria-hidden="true" className="text-brand-700" size={19} />
      Loading dashboard statistics…
    </div>
  );
}

function DashboardContent({ user }) {
  const {
    statistics,
    recentTickets,
    retryStatistics,
    retryRecentTickets,
    refreshAll,
  } = useDashboardData();
  const isRefreshing = statistics.isRefreshing || recentTickets.isRefreshing;
  const isInitialLoading = statistics.isLoading || recentTickets.isLoading;
  const statCards = statistics.data && [
    {
      label: 'Total tickets',
      value: statistics.data.total,
      to: '/tickets',
      icon: Ticket,
      tone: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Open',
      value: statistics.data.byStatus.Open,
      to: statusDestinations.Open,
      icon: CircleDot,
      tone: 'bg-blue-50 text-blue-800',
    },
    {
      label: 'In Progress',
      value: statistics.data.byStatus['In Progress'],
      to: statusDestinations['In Progress'],
      icon: Clock3,
      tone: 'bg-amber-50 text-amber-800',
    },
    {
      label: 'Resolved',
      value: statistics.data.byStatus.Resolved,
      to: statusDestinations.Resolved,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-800',
    },
    {
      label: 'Closed',
      value: statistics.data.byStatus.Closed,
      to: statusDestinations.Closed,
      icon: XCircle,
      tone: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Critical priority',
      value: statistics.data.byPriority.Critical,
      to: `/tickets?${new URLSearchParams({ priority: 'Critical' })}`,
      icon: TriangleAlert,
      tone: 'bg-red-50 text-red-800',
    },
  ];

  return (
    <section aria-labelledby="dashboard-title" className="space-y-6">
      <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="mb-1.5 text-sm font-semibold text-brand-700">Workspace overview</p>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]" id="dashboard-title">
            Welcome back, {user?.name || 'there'}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            See your incident workload, track priorities, and keep tickets moving.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            aria-busy={isRefreshing}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isInitialLoading || isRefreshing}
            onClick={refreshAll}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={17} />
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline" to="/tickets">
            View all tickets
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
          <Link className="button-primary min-h-11" to="/tickets/new">
            <Plus aria-hidden="true" size={17} />
            New ticket
          </Link>
        </div>
      </header>

      {statistics.error && (
        <StatisticsError
          error={statistics.error}
          hasData={statistics.data !== null}
          isStale={statistics.isStale}
          onRetry={retryStatistics}
        />
      )}
      {statistics.isRefreshing && (
        <p className="text-sm text-slate-500" role="status">
          Refreshing dashboard statistics…
        </p>
      )}

      {statistics.isLoading && !statistics.data ? (
        <StatisticsLoading />
      ) : statistics.data ? (
        <>
          <div aria-label="Ticket summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            {statCards.map((card) => <DashboardStatCard key={card.label} {...card} />)}
          </div>

          <div className="grid min-w-0 gap-5 lg:grid-cols-2">
            <TicketStatusDistribution stats={statistics.data} />
            <TicketPriorityDistribution stats={statistics.data} />
          </div>
        </>
      ) : null}

      <RecentTickets
        error={recentTickets.error}
        isLoading={recentTickets.isLoading}
        isRefreshing={recentTickets.isRefreshing}
        isStale={recentTickets.isStale}
        onRetry={retryRecentTickets}
        tickets={recentTickets.data}
      />

    </section>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  return <DashboardContent key={user?.id ?? 'authenticated-user'} user={user} />;
}
