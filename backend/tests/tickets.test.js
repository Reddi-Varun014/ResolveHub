import { jest } from '@jest/globals';

process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

const userId = '507f1f77bcf86cd799439011';
const ticketId = '507f191e810c19729de860ea';
const otherUserId = '507f1f77bcf86cd799439012';

const mockTicketCreate = jest.fn();
const mockTicketFind = jest.fn();
const mockTicketFindOne = jest.fn();
const mockTicketFindOneAndUpdate = jest.fn();
const mockTicketFindOneAndDelete = jest.fn();
const mockUserFindById = jest.fn();

jest.unstable_mockModule('../src/models/ticket.js', () => ({
  default: {
    create: mockTicketCreate,
    find: mockTicketFind,
    findOne: mockTicketFindOne,
    findOneAndUpdate: mockTicketFindOneAndUpdate,
    findOneAndDelete: mockTicketFindOneAndDelete,
  },
}));

jest.unstable_mockModule('../src/models/user.js', () => ({
  default: {
    findById: mockUserFindById,
  },
}));

const { default: app } = await import('../src/app.js');
const jwt = (await import('jsonwebtoken')).default;
const { AUTH_COOKIE_NAME } = await import('../src/utils/authCookie.js');
const request = (await import('supertest')).default;

const origin = 'http://localhost:5173';
const user = {
  _id: userId,
  name: 'ResolveHub User',
  email: 'user@example.com',
};
const ticket = {
  _id: ticketId,
  title: 'Cannot access VPN',
  description: 'The VPN client rejects my credentials after update.',
  priority: 'High',
  status: 'Open',
  createdBy: userId,
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-01T10:00:00.000Z'),
};

function tokenFor(sub = userId) {
  return jwt.sign({ sub }, process.env.JWT_SECRET, { expiresIn: '5m' });
}

