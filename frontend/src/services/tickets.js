import { api } from './api.js';
import { getTicketQueryParams } from '../utils/ticketQuery.js';

const editableFields = ['title', 'description', 'priority', 'status'];

function getEditablePayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('Ticket payload must be an object.');
  }

  return Object.fromEntries(
    editableFields
      .filter((field) => Object.hasOwn(payload, field))
      .map((field) => [field, payload[field]]),
  );
}

export async function listTickets(query, { signal } = {}) {
  const response = await api.get('/tickets', {
    params: getTicketQueryParams(query),
    signal,
  });
  return response.data;
}

export async function createTicket(payload) {
  const response = await api.post('/tickets', getEditablePayload(payload));
  return response.data.ticket;
}

export async function getTicket(id, { signal } = {}) {
  const response = await api.get(`/tickets/${encodeURIComponent(id)}`, { signal });
  return response.data.ticket;
}

export async function updateTicket(id, payload) {
  const editablePayload = getEditablePayload(payload);
  if (Object.keys(editablePayload).length === 0) {
    throw new TypeError('Ticket update must include an editable field.');
  }

  const response = await api.patch(
    `/tickets/${encodeURIComponent(id)}`,
    editablePayload,
  );
  return response.data.ticket;
}

export async function deleteTicket(id) {
  const response = await api.delete(`/tickets/${encodeURIComponent(id)}`);
  return response.data;
}
