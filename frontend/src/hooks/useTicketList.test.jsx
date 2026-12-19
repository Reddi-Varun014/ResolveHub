import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTicketList } from './useTicketList.js';
import { TicketPagination } from '../components/tickets/TicketPagination.jsx';

vi.mock('../services/tickets.js', () => ({
  listTickets: vi.fn(),
}));

import { listTickets } from '../services/tickets.js';

const ticket = {
  _id: '507f191e810c19729de860ea',
  title: 'VPN ticket',
  description: 'VPN stopped working after update.',
  priority: 'High',
  status: 'Open',
  createdAt: '2026-01-01T10:00:00.000Z',
};

function pageResult(tickets = [ticket], total = tickets.length, page = 1, limit = 20) {
  return {
    tickets,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

function deferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function TicketListProbe() {
  const list = useTicketList();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div>
      <output data-testid="url">{location.search}</output>
      <output data-testid="query">{JSON.stringify({
        search: list.query.search,
        status: list.query.status,
        priority: list.query.priority,
        sort: list.query.sort,
        page: list.query.page,
        limit: list.query.limit,
      })}</output>
      <input
        aria-label="Search tickets"
        onChange={(event) => list.setSearchDraft(event.target.value)}
        value={list.searchDraft}
      />
      <button onClick={() => list.setStatus('Closed')} type="button">Set status</button>
      <button onClick={() => list.setPriority('Critical')} type="button">Set priority</button>
      <button onClick={() => list.setPage(list.query.page + 1)} type="button">Next page</button>
      <button onClick={list.clearFilters} type="button">Clear filters</button>
      <button onClick={() => list.retry()} type="button">Retry</button>
      <button onClick={() => list.setLimit(50)} type="button">Set page size</button>
      <button onClick={() => navigate(-1)} type="button">Browser back</button>
      {list.isLoading && <p role="status">Loading test list</p>}
      {list.error && <p role="alert">{list.error}</p>}
      <ul>
        {list.tickets.map((item) => <li key={item._id}>{item.title}</li>)}
      </ul>
      {list.pagination && (
        <TicketPagination
          onLimitChange={list.setLimit}
          onPageChange={list.setPage}
          pagination={list.pagination}
        />
      )}
    </div>
  );
}

function renderList(initialEntry = '/tickets') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <TicketListProbe />
    </MemoryRouter>,
  );
}

