import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';
import { getDashboardStats, validateDashboardStats } from './dashboard.js';

vi.mock('./api.js', () => ({
  api: {
    get: vi.fn(),
  },
}));

const validStats = {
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

describe('dashboard service', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('requests dashboard statistics through the shared client with an AbortSignal', async () => {
    const controller = new AbortController();
    api.get.mockResolvedValue({ data: { stats: validStats } });

    await expect(getDashboardStats({ signal: controller.signal })).resolves.toEqual(validStats);
    expect(api.get).toHaveBeenCalledWith('/dashboard/stats', {
      signal: controller.signal,
    });
  });

  it('validates and returns only the supported statistics fields', () => {
    expect(validateDashboardStats({
      ...validStats,
      extra: 'ignored',
    })).toEqual(validStats);
  });

  it.each([
    ['missing status', {
      ...validStats,
      byStatus: { ...validStats.byStatus, Closed: undefined },
    }],
    ['negative count', {
      ...validStats,
      byPriority: { ...validStats.byPriority, Critical: -1 },
    }],
    ['fractional count', {
      ...validStats,
      total: 8.5,
    }],
    ['status sum mismatch', {
      ...validStats,
      byStatus: { ...validStats.byStatus, Open: 2 },
    }],
    ['priority sum mismatch', {
      ...validStats,
      byPriority: { ...validStats.byPriority, Low: 1 },
    }],
    ['missing priority map', {
      total: 0,
      byStatus: {},
    }],
  ])('rejects invalid statistics (%s)', (_label, stats) => {
    expect(() => validateDashboardStats(stats)).toThrow(TypeError);
  });
});
