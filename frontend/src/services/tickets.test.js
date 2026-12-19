import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';
import {
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  updateTicket,
} from './tickets.js';

const ticket = {
  _id: '507f191e810c19729de860ea',
  title: 'Cannot access VPN',
  description: 'The VPN client rejects my credentials after update.',
  priority: 'High',
  status: 'Open',
  createdBy: '507f1f77bcf86cd799439011',
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ticket API service', () => {
  it('uses the existing authenticated Axios client for listing and forwards AbortSignal', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: { tickets: [ticket], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } },
    });
    const controller = new AbortController();
    const query = {
      search: ' vpn ',
      status: 'Open',
      priority: 'High',
      sort: 'oldest',
      page: 2,
      limit: 10,
      createdBy: 'not-allowed',
    };

    await expect(listTickets(query, { signal: controller.signal })).resolves.toEqual({
      tickets: [ticket],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    expect(get).toHaveBeenCalledWith('/tickets', {
      params: {
        search: 'vpn',
        status: 'Open',
        priority: 'High',
        sort: 'oldest',
        page: 2,
        limit: 10,
      },
      signal: controller.signal,
    });
    expect(api.defaults.withCredentials).toBe(true);
    expect(api.defaults.timeout).toBe(15000);
  });

  it('matches creation, detail, update, and deletion response contracts', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { ticket } });
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { ticket } });
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({
      data: { ticket: { ...ticket, status: 'Resolved' } },
    });
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({
      data: { message: 'Ticket deleted successfully.' },
    });
    const controller = new AbortController();

    await expect(createTicket({
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
      status: ticket.status,
      createdBy: 'untrusted',
      _id: 'untrusted',
    })).resolves.toEqual(ticket);
    await expect(getTicket(ticket._id, { signal: controller.signal })).resolves.toEqual(ticket);
    await expect(updateTicket(ticket._id, {
      status: 'Resolved',
      createdBy: 'untrusted',
      updatedAt: 'untrusted',
    })).resolves.toEqual({ ...ticket, status: 'Resolved' });
    await expect(deleteTicket(ticket._id)).resolves.toEqual({
      message: 'Ticket deleted successfully.',
    });

    expect(post).toHaveBeenCalledWith('/tickets', {
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
      status: ticket.status,
    });
    expect(get).toHaveBeenCalledWith(`/tickets/${ticket._id}`, {
      signal: controller.signal,
    });
    expect(patch).toHaveBeenCalledWith(`/tickets/${ticket._id}`, { status: 'Resolved' });
    expect(remove).toHaveBeenCalledWith(`/tickets/${ticket._id}`);
  });

  it('never sends an empty or server-controlled PATCH payload', async () => {
    const patch = vi.spyOn(api, 'patch');

    await expect(updateTicket(ticket._id, {})).rejects.toThrow(
      'Ticket update must include an editable field.',
    );
    await expect(updateTicket(ticket._id, {
      createdBy: 'untrusted',
      _id: 'untrusted',
    })).rejects.toThrow('Ticket update must include an editable field.');
    expect(patch).not.toHaveBeenCalled();
  });

  it('encodes ticket identifiers in endpoint paths', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { ticket } });
    await getTicket('bad/id');
    expect(get).toHaveBeenCalledWith('/tickets/bad%2Fid', { signal: undefined });
  });
});
