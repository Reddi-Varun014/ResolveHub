import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '../context/AppProvider.jsx';
import {
  getCurrentUser,
} from '../services/auth.js';
import {
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  updateTicket,
} from '../services/tickets.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '../routes/appRouteConfig.jsx';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

vi.mock('../services/auth.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

vi.mock('../services/tickets.js', () => ({
  createTicket: vi.fn(),
  deleteTicket: vi.fn(),
  getTicket: vi.fn(),
  listTickets: vi.fn(),
  updateTicket: vi.fn(),
}));

const authenticatedUser = {
  id: '507f1f77bcf86cd799439011',
  name: 'ResolveHub User',
  email: 'user@example.com',
};
const ticket = {
  _id: '507f191e810c19729de860ea',
  title: 'Cannot access VPN',
  description: 'The VPN client rejects my credentials after update.',
  priority: 'High',
  status: 'Open',
  createdBy: authenticatedUser.id,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
};

function listResponse(tickets = [ticket], total = tickets.length, page = 1, limit = 20) {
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

function renderTicketApp(initialEntry = '/tickets') {
  const initialEntries = Array.isArray(initialEntry) ? initialEntry : [initialEntry];
  const router = createMemoryRouter(appRoutes, { initialEntries });
  return {
    ...render(
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>,
    ),
    router,
  };
}

describe('ticket management pages', () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockResolvedValue(authenticatedUser);
    listTickets.mockReset().mockResolvedValue(listResponse());
    getTicket.mockReset().mockResolvedValue(ticket);
    createTicket.mockReset();
    updateTicket.mockReset();
    deleteTicket.mockReset();
  });

  it('shows loading and renders actual server-provided ticket records', async () => {
    let resolveList;
    listTickets.mockReturnValue(new Promise((resolve) => {
      resolveList = resolve;
    }));
    renderTicketApp('/tickets');

    expect(await screen.findByText('Loading tickets…')).toBeInTheDocument();
    resolveList(listResponse([ticket]));

    expect(await screen.findAllByText(ticket.title)).toHaveLength(2);
    expect(screen.getAllByText('High').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Open').length).toBeGreaterThan(0);
    expect(screen.getByText('Showing 1–1 of 1 ticket')).toBeInTheDocument();
  });

  it('distinguishes an empty list from no matching results and shows zero-safe pagination', async () => {
    listTickets.mockResolvedValue(listResponse([], 0));
    const emptyView = renderTicketApp('/tickets');
    expect(await screen.findByText('No tickets yet')).toBeInTheDocument();
    expect(screen.getByText('Showing 0–0 of 0 tickets')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
    emptyView.unmount();

    renderTicketApp('/tickets?search=missing');
    expect(await screen.findByText('No matching tickets')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /clear filters/i })).toBeInTheDocument();
  });

  it('shows a list error and retries the failed request', async () => {
    listTickets
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(listResponse([ticket]));
    renderTicketApp('/tickets');

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach ResolveHub');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findAllByText(ticket.title)).toHaveLength(2);
    expect(listTickets).toHaveBeenCalledTimes(2);
  });

  it('uses the URL query for combined server-side filters and changes page size', async () => {
    renderTicketApp('/tickets?search=vpn&status=Resolved&priority=High&sort=oldest&page=3&limit=10');

    await screen.findAllByText(ticket.title);
    expect(listTickets).toHaveBeenCalledWith({
      search: 'vpn',
      status: 'Resolved',
      priority: 'High',
      sort: 'oldest',
      page: 3,
      limit: 10,
    }, expect.objectContaining({ signal: expect.any(AbortSignal) }));

    await userEvent.selectOptions(screen.getByLabelText('Per page'), '50');
    await waitFor(() => {
      expect(listTickets.mock.calls.at(-1)[0]).toMatchObject({
        search: 'vpn',
        status: 'Resolved',
        priority: 'High',
        sort: 'oldest',
        page: 1,
        limit: 50,
      });
    });
  });

  it('preserves active list context from the responsive mobile ticket title', async () => {
    listTickets.mockResolvedValue(listResponse([ticket], 25, 3, 10));
    renderTicketApp('/tickets?search=vpn&status=Open&page=3&limit=10');

    await screen.findAllByText(ticket.title);
    const titleLinks = screen.getAllByRole('link', { name: ticket.title });
    await userEvent.click(titleLinks[1]);
    await screen.findByRole('heading', { name: ticket.title });
    await userEvent.click(screen.getByRole('link', { name: 'Back to tickets' }));

    await screen.findByRole('heading', { name: 'Tickets', level: 2 });
    expect(listTickets.mock.calls.at(-1)[0]).toMatchObject({
      search: 'vpn',
      status: 'Open',
      page: 3,
      limit: 10,
    });
  });

  it('routes header search into the ticket list URL and resets pagination', async () => {
    renderTicketApp('/tickets?status=Open&page=4');

    await screen.findAllByText(ticket.title);
    fireEvent.change(document.getElementById('header-ticket-search'), {
      target: { value: 'VPN outage' },
    });
    fireEvent.submit(document.getElementById('header-ticket-search').closest('form'));

    await waitFor(() => {
      expect(listTickets.mock.calls.at(-1)[0]).toMatchObject({
        search: 'VPN outage',
        status: 'Open',
        page: 1,
      });
    });
  });

  it('creates a ticket with permitted fields and navigates to its details', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const newTicket = { ...ticket, _id: '507f191e810c19729de860eb' };
    createTicket.mockResolvedValue(newTicket);
    getTicket.mockResolvedValue(newTicket);
    renderTicketApp('/tickets/new');

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Cannot access VPN');
    await userEvent.type(
      screen.getByLabelText('Description'),
      'The VPN client rejects my credentials after update.',
    );
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'Critical');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'In Progress');
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByRole('heading', { name: newTicket.title })).toBeInTheDocument();
    expect(createTicket).toHaveBeenCalledWith({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      priority: 'Critical',
      status: 'In Progress',
    });
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('rejects invalid ticket input before contacting the API', async () => {
    renderTicketApp('/tickets/new');
    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByText('Title must be between 3 and 120 characters.')).toBeInTheDocument();
    expect(screen.getByText('Description must be between 10 and 5000 characters.')).toBeInTheDocument();
    expect(createTicket).not.toHaveBeenCalled();
  });

  it('shows backend field errors again after the field is edited and resubmitted', async () => {
    const validationFailure = {
      response: {
        status: 400,
        data: {
          details: [{ field: 'title', message: 'The title was rejected by the server.' }],
        },
      },
    };
    createTicket
      .mockRejectedValueOnce(validationFailure)
      .mockRejectedValueOnce(validationFailure);
    renderTicketApp('/tickets/new');

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Cannot access VPN');
    await userEvent.type(
      screen.getByLabelText('Description'),
      'The VPN client rejects my credentials after update.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));
    expect(await screen.findByText('The title was rejected by the server.')).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Title'));
    await userEvent.type(screen.getByLabelText('Title'), 'VPN access issue');
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));
    expect(await screen.findByText('The title was rejected by the server.')).toBeInTheDocument();
    expect(createTicket).toHaveBeenCalledTimes(2);
  });

  it('reports an uncertain create outcome without automatically retrying', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    createTicket.mockRejectedValueOnce(new Error('timeout'));
    renderTicketApp('/tickets/new');

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Cannot access VPN');
    await userEvent.type(
      screen.getByLabelText('Description'),
      'The VPN client rejects my credentials after update.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not confirm whether the ticket was created.',
    );
    expect(createTicket).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('link', { name: 'Tickets' }));
    expect(confirm).toHaveBeenCalledWith('Discard your unsaved ticket changes?');
    expect(screen.getByRole('heading', { name: 'New ticket', level: 2 })).toBeInTheDocument();
    confirm.mockRestore();
  });

  it('guards dirty forms against accidental in-app navigation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderTicketApp('/tickets/new');

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Unfinished ticket');
    await userEvent.click(screen.getByRole('link', { name: 'Tickets' }));

    expect(confirm).toHaveBeenCalledWith('Discard your unsaved ticket changes?');
    expect(screen.getByRole('heading', { name: 'New ticket', level: 2 })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Unfinished ticket');

    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByRole('link', { name: 'Tickets' }));
    expect(await screen.findByRole('heading', { name: 'Tickets', level: 2 })).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('blocks browser back and preserves dirty form values until confirmed', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { router } = renderTicketApp(['/tickets', '/tickets/new']);

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Back navigation draft');
    await act(async () => router.navigate(-1));

    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: 'New ticket', level: 2 })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Back navigation draft');

    confirm.mockReturnValue(true);
    await act(async () => router.navigate(-1));
    expect(await screen.findByRole('heading', { name: 'Tickets', level: 2 })).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('blocks browser forward navigation while the current form is dirty', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ['/tickets/new', '/tickets', '/tickets/new', '/tickets'],
      initialIndex: 2,
    });
    render(
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>,
    );

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Forward navigation draft');
    await act(async () => router.navigate(1));

    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: 'New ticket', level: 2 })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Forward navigation draft');

    confirm.mockReturnValue(true);
    await act(async () => router.navigate(1));
    expect(await screen.findByRole('heading', { name: 'Tickets', level: 2 })).toBeInTheDocument();
  });

  it('does not confirm navigation from a clean ticket form', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    renderTicketApp('/tickets/new');

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.click(screen.getByRole('link', { name: 'Tickets' }));

    expect(await screen.findByRole('heading', { name: 'Tickets', level: 2 })).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('retains beforeunload protection for dirty forms', async () => {
    renderTicketApp('/tickets/new');
    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.type(screen.getByLabelText('Title'), 'Document navigation draft');

    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it.each([
    ['Priority', 'Critical'],
    ['Status', 'Closed'],
  ])('guards a create form changed only by %s', async (field, value) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderTicketApp('/tickets/new');

    await screen.findByRole('heading', { name: 'New ticket', level: 2 });
    await userEvent.selectOptions(screen.getByLabelText(field), value);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(confirm).toHaveBeenCalledWith('Discard your unsaved ticket changes?');
    expect(screen.getByRole('heading', { name: 'New ticket', level: 2 })).toBeInTheDocument();
  });

  it('renders ticket details as plain text and shows created and updated times', async () => {
    getTicket.mockResolvedValue({
      ...ticket,
      description: '<img src=x onerror=alert(1)>\nSecond line',
    });
    renderTicketApp(`/tickets/${ticket._id}`);

    expect(await screen.findByRole('heading', { name: ticket.title })).toBeInTheDocument();
    expect(screen.getByText(/<img src=x onerror=alert\(1\)>/)).toBeInTheDocument();
    expect(document.querySelector('img')).not.toBeInTheDocument();
    expect(screen.getByText('Created')).toBeInTheDocument();
    expect(screen.getByText('Last updated')).toBeInTheDocument();
    expect(screen.getByText('Back to tickets')).toBeInTheDocument();
  });

  it('handles invalid and unavailable ticket identifiers without exposing ownership', async () => {
    renderTicketApp('/tickets/not-an-object-id');
    expect(await screen.findByText('Ticket not found or unavailable.')).toBeInTheDocument();
    expect(getTicket).not.toHaveBeenCalled();
    expect(screen.queryByText(/createdBy|owner|belongs to/i)).not.toBeInTheDocument();
  });

  it('uses the same generic message for missing and inaccessible ticket responses', async () => {
    getTicket.mockRejectedValue({
      response: { status: 404, data: { message: 'Ticket not found.' } },
    });
    renderTicketApp(`/tickets/${ticket._id}`);

    expect(await screen.findByText('Ticket not found or unavailable.')).toBeInTheDocument();
    expect(screen.queryByText(/createdBy|owner|belongs to/i)).not.toBeInTheDocument();
  });

  it('prefills edit fields and sends only changed values', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const updatedTicket = { ...ticket, title: 'VPN access restored' };
    getTicket
      .mockResolvedValueOnce(ticket)
      .mockResolvedValueOnce(updatedTicket);
    updateTicket.mockResolvedValue(updatedTicket);
    renderTicketApp(`/tickets/${ticket._id}/edit`);

    expect(await screen.findByDisplayValue(ticket.title)).toBeInTheDocument();
    expect(screen.getByDisplayValue(ticket.description)).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Title'));
    await userEvent.type(screen.getByLabelText('Title'), updatedTicket.title);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: updatedTicket.title })).toBeInTheDocument();
    expect(updateTicket).toHaveBeenCalledWith(ticket._id, {
      title: updatedTicket.title,
    });
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('prevents an empty PATCH request when no edit fields changed', async () => {
    renderTicketApp(`/tickets/${ticket._id}/edit`);
    await screen.findByDisplayValue(ticket.title);
    fireEvent.submit(screen.getByRole('button', { name: 'Save changes' }).closest('form'));

    expect(await screen.findByText('There are no ticket changes to save.')).toBeInTheDocument();
    expect(updateTicket).not.toHaveBeenCalled();
  });

  it('cancels a delete from the confirmation dialog without calling the API', async () => {
    renderTicketApp(`/tickets/${ticket._id}`);
    await screen.findByRole('heading', { name: ticket.title });
    await userEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }));

    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent(ticket.title);
    expect(dialog).toHaveTextContent('cannot be undone');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleteTicket).not.toHaveBeenCalled();
  });

  it('dismisses the confirmation dialog with Escape and restores focus', async () => {
    renderTicketApp(`/tickets/${ticket._id}`);
    await screen.findByRole('heading', { name: ticket.title });
    const trigger = screen.getByRole('button', { name: 'Delete', exact: true });
    await userEvent.click(trigger);
    await screen.findByRole('alertdialog');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
    expect(deleteTicket).not.toHaveBeenCalled();
  });

  it('deletes only after confirmation and returns to the ticket listing', async () => {
    deleteTicket.mockResolvedValue({ message: 'Ticket deleted successfully.' });
    renderTicketApp(`/tickets/${ticket._id}`);

    await screen.findByRole('heading', { name: ticket.title });
    await userEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    expect(await screen.findByRole('heading', { name: 'Tickets', level: 2 })).toBeInTheDocument();
    expect(deleteTicket).toHaveBeenCalledOnce();
  });

  it('keeps a ticket visible after a failed deletion and reports uncertain outcome', async () => {
    deleteTicket.mockRejectedValueOnce(new Error('offline'));
    renderTicketApp('/tickets');

    await screen.findAllByText(ticket.title);
    await userEvent.click(screen.getAllByRole('button', { name: `Delete ${ticket.title}` })[0]);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('could not confirm deletion');
    expect(screen.getAllByText(ticket.title).length).toBeGreaterThan(0);
    expect(deleteTicket).toHaveBeenCalledOnce();
  });

  it('moves to the last valid page after deleting the final item on a page', async () => {
    listTickets
      .mockResolvedValueOnce(listResponse([ticket], 21, 3, 10))
      .mockResolvedValueOnce(listResponse([], 20, 3, 10))
      .mockResolvedValueOnce(listResponse([ticket], 20, 2, 10));
    deleteTicket.mockResolvedValue({ message: 'Ticket deleted successfully.' });
    renderTicketApp('/tickets?page=3&limit=10');

    await screen.findAllByText(ticket.title);
    await userEvent.click(screen.getAllByRole('button', { name: `Delete ${ticket.title}` })[0]);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    await waitFor(() => {
      expect(listTickets).toHaveBeenCalledTimes(3);
      expect(listTickets.mock.calls.at(-1)[0]).toMatchObject({ page: 2, limit: 10 });
    });
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  });
});
