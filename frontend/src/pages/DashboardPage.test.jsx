import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthContext } from '../context/AuthContext.jsx';
import { getDashboardStats } from '../services/dashboard.js';
import { listTickets } from '../services/tickets.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import DashboardPage from './DashboardPage.jsx';

vi.mock('../services/dashboard.js', () => ({
  getDashboardStats: vi.fn(),
}));

vi.mock('../services/tickets.js', () => ({
  listTickets: vi.fn(),
}));

const stats = {
  total: 8,
  byStatus: {
    Open: 3,
    'In Progress': 2,
    Resolved: 2,
    Closed: 1,
  },
  byPriority: {
    Low: 2,
    Medium: 2,
    High: 2,
    Critical: 2,
  },
};
const ticket = {
  _id: '507f191e810c19729de860ea',
  title: 'Cannot access VPN',
  description: '<img src=x onerror=alert(1)>',
  priority: 'High',
  status: 'In Progress',
  createdAt: '2026-01-01T10:00:00.000Z',
};
const user = {
  id: '507f1f77bcf86cd799439011',
  name: 'ResolveHub User',
  email: 'user@example.com',
};

function listResponse(tickets = [ticket]) {
  return {
    tickets,
    pagination: {
      page: 1,
      limit: 5,
      total: tickets.length,
      totalPages: tickets.length === 0 ? 0 : 1,
    },
  };
}

function LocationMarker() {
  const location = useLocation();
  return (
    <p data-testid="location">
      {location.pathname}
      {location.search}
    </p>
  );
}

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AuthContext.Provider value={{ user, status: 'authenticated', isAuthenticated: true }}>
        <Routes>
          <Route element={<DashboardPage />} path="/dashboard" />
          <Route element={<LocationMarker />} path="*" />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

function apiFailure(status = 503) {
  return { response: { status } };
}

