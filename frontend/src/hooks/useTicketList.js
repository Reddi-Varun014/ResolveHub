import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { listTickets } from '../services/tickets.js';
import { getTicketErrorMessage, isCanceledRequest } from '../utils/ticketErrors.js';
import {
  buildTicketSearch,
  parseTicketSearch,
} from '../utils/ticketQuery.js';

const initialResult = {
  requestKey: '',
  tickets: null,
  pagination: null,
  error: null,
};

function getMaximumPage(limit) {
  return Math.min(10000, Math.floor(100000 / limit) + 1);
}

export function useTicketList() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(
    () => parseTicketSearch(location.search),
    [location.search],
  );
  const [draftState, setDraftState] = useState({
    locationKey: location.key,
    value: query.search,
  });
  const searchDraft = draftState.locationKey === location.key
    ? draftState.value
    : query.search;
  const [reloadCounter, setReloadCounter] = useState(0);
  const requestIdRef = useRef(0);
  const [result, setResult] = useState(initialResult);
  const requestKey = `${query.canonicalSearch}|${reloadCounter}`;

  useEffect(() => {
    if (query.canonicalSearch !== searchParams.toString()) {
      setSearchParams(query.canonicalSearch, { replace: true });
    }
  }, [query.canonicalSearch, searchParams, setSearchParams]);

  useEffect(() => {
    if (searchDraft.trim() === query.search) return undefined;

    const timer = setTimeout(() => {
      setSearchParams(
        buildTicketSearch({
          ...query,
          search: searchDraft.trim(),
          page: 1,
        }),
        { replace: true },
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [
    location.key,
    query,
    searchDraft,
    setSearchParams,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    const currentQuery = {
      search: query.search,
      status: query.status,
      priority: query.priority,
      sort: query.sort,
      page: query.page,
      limit: query.limit,
    };

    listTickets(currentQuery, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        const lastPage = Math.max(response.pagination.totalPages, 1);
        if (query.page > lastPage) {
          setSearchParams(
            buildTicketSearch({ ...query, page: lastPage }),
            { replace: true },
          );
          return;
        }

        setResult({
          requestKey,
          tickets: response.tickets,
          pagination: response.pagination,
          error: null,
        });
      })
      .catch((error) => {
        if (
          controller.signal.aborted
          || requestId !== requestIdRef.current
          || isCanceledRequest(error)
          || error.response?.status === 401
        ) {
          return;
        }

        setResult({
          requestKey,
          tickets: null,
          pagination: null,
          error: getTicketErrorMessage(error),
        });
      });

    return () => {
      controller.abort();
      requestIdRef.current += 1;
    };
  }, [
    query,
    requestKey,
    reloadCounter,
    setSearchParams,
  ]);

  const setDraftSearch = useCallback((value) => {
    setDraftState({ locationKey: location.key, value });
  }, [location.key]);

  const updateQuery = useCallback((
    patch,
    { replace = false, resetPage = false, includeDraftSearch = true } = {},
  ) => {
    const next = {
      ...query,
      ...patch,
    };
    if (includeDraftSearch && !Object.hasOwn(patch, 'search')) {
      const searchChanged = searchDraft.trim() !== query.search;
      next.search = searchDraft.trim();
      if (searchChanged && Object.hasOwn(patch, 'page')) {
        next.page = 1;
      }
    }
    if (resetPage) {
      next.page = 1;
    }
    if ((next.page - 1) * next.limit > 100000) {
      next.page = 1;
    }

    setSearchParams(buildTicketSearch(next), { replace });
  }, [query, searchDraft, setSearchParams]);

  const setStatus = useCallback(
    (status) => updateQuery({ status }, { resetPage: true }),
    [updateQuery],
  );
  const setPriority = useCallback(
    (priority) => updateQuery({ priority }, { resetPage: true }),
    [updateQuery],
  );
  const setSort = useCallback(
    (sort) => updateQuery({ sort }, { resetPage: true }),
    [updateQuery],
  );
  const setLimit = useCallback(
    (limit) => updateQuery(
      { limit: Number(limit) },
      { resetPage: true },
    ),
    [updateQuery],
  );
  const setPage = useCallback((page) => {
    const safePage = Math.min(
      getMaximumPage(query.limit),
      Math.max(1, Number(page) || 1),
    );
    updateQuery({ page: safePage }, { includeDraftSearch: true });
  }, [query.limit, updateQuery]);
  const clearFilters = useCallback(() => {
    setDraftState({ locationKey: location.key, value: '' });
    updateQuery({
      search: '',
      status: '',
      priority: '',
      sort: 'newest',
      page: 1,
    }, { includeDraftSearch: false });
  }, [location.key, updateQuery]);
  const retry = useCallback(() => {
    setReloadCounter((current) => current + 1);
  }, []);

  const isLoading = result.requestKey !== requestKey
    || (!result.tickets && !result.error);

  return {
    query,
    searchDraft,
    setSearchDraft: setDraftSearch,
    tickets: isLoading ? [] : result.tickets ?? [],
    pagination: isLoading ? null : result.pagination,
    isLoading,
    error: isLoading ? null : result.error,
    retry,
    refresh: retry,
    setStatus,
    setPriority,
    setSort,
    setLimit,
    setPage,
    clearFilters,
    hasActiveFilters: Boolean(
      query.search
      || query.status
      || query.priority
      || query.sort !== 'newest',
    ),
  };
}
