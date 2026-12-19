import Ticket from '../src/models/ticket.js';

describe('Ticket model', () => {
  it('defines required owner, timestamps, enum values, and owner listing index', () => {
    const ticket = new Ticket({
      title: ' Cannot access VPN ',
      description: ' The VPN client rejects my credentials after update. ',
      createdBy: '507f1f77bcf86cd799439011',
    });

    expect(ticket.title).toBe('Cannot access VPN');
    expect(ticket.description).toBe(
      'The VPN client rejects my credentials after update.',
    );
    expect(ticket.priority).toBe('Medium');
    expect(ticket.status).toBe('Open');
    expect(Ticket.schema.options.timestamps).toBe(true);
    expect(Ticket.schema.path('createdBy').options.ref).toBe('User');
    expect(Ticket.schema.path('createdBy').options.immutable).toBe(true);
    expect(Ticket.schema.path('priority').enumValues).toEqual([
      'Low',
      'Medium',
      'High',
      'Critical',
    ]);
    expect(Ticket.schema.path('status').enumValues).toEqual([
      'Open',
      'In Progress',
      'Resolved',
      'Closed',
    ]);
    expect(Ticket.schema.indexes()).toContainEqual([
      { createdBy: 1, createdAt: -1, _id: -1 },
      {},
    ]);
  });
});