describe('DashboardPage', () => {
  beforeEach(() => {
    getDashboardStats.mockReset().mockResolvedValue(stats);
    listTickets.mockReset().mockResolvedValue(listResponse());
  });

  it('shows independent loading states and loads five newest tickets', async () => {
    let resolveStats;
    let resolveTickets;
    getDashboardStats.mockReturnValue(new Promise((resolve) => {
      resolveStats = resolve;
    }));
    listTickets.mockReturnValue(new Promise((resolve) => {
      resolveTickets = resolve;
    }));
    renderDashboard();

    expect(await screen.findByText('Loading dashboard statistics…')).toBeInTheDocument();
    expect(screen.getByText('Loading recent tickets…')).toBeInTheDocument();
    expect(getDashboardStats).toHaveBeenCalledWith({ signal: expect.any(AbortSignal) });
    expect(listTickets).toHaveBeenCalledWith(
      { sort: 'newest', page: 1, limit: 5 },
      { signal: expect.any(AbortSignal) },
    );

    resolveStats(stats);
    resolveTickets(listResponse());
    expect(await screen.findByRole('heading', { name: 'Welcome back, ResolveHub User' }))
      .toBeInTheDocument();
    expect(await screen.findByText(ticket.title)).toBeInTheDocument();
  });

  it('renders actual summary counts and all encoded filter destinations', async () => {
    renderDashboard();

    expect(await screen.findByRole('link', { name: /Total tickets: 8/ }))
      .toHaveAttribute('href', '/tickets');
    expect(screen.getByRole('link', { name: /Open: 3/ }))
      .toHaveAttribute('href', '/tickets?status=Open');
    expect(screen.getByRole('link', { name: /In Progress: 2/ }))
      .toHaveAttribute('href', '/tickets?status=In+Progress');
    expect(screen.getByRole('link', { name: /Resolved: 2/ }))
      .toHaveAttribute('href', '/tickets?status=Resolved');
    expect(screen.getByRole('link', { name: /Closed: 1/ }))
      .toHaveAttribute('href', '/tickets?status=Closed');
    expect(screen.getByRole('link', { name: /Critical priority: 2/ }))
      .toHaveAttribute('href', '/tickets?priority=Critical');
    expect(screen.getByText('Critical priority')).toHaveClass('whitespace-normal');
    expect(screen.getByText('Critical priority')).not.toHaveClass('truncate');
  });

  it('shows status and priority counts with percentages derived from API data', async () => {
    renderDashboard();

    expect(await screen.findByText(/37\.5%/)).toBeInTheDocument();
    expect(screen.getAllByText(/25%/)).toHaveLength(6);
    expect(screen.getByText(/12\.5%/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ticket status' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ticket priority' })).toBeInTheDocument();
  });

  it('renders zero-ticket charts without data segments or invalid percentages', async () => {
    getDashboardStats.mockResolvedValue({
      total: 0,
      byStatus: { Open: 0, 'In Progress': 0, Resolved: 0, Closed: 0 },
      byPriority: { Low: 0, Medium: 0, High: 0, Critical: 0 },
    });
    listTickets.mockResolvedValue(listResponse([]));
    renderDashboard();

    expect(await screen.findByText(/No tickets yet\. Status breakdown/)).toBeInTheDocument();
    expect(screen.getByText(/No tickets yet\. Priority breakdown/)).toBeInTheDocument();
    expect(screen.getByText('No tickets yet', { selector: 'p' })).toBeInTheDocument();
    expect(document.querySelectorAll('svg circle[stroke-dasharray]')).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
    expect(screen.getByRole('link', { name: /Total tickets: 0/ })).toBeInTheDocument();
  });

  it('handles a single-category distribution as 100 percent', async () => {
    getDashboardStats.mockResolvedValue({
      total: 1,
      byStatus: { Open: 0, 'In Progress': 0, Resolved: 1, Closed: 0 },
      byPriority: { Low: 0, Medium: 0, High: 0, Critical: 1 },
    });
    renderDashboard();

    expect(await screen.findAllByText(/100%/)).toHaveLength(2);
    expect(document.querySelectorAll('svg circle[stroke-dasharray]')).toHaveLength(1);
  });

  it('renders recent ticket data safely and links to the existing details route', async () => {
    renderDashboard();

    const title = await screen.findByRole('link', { name: ticket.title });
    expect(title).toHaveAttribute('href', `/tickets/${ticket._id}`);
    expect(screen.getByRole('link', { name: `View ${ticket.title}` }))
      .toHaveAttribute('href', `/tickets/${ticket._id}`);
    expect(screen.getAllByText('High').length).toBeGreaterThan(0);
    expect(screen.getAllByText('In Progress').length).toBeGreaterThan(0);
    expect(screen.getByText(/^Created /)).toHaveAttribute('dateTime', ticket.createdAt);
    expect(document.querySelector('img')).not.toBeInTheDocument();
    expect(screen.queryByText(ticket.description)).not.toBeInTheDocument();
  });

  it('navigates to ticket details and the existing ticket actions', async () => {
    const userEventInstance = userEvent.setup();
    const dashboard = renderDashboard();

    await screen.findByRole('link', { name: ticket.title });
    await userEventInstance.click(screen.getByRole('link', { name: `View ${ticket.title}` }));
    expect(screen.getByTestId('location')).toHaveTextContent(`/tickets/${ticket._id}`);

    dashboard.unmount();
    const listView = renderDashboard();
    await screen.findByRole('link', { name: ticket.title });
    await userEventInstance.click(screen.getAllByRole('link', { name: 'View all tickets' })[0]);
    expect(screen.getByTestId('location')).toHaveTextContent('/tickets');

    listView.unmount();
    renderDashboard();
    await screen.findByRole('link', { name: ticket.title });
    await userEventInstance.click(screen.getByRole('link', { name: 'New ticket' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/tickets/new');
  });

  it('shows an empty state and new-ticket action when both endpoints return no tickets', async () => {
    getDashboardStats.mockResolvedValue({
      total: 0,
      byStatus: { Open: 0, 'In Progress': 0, Resolved: 0, Closed: 0 },
      byPriority: { Low: 0, Medium: 0, High: 0, Critical: 0 },
    });
    listTickets.mockResolvedValue(listResponse([]));
    renderDashboard();

    expect(await screen.findByText('Create a ticket to start tracking an incident.'))
      .toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'New ticket' }))
      .toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'New ticket' })[0])
      .toHaveAttribute('href', '/tickets/new');
  });

  it('keeps recent tickets visible when statistics fail and retries statistics independently', async () => {
    getDashboardStats
      .mockRejectedValueOnce(apiFailure())
      .mockResolvedValueOnce(stats);
    renderDashboard();

    expect(await screen.findByText('Dashboard statistics could not be loaded.'))
      .toBeInTheDocument();
    expect(await screen.findByRole('link', { name: ticket.title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /Total tickets: 8/ })).toBeInTheDocument();
    expect(getDashboardStats).toHaveBeenCalledTimes(2);
    expect(listTickets).toHaveBeenCalledOnce();
  });

  it('keeps statistics visible when recent tickets fail and retries recent tickets independently', async () => {
    listTickets
      .mockRejectedValueOnce(apiFailure(429))
      .mockResolvedValueOnce(listResponse());
    renderDashboard();

    expect(await screen.findByRole('link', { name: /Total tickets: 8/ })).toBeInTheDocument();
    expect(await screen.findByText('Too many requests. Please wait and try again.'))
      .toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: ticket.title })).toBeInTheDocument();
    expect(getDashboardStats).toHaveBeenCalledOnce();
    expect(listTickets).toHaveBeenCalledTimes(2);
  });

  it('refreshes both resources and identifies old data if refresh fails', async () => {
    getDashboardStats
      .mockResolvedValueOnce(stats)
      .mockRejectedValueOnce(apiFailure());
    listTickets
      .mockResolvedValueOnce(listResponse())
      .mockResolvedValueOnce(listResponse());
    renderDashboard();

    await screen.findByRole('link', { name: /Total tickets: 8/ });
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(await screen.findByText(/Showing previously loaded data/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Total tickets: 8/ })).toBeInTheDocument();
    expect(getDashboardStats).toHaveBeenCalledTimes(2);
    expect(listTickets).toHaveBeenCalledTimes(2);
  });

  it('suppresses dashboard-specific errors for session expiry responses', async () => {
    getDashboardStats.mockRejectedValue(apiFailure(401));
    renderDashboard();

    await waitFor(() => {
      expect(getDashboardStats).toHaveBeenCalledOnce();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
