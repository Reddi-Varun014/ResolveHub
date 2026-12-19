import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TICKET_VALUES,
  getChangedTicketFields,
  normalizeTicketValues,
  validateTicketValues,
} from './ticketValidation.js';

const validTicket = {
  title: 'Cannot access VPN',
  description: 'The VPN client rejects my credentials after update.',
  priority: 'High',
  status: 'In Progress',
};

describe('ticket input validation', () => {
  it('provides the backend creation defaults', () => {
    expect(DEFAULT_TICKET_VALUES).toEqual({
      title: '',
      description: '',
      priority: 'Medium',
      status: 'Open',
    });
  });

  it('trims title and description and checks the backend constraints', () => {
    expect(normalizeTicketValues({
      ...validTicket,
      title: '  Cannot access VPN  ',
      description: '  The VPN client rejects my credentials after update.  ',
    })).toEqual(validTicket);
    expect(validateTicketValues(validTicket)).toEqual({});
    expect(validateTicketValues({
      ...validTicket,
      title: ' x ',
      description: ' too short ',
      priority: 'Urgent',
      status: 'Queued',
    })).toEqual({
      title: 'Title must be between 3 and 120 characters.',
      description: 'Description must be between 10 and 5000 characters.',
      priority: 'Select a valid priority.',
      status: 'Select a valid status.',
    });
  });

  it('rejects values longer than the backend field limits', () => {
    expect(validateTicketValues({
      ...validTicket,
      title: 'x'.repeat(121),
      description: 'd'.repeat(5001),
    })).toEqual({
      title: 'Title must be between 3 and 120 characters.',
      description: 'Description must be between 10 and 5000 characters.',
    });
  });

  it('compares normalized fields and returns only editable changes', () => {
    const changed = getChangedTicketFields({
      ...validTicket,
      title: ' Cannot access VPN ',
      status: 'Resolved',
    }, validTicket);

    expect(changed).toEqual({ status: 'Resolved' });
    expect(getChangedTicketFields(validTicket, validTicket)).toEqual({});
  });
});
