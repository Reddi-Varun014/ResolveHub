import { StrictMode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDashboardStats } from '../services/dashboard.js';
import { listTickets } from '../services/tickets.js';
import { useDashboardData } from './useDashboardData.js';

vi.mock('../services/dashboard.js', () => ({
  getDashboardStats: vi.fn(),
}));

vi.mock('../services/tickets.js', () => ({
  listTickets: vi.fn(),
}));

const stats = {
  total: 1,
  byStatus: { Open: 1, 'In Progress': 0, Resolved: 0, Closed: 0 },
  byPriority: { Low: 0, Medium: 0, High: 0, Critical: 1 },
};
const recentResponse = { tickets: [] };

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('useDashboardData', () => {
  beforeEach(() => {
    getDashboardStats.mockReset().mockResolvedValue(stats);
    listTickets.mockReset().mockResolvedValue(recentResponse);
  });

  it('loads independent resources concurrently with cancellable reads', async () => {
    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.statistics.data).toEqual(stats);
      expect(result.current.recentTickets.data).toEqual([]);
    });

    expect(getDashboardStats).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
    });
    expect(listTickets).toHaveBeenCalledWith(
      { sort: 'newest', page: 1, limit: 5 },
      { signal: expect.any(AbortSignal) },
    );
    expect(getDashboardStats.mock.invocationCallOrder[0])
      .toBeLessThan(listTickets.mock.invocationCallOrder[0]);
  });

  it('retries one failed resource without refetching the successful section', async () => {
    getDashboardStats
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(stats);
    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.statistics.error).toMatch(/Unable to reach ResolveHub/);
      expect(result.current.recentTickets.data).toEqual([]);
    });

    await act(async () => {
      result.current.retryStatistics();
    });
    await waitFor(() => expect(result.current.statistics.data).toEqual(stats));

    expect(getDashboardStats).toHaveBeenCalledTimes(2);
    expect(listTickets).toHaveBeenCalledOnce();
  });

  it('refreshes both resources and ignores repeated refresh while requests are active', async () => {
    const nextStats = deferred();
    const nextTickets = deferred();
    getDashboardStats
      .mockResolvedValueOnce(stats)
      .mockReturnValueOnce(nextStats.promise);
    listTickets
      .mockResolvedValueOnce(recentResponse)
      .mockReturnValueOnce(nextTickets.promise);
    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.statistics.data).toEqual(stats);
      expect(result.current.recentTickets.data).toEqual([]);
    });

    act(() => {
      result.current.refreshAll();
      result.current.refreshAll();
    });
    expect(getDashboardStats).toHaveBeenCalledTimes(2);
    expect(listTickets).toHaveBeenCalledTimes(2);

    await act(async () => {
      nextStats.resolve(stats);
      nextTickets.resolve(recentResponse);
      await Promise.all([nextStats.promise, nextTickets.promise]);
    });
    await waitFor(() => {
      expect(result.current.statistics.isRefreshing).toBe(false);
      expect(result.current.recentTickets.isRefreshing).toBe(false);
    });
  });

  it('cancels pending reads on unmount and ignores their late responses', async () => {
    const pendingStats = deferred();
    const pendingTickets = deferred();
    getDashboardStats.mockReturnValue(pendingStats.promise);
    listTickets.mockReturnValue(pendingTickets.promise);
    const { unmount } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(getDashboardStats).toHaveBeenCalledOnce();
      expect(listTickets).toHaveBeenCalledOnce();
    });
    const statsSignal = getDashboardStats.mock.calls[0][0].signal;
    const ticketsSignal = listTickets.mock.calls[0][1].signal;

    unmount();
    expect(statsSignal.aborted).toBe(true);
    expect(ticketsSignal.aborted).toBe(true);

    await act(async () => {
      pendingStats.resolve(stats);
      pendingTickets.resolve(recentResponse);
      await Promise.all([pendingStats.promise, pendingTickets.promise]);
    });
  });

  it('does not make duplicate initial requests during StrictMode effect replay', async () => {
    const wrapper = ({ children }) => <StrictMode>{children}</StrictMode>;
    const { result } = renderHook(() => useDashboardData(), { wrapper });

    await waitFor(() => {
      expect(result.current.statistics.data).toEqual(stats);
      expect(result.current.recentTickets.data).toEqual([]);
    });

    expect(getDashboardStats).toHaveBeenCalledOnce();
    expect(listTickets).toHaveBeenCalledOnce();
  });

  it('does not convert a 401 session expiry into a dashboard error', async () => {
    getDashboardStats.mockRejectedValue({
      response: { status: 401 },
    });
    const { result } = renderHook(() => useDashboardData());

    await waitFor(() => {
      expect(result.current.statistics.isLoading).toBe(false);
      expect(result.current.statistics.error).toBeNull();
    });
  });
});