function authorized(method, path, sub = userId) {
  return request(app)[method](path)
    .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor(sub)}`)
    .set('Origin', origin);
}

describe('ticket management API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserFindById.mockImplementation((id) =>
      id === otherUserId ? { ...user, _id: otherUserId } : user,
    );
  });

  it('rejects a client-supplied owner on ticket creation', async () => {
    mockTicketCreate.mockResolvedValue(ticket);

    const response = await authorized('post', '/api/tickets').send({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      priority: 'High',
      createdBy: otherUserId,
    });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe('error');
    expect(mockTicketCreate).not.toHaveBeenCalled();
  });

  it('creates an owned ticket and uses authenticated identity for createdBy', async () => {
    mockTicketCreate.mockResolvedValue(ticket);

    const response = await authorized('post', '/api/tickets').send({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      priority: 'High',
    });

    expect(response.status).toBe(201);
    expect(mockTicketCreate).toHaveBeenCalledWith({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      priority: 'High',
      createdBy: userId,
    });
    expect(response.body.ticket.createdBy).toBe(userId);
  });

  it('lists only tickets owned by the authenticated user in deterministic order', async () => {
    const sort = jest.fn().mockResolvedValue([ticket]);
    mockTicketFind.mockReturnValue({ sort });

    const response = await authorized('get', '/api/tickets');

    expect(response.status).toBe(200);
    expect(response.body.tickets).toHaveLength(1);
    expect(mockTicketFind).toHaveBeenCalledWith({ createdBy: userId });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
  });

  it('retrieves a specific ticket scoped to the authenticated owner', async () => {
    mockTicketFindOne.mockResolvedValue(ticket);

    const response = await authorized('get', `/api/tickets/${ticketId}`);

    expect(response.status).toBe(200);
    expect(response.body.ticket._id).toBe(ticketId);
    expect(mockTicketFindOne).toHaveBeenCalledWith({
      _id: ticketId,
      createdBy: userId,
    });
  });

  it('updates only allowed fields on a ticket owned by the authenticated user', async () => {
    mockTicketFindOneAndUpdate.mockResolvedValue({
      ...ticket,
      status: 'In Progress',
    });

    const response = await authorized(
      'patch',
      `/api/tickets/${ticketId}`,
    ).send({ status: 'In Progress' });

    expect(response.status).toBe(200);
    expect(response.body.ticket.status).toBe('In Progress');
    expect(mockTicketFindOneAndUpdate).toHaveBeenCalledWith(
      { _id: ticketId, createdBy: userId },
      { $set: { status: 'In Progress' } },
      { new: true, runValidators: true },
    );
  });

  it('deletes only an owned ticket', async () => {
    mockTicketFindOneAndDelete.mockResolvedValue(ticket);

    const response = await authorized(
      'delete',
      `/api/tickets/${ticketId}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Ticket deleted successfully.');
    expect(mockTicketFindOneAndDelete).toHaveBeenCalledWith({
      _id: ticketId,
      createdBy: userId,
    });
  });

  it('rejects missing and invalid authentication', async () => {
    const missing = await request(app).get('/api/tickets');
    const invalid = await request(app)
      .get('/api/tickets')
      .set('Cookie', `${AUTH_COOKIE_NAME}=invalid-token`);

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
    expect(mockTicketFind).not.toHaveBeenCalled();
  });

  it('rejects invalid create input and priority/status values', async () => {
    const shortFields = await authorized('post', '/api/tickets').send({
      title: 'x',
      description: 'short',
    });
    const invalidPriority = await authorized('post', '/api/tickets').send({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      priority: 'Urgent',
    });
    const invalidStatus = await authorized('post', '/api/tickets').send({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      status: 'Pending',
    });

    expect(shortFields.status).toBe(400);
    expect(invalidPriority.status).toBe(400);
    expect(invalidStatus.status).toBe(400);
    expect(mockTicketCreate).not.toHaveBeenCalled();
  });

  it('rejects invalid ObjectId parameters before database queries', async () => {
    const response = await authorized('get', '/api/tickets/not-an-object-id');

    expect(response.status).toBe(400);
    expect(mockTicketFindOne).not.toHaveBeenCalled();
  });

  it('returns the same 404 for nonexistent and another user’s ticket', async () => {
    mockTicketFindOne.mockResolvedValue(null);

    const nonexistent = await authorized('get', `/api/tickets/${ticketId}`);
    const anotherUsersTicket = await authorized(
      'get',
      `/api/tickets/${ticketId}`,
      otherUserId,
    );

    expect(nonexistent.status).toBe(404);
    expect(anotherUsersTicket.status).toBe(404);
    expect(nonexistent.body).toEqual(anotherUsersTicket.body);
    expect(mockTicketFindOne).toHaveBeenNthCalledWith(
      2,
      { _id: ticketId, createdBy: otherUserId },
    );
  });

  it('returns 404 when an update or delete targets another user’s ticket', async () => {
    mockTicketFindOneAndUpdate.mockResolvedValue(null);
    mockTicketFindOneAndDelete.mockResolvedValue(null);

    const update = await authorized('patch', `/api/tickets/${ticketId}`).send({
      status: 'Closed',
    });
    const remove = await authorized('delete', `/api/tickets/${ticketId}`);

    expect(update.status).toBe(404);
    expect(remove.status).toBe(404);
    expect(mockTicketFindOneAndUpdate).toHaveBeenCalledWith(
      { _id: ticketId, createdBy: userId },
      { $set: { status: 'Closed' } },
      { new: true, runValidators: true },
    );
  });

  it('rejects attempts to modify owner or protected fields and empty updates', async () => {
    const ownerChange = await authorized('patch', `/api/tickets/${ticketId}`).send({
      createdBy: otherUserId,
      status: 'Resolved',
    });
    const protectedField = await authorized('patch', `/api/tickets/${ticketId}`).send({
      _id: otherUserId,
    });
    const empty = await authorized('patch', `/api/tickets/${ticketId}`).send({});

    expect(ownerChange.status).toBe(400);
    expect(protectedField.status).toBe(400);
    expect(empty.status).toBe(400);
    expect(mockTicketFindOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects invalid update enum values and unknown fields', async () => {
    const invalidStatus = await authorized('patch', `/api/tickets/${ticketId}`).send({
      status: 'Queued',
    });
    const invalidPriority = await authorized('patch', `/api/tickets/${ticketId}`).send({
      priority: 'Urgent',
    });
    const unknownField = await authorized('patch', `/api/tickets/${ticketId}`).send({
      assignedTo: userId,
    });

    expect(invalidStatus.status).toBe(400);
    expect(invalidPriority.status).toBe(400);
    expect(unknownField.status).toBe(400);
    expect(mockTicketFindOneAndUpdate).not.toHaveBeenCalled();
  });

  it('requires an allowed Origin for state-changing ticket requests', async () => {
    const response = await request(app)
      .post('/api/tickets')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor()}`)
      .set('Origin', 'https://attacker.example')
      .send({
        title: 'Cannot access VPN',
        description: 'The VPN client rejects my credentials after update.',
      });

    expect(response.status).toBe(403);
    expect(mockTicketCreate).not.toHaveBeenCalled();
  });
});
