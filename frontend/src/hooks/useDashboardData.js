import { useCallback, useEffect, useRef, useState } from 'react';
import { getDashboardStats } from '../services/dashboard.js';
import { listTickets } from '../services/tickets.js';
import { isCanceledRequest } from '../utils/ticketErrors.js';

function createResource(isLoading = false) {
  return {
    data: null,
    isLoading,
    isRefreshing: false,
    error: null,
    isStale: false,
  };
}

function getResourceError(error, resource) {
  const status = error?.response?.status;

  if (status === 401) return null;
  if (status === 403) {
    return 'You do not have permission to view this dashboard data.';
  }
  if (status === 429) {
    return 'Too many requests. Please wait and try again.';
  }
  if (error instanceof TypeError) {
    return resource === 'statistics'
      ? 'Statistics could not be verified. Please try again.'
      : 'Recent tickets could not be read. Please try again.';
  }
  if (!error?.response) {
    return 'Unable to reach ResolveHub. Check your connection and try again.';
  }
  if (status >= 500) {
    return 'ResolveHub is temporarily unavailable. Please try again.';
  }
  return 'This dashboard data is unavailable. Please try again.';
}

async function fetchRecentTickets(signal) {
  const response = await listTickets(
    { sort: 'newest', page: 1, limit: 5 },
    { signal },
  );

  if (!response || !Array.isArray(response.tickets)) {
    throw new TypeError('Recent tickets response is invalid.');
  }

  return response.tickets.slice(0, 5);
}

export function useDashboardData() {
  const [statistics, setStatistics] = useState(() => createResource(true));
  const [recentTickets, setRecentTickets] = useState(() => createResource(true));
  const mountedRef = useRef(false);
  const requestsRef = useRef({
    statistics: { id: 0, controller: null },
    recentTickets: { id: 0, controller: null },
  });

  const runRequest = useCallback(async (resource, load, setResource) => {
    const request = requestsRef.current[resource];
    if (request.controller) return;

    const controller = new AbortController();
    const requestId = ++request.id;
    request.controller = controller;

    setResource((current) => ({
      ...current,
      isLoading: current.data === null,
      isRefreshing: current.data !== null,
      error: null,
      isStale: current.data !== null,
    }));

    const isCurrentRequest = () => (
      mountedRef.current
      && request.id === requestId
      && request.controller === controller
      && !controller.signal.aborted
    );

    try {
      const data = await load(controller.signal);
      if (!isCurrentRequest()) return;

      setResource({
        data,
        isLoading: false,
        isRefreshing: false,
        error: null,
        isStale: false,
      });
    } catch (error) {
      if (
        !isCurrentRequest()
        || isCanceledRequest(error)
      ) {
        return;
      }

      if (error?.response?.status === 401) {
        setResource(createResource());
        return;
      }

      setResource((current) => ({
        ...current,
        isLoading: false,
        isRefreshing: false,
        error: getResourceError(error, resource),
        isStale: current.data !== null,
      }));
    } finally {
      if (request.id === requestId && request.controller === controller) {
        request.controller = null;
      }
    }
  }, []);

  const loadStatistics = useCallback(
    () => runRequest('statistics', (signal) => getDashboardStats({ signal }), setStatistics),
    [runRequest],
  );
  const loadRecentTickets = useCallback(
    () => runRequest('recentTickets', fetchRecentTickets, setRecentTickets),
    [runRequest],
  );

  useEffect(() => {
    let active = true;
    const requests = requestsRef.current;
    mountedRef.current = true;
    queueMicrotask(() => {
      if (!active) return;
      void loadStatistics();
      void loadRecentTickets();
    });

    return () => {
      active = false;
      mountedRef.current = false;
      Object.values(requests).forEach((request) => {
        request.id += 1;
        request.controller?.abort();
        request.controller = null;
      });
    };
  }, [loadRecentTickets, loadStatistics]);

  const retryStatistics = useCallback(() => {
    void loadStatistics();
  }, [loadStatistics]);
  const retryRecentTickets = useCallback(() => {
    void loadRecentTickets();
  }, [loadRecentTickets]);
  const refreshAll = useCallback(() => {
    const requests = Object.values(requestsRef.current);
    if (requests.some((request) => request.controller)) return;
    void loadStatistics();
    void loadRecentTickets();
  }, [loadRecentTickets, loadStatistics]);

  return {
    statistics,
    recentTickets,
    retryStatistics,
    retryRecentTickets,
    refreshAll,
  };
}