describe('useTicketList', () => {
  beforeEach(() => {
    listTickets.mockReset();
  });

  it('loads server-side search, filters, sort and pagination parameters', async () => {
    listTickets.mockResolvedValue(pageResult([ticket], 25, 3, 10));
    renderList('/tickets?search=vpn&status=Resolved&priority=High&sort=oldest&page=3&limit=10');

    expect(screen.getByText('Loading test list')).toBeInTheDocument();
    await screen.findByText('VPN ticket');
    expect(listTickets).toHaveBeenCalledWith({
      search: 'vpn',
      status: 'Resolved',
      priority: 'High',
      sort: 'oldest',
      page: 3,
      limit: 10,
    }, expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('debounces search commits and resets the page', async () => {
    listTickets.mockResolvedValue(pageResult([ticket], 30, 2, 20));
    renderList('/tickets?page=2');

    await screen.findByText('VPN ticket');
    expect(listTickets).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
      target: { value: 'VPN outage' },
    });
    expect(screen.getByTestId('url')).not.toHaveTextContent('search=');

    expect(screen.getByTestId('url')).not.toHaveTextContent('search=');

    await waitFor(() => {
      expect(screen.getByTestId('url').textContent).toMatch(/search=VPN(?:%20|\+)outage/);
    });
    await waitFor(() => expect(listTickets).toHaveBeenCalledTimes(2));
    expect(listTickets.mock.calls[1][0]).toMatchObject({ search: 'VPN outage', page: 1 });
  });

  it('resets page when combined filters change and supports clear filters', async () => {
    listTickets.mockResolvedValue(pageResult([], 0));
    renderList('/tickets?search=vpn&status=Open&page=3&limit=10');

    await waitFor(() => expect(listTickets).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Set status' }));
    await waitFor(() => {
      expect(listTickets.mock.calls.at(-1)[0]).toMatchObject({
        search: 'vpn',
        status: 'Closed',
        page: 1,
        limit: 10,
      });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Set priority' }));
    await waitFor(() => {
      expect(listTickets.mock.calls.at(-1)[0]).toMatchObject({
        status: 'Closed',
        priority: 'Critical',
        page: 1,
      });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(screen.getByTestId('query')).toHaveTextContent('"status":"","priority":"","sort":"newest","page":1,"limit":10');
    });
  });

  it('normalizes invalid, repeated, and unknown URL parameters', async () => {
    listTickets.mockResolvedValue(pageResult([], 0));
    renderList('/tickets?search=first&search=second&status=Unknown&page=1.5&createdBy=x');

    await waitFor(() => expect(listTickets).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId('url')).toBeEmptyDOMElement());
    expect(listTickets.mock.calls[0][0]).toMatchObject({
      search: '',
      status: '',
      page: 1,
      limit: 20,
    });
  });

  it('cancels superseded requests and ignores their late results', async () => {
    const oldRequest = deferred();
    const currentRequest = deferred();
    let oldSignal;
    listTickets
      .mockImplementationOnce((query, { signal }) => {
        oldSignal = signal;
        return oldRequest.promise;
      })
      .mockReturnValueOnce(currentRequest.promise);
    renderList('/tickets');

    await waitFor(() => expect(listTickets).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole('button', { name: 'Set status' }));
    await waitFor(() => expect(listTickets).toHaveBeenCalledTimes(2));
    expect(oldSignal.aborted).toBe(true);

    await act(async () => {
      currentRequest.resolve(pageResult([{ ...ticket, title: 'Current result' }]));
    });
    expect(await screen.findByText('Current result')).toBeInTheDocument();

    await act(async () => {
      oldRequest.resolve(pageResult([{ ...ticket, title: 'Stale result' }]));
    });
    expect(screen.queryByText('Stale result')).not.toBeInTheDocument();
    expect(screen.getByText('Current result')).toBeInTheDocument();
  });

  it('restores URL state on browser Back and enforces the offset cap', async () => {
    listTickets.mockResolvedValue(pageResult([], 0));
    render(
      <MemoryRouter initialEntries={['/tickets?status=Open', '/tickets?status=Closed&page=2']}>
        <TicketListProbe />
      </MemoryRouter>,
    );

    await waitFor(() => expect(listTickets).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));
    await waitFor(() => {
      expect(screen.getByTestId('query')).toHaveTextContent('"status":"Open"');
    });

    cleanup();
    listTickets.mockClear();
    renderList('/tickets?page=1002&limit=100');
    await waitFor(() => expect(listTickets).toHaveBeenCalled());
    expect(listTickets.mock.calls[0][0]).toMatchObject({ page: 1, limit: 100 });
  });

  it('recovers out-of-range and zero-result pages without invalid ranges', async () => {
    listTickets
      .mockResolvedValueOnce(pageResult([], 21, 5, 10))
      .mockResolvedValueOnce(pageResult([], 21, 3, 10));
    renderList('/tickets?page=5&limit=10');

    await waitFor(() => expect(listTickets).toHaveBeenCalledTimes(2));
    expect(listTickets.mock.calls[1][0]).toMatchObject({ page: 3, limit: 10 });
    await waitFor(() => expect(screen.getByTestId('query')).toHaveTextContent('"page":3'));
  });

  it('normalizes a page above one when the server reports zero total pages', async () => {
    listTickets
      .mockResolvedValueOnce(pageResult([], 0, 4, 10))
      .mockResolvedValueOnce(pageResult([], 0, 1, 10));
    renderList('/tickets?page=4&limit=10');

    await waitFor(() => expect(listTickets).toHaveBeenCalledTimes(2));
    expect(listTickets.mock.calls[1][0]).toMatchObject({ page: 1, limit: 10 });
    expect(screen.getByTestId('query')).toHaveTextContent('"page":1');
  });
});
