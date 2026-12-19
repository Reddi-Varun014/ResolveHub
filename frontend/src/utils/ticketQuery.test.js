import { describe, expect, it } from 'vitest';
import {
  buildTicketSearch,
  getTicketQueryParams,
  parseTicketSearch,
} from './ticketQuery.js';

describe('ticket URL query normalization', () => {
  it('parses supported values and creates a canonical query string', () => {
    const query = parseTicketSearch(
      '?search=%20vpn%20&status=In+Progress&priority=High&sort=oldest&page=3&limit=10',
    );

    expect(query).toMatchObject({
      search: 'vpn',
      status: 'In Progress',
      priority: 'High',
      sort: 'oldest',
      page: 3,
      limit: 10,
    });
    expect(query.canonicalSearch).toBe(
      'search=vpn&status=In+Progress&priority=High&sort=oldest&page=3&limit=10',
    );
  });

  it.each([
    '?search=',
    '?search=%20%20',
    `?search=${'x'.repeat(101)}`,
    '?status=Unknown',
    '?priority=Urgent',
    '?sort=invalid',
    '?page=1.5',
    '?page=1e2',
    '?page=10001',
    '?limit=0',
    '?limit=101',
    '?page=1002&limit=100',
    '?page=2&page=3',
    '?status=Open&status=Closed',
    '?createdBy=user-id',
    '?search%5B%24ne%5D=value',
  ])('normalizes invalid or repeated query %s to approved defaults', (search) => {
    const query = parseTicketSearch(search);

    expect(query.search).toBe('');
    expect(query.status).toBe('');
    expect(query.page).toBe(1);
    expect(query.canonicalSearch).not.toMatch(/createdBy|\$ne|page=1002/);
  });

  it('preserves independent valid parameters while removing unknown values', () => {
    const query = parseTicketSearch('?sort=oldest&unexpected=value&limit=50');

    expect(query).toMatchObject({ sort: 'oldest', limit: 50, page: 1 });
    expect(query.canonicalSearch).toBe('sort=oldest&limit=50');
  });

  it('serializes only scalar, supported, bounded ticket parameters', () => {
    expect(getTicketQueryParams({
      search: '  VPN  ',
      status: 'Resolved',
      priority: 'Critical',
      sort: 'oldest',
      page: 4,
      limit: 10,
      createdBy: 'untrusted',
      operator: { $ne: null },
    })).toEqual({
      search: 'VPN',
      status: 'Resolved',
      priority: 'Critical',
      sort: 'oldest',
      page: 4,
      limit: 10,
    });
    expect(getTicketQueryParams({
      search: ' ',
      status: ['Open'],
      page: 1002,
      limit: 100,
    })).toEqual({ limit: 100 });
  });

  it('starts header searches on page one with encoded query values', () => {
    expect(buildTicketSearch({
      search: 'vpn outage',
      page: 1,
      status: '',
      priority: '',
      sort: 'newest',
      limit: 20,
    })).toBe('search=vpn+outage');
  });
});
