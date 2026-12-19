import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from './ticketValidation.js';

export const DEFAULT_TICKET_QUERY = {
  search: '',
  status: '',
  priority: '',
  sort: 'newest',
  page: 1,
  limit: 20,
};

const allowedKeys = ['search', 'status', 'priority', 'sort', 'page', 'limit'];

function isIntegerInRange(value, min, max) {
  return /^\d+$/.test(value)
    && Number.isSafeInteger(Number(value))
    && Number(value) >= min
    && Number(value) <= max;
}

function canonicalizeQuery(query) {
  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);
  if (query.priority) params.set('priority', query.priority);
  if (query.sort !== 'newest') params.set('sort', query.sort);
  if (query.page !== 1) params.set('page', String(query.page));
  if (query.limit !== 20) params.set('limit', String(query.limit));
  return params.toString();
}

export function parseTicketSearch(searchString) {
  const params = new URLSearchParams(searchString);
  const values = new Map();
  const invalidKeys = new Set();

  for (const [key, value] of params.entries()) {
    if (!allowedKeys.includes(key) || values.has(key)) {
      invalidKeys.add(key);
    } else {
      values.set(key, value);
    }
  }

  const query = { ...DEFAULT_TICKET_QUERY };
  const search = (values.get('search') ?? '').trim();
  if (
    !invalidKeys.has('search')
    && search.length > 0
    && search.length <= 100
  ) {
    query.search = search;
  }
  if (
    !invalidKeys.has('status')
    && TICKET_STATUSES.includes(values.get('status'))
  ) {
    query.status = values.get('status');
  }
  if (
    !invalidKeys.has('priority')
    && TICKET_PRIORITIES.includes(values.get('priority'))
  ) {
    query.priority = values.get('priority');
  }
  if (
    !invalidKeys.has('sort')
    && ['newest', 'oldest'].includes(values.get('sort'))
  ) {
    query.sort = values.get('sort');
  }
  if (
    !invalidKeys.has('page')
    && values.has('page')
    && isIntegerInRange(values.get('page'), 1, 10000)
  ) {
    query.page = Number(values.get('page'));
  }
  if (
    !invalidKeys.has('limit')
    && values.has('limit')
    && isIntegerInRange(values.get('limit'), 1, 100)
  ) {
    query.limit = Number(values.get('limit'));
  }

  if ((query.page - 1) * query.limit > 100000) {
    query.page = 1;
  }

  return {
    ...query,
    canonicalSearch: canonicalizeQuery(query),
  };
}

export function getTicketQueryParams(query) {
  const normalized = {
    search: typeof query.search === 'string' ? query.search.trim() : '',
    status: TICKET_STATUSES.includes(query.status) ? query.status : '',
    priority: TICKET_PRIORITIES.includes(query.priority) ? query.priority : '',
    sort: ['newest', 'oldest'].includes(query.sort) ? query.sort : 'newest',
    page: Number.isSafeInteger(query.page) && query.page >= 1 && query.page <= 10000
      ? query.page
      : 1,
    limit: Number.isSafeInteger(query.limit) && query.limit >= 1 && query.limit <= 100
      ? query.limit
      : 20,
  };

  if (normalized.search.length > 100) normalized.search = '';
  if ((normalized.page - 1) * normalized.limit > 100000) normalized.page = 1;

  return Object.fromEntries(
    Object.entries(normalized).filter(([key, value]) => (
      (key === 'search' || key === 'status' || key === 'priority')
        ? Boolean(value)
        : (key === 'sort' ? value !== 'newest' : value !== (key === 'page' ? 1 : 20))
    )),
  );
}

export function buildTicketSearch(query) {
  return canonicalizeQuery({
    ...DEFAULT_TICKET_QUERY,
    ...query,
  });
}
