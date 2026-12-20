import { api } from './api.js';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function sumCounts(counts, keys) {
  return keys.reduce((sum, key) => sum + BigInt(counts[key]), 0n);
}

export function validateDashboardStats(stats) {
  if (
    !isRecord(stats)
    || !isRecord(stats.byStatus)
    || !isRecord(stats.byPriority)
    || !validateCount(stats.total)
  ) {
    throw new TypeError('Dashboard statistics response is invalid.');
  }

  const hasValidCounts = STATUSES.every((status) => (
    Object.hasOwn(stats.byStatus, status)
      && validateCount(stats.byStatus[status])
  )) && PRIORITIES.every((priority) => (
    Object.hasOwn(stats.byPriority, priority)
      && validateCount(stats.byPriority[priority])
  ));

  if (!hasValidCounts) {
    throw new TypeError('Dashboard statistics response is invalid.');
  }

  if (
    sumCounts(stats.byStatus, STATUSES) !== BigInt(stats.total)
    || sumCounts(stats.byPriority, PRIORITIES) !== BigInt(stats.total)
  ) {
    throw new TypeError('Dashboard statistics response is invalid.');
  }

  return {
    total: stats.total,
    byStatus: Object.fromEntries(
      STATUSES.map((status) => [status, stats.byStatus[status]]),
    ),
    byPriority: Object.fromEntries(
      PRIORITIES.map((priority) => [priority, stats.byPriority[priority]]),
    ),
  };
}

export async function getDashboardStats({ signal } = {}) {
  const response = await api.get('/dashboard/stats', { signal });
  return validateDashboardStats(response.data?.stats);
}
