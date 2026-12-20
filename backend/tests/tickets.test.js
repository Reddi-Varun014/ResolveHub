import { jest } from '@jest/globals';

process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
process.env.CLIENT_URL = 'http://localhost:5173/';
process.env.NODE_ENV = 'test';

const userId = '507f1f77bcf86cd799439011';
const ticketId = '507f191e810c19729de860ea';
const otherUserId = '507f1f77bcf86cd799439012';

const mockTicketCreate = jest.fn();
const mockTicketFind = jest.fn();
const mockTicketCountDocuments = jest.fn();
const mockTicketFindOne = jest.fn();
const mockTicketFindOneAndUpdate = jest.fn();
const mockTicketFindOneAndDelete = jest.fn();
const mockUserFindById = jest.fn();

jest.unstable_mockModule('../src/models/ticket.js', () => ({
  default: {
    create: mockTicketCreate,
    find: mockTicketFind,
    countDocuments: mockTicketCountDocuments,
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

function mockTicketList({ tickets = [ticket], total = tickets.length } = {}) {
  const limit = jest.fn().mockResolvedValue(tickets);
  const skip = jest.fn().mockReturnValue({ limit });
  const sort = jest.fn().mockReturnValue({ skip });

  mockTicketFind.mockReturnValue({ sort });
  mockTicketCountDocuments.mockResolvedValue(total);

  return { sort, skip, limit };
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

  it('uses the normalized configured origin for credentialed CORS and mutations', async () => {
    mockTicketCreate.mockResolvedValue(ticket);

    const response = await authorized('post', '/api/tickets').send({
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
      priority: 'High',
    });

    expect(response.status).toBe(201);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('lists only tickets owned by the authenticated user in deterministic order', async () => {
    const { sort, skip, limit } = mockTicketList();

    const response = await authorized('get', '/api/tickets');

    expect(response.status).toBe(200);
    expect(response.body.tickets).toHaveLength(1);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    expect(mockTicketFind).toHaveBeenCalledWith({ createdBy: userId });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(skip).toHaveBeenCalledWith(0);
    expect(limit).toHaveBeenCalledWith(20);
    expect(mockTicketCountDocuments).toHaveBeenCalledWith(
      mockTicketFind.mock.calls[0][0],
    );
  });

  it('searches title and description using escaped literal text', async () => {
    mockTicketList();

    const response = await authorized('get', '/api/tickets')
      .query({ search: '  vpn.*(x)  ' });

    expect(response.status).toBe(200);
    expect(mockTicketFind).toHaveBeenCalledWith({
      createdBy: userId,
      $or: [
        { title: { $regex: 'vpn\\.\\*\\(x\\)', $options: 'i' } },
        { description: { $regex: 'vpn\\.\\*\\(x\\)', $options: 'i' } },
      ],
    });
  });

  it('rejects empty, whitespace-only, and oversized search values', async () => {
    const empty = await authorized('get', '/api/tickets').query({ search: '' });
    const whitespace = await authorized('get', '/api/tickets')
      .query({ search: '   ' });
    const oversized = await authorized('get', '/api/tickets')
      .query({ search: 'a'.repeat(101) });

    expect(empty.status).toBe(400);
    expect(whitespace.status).toBe(400);
    expect(oversized.status).toBe(400);
    expect(mockTicketFind).not.toHaveBeenCalled();
  });

  it('filters by status and priority individually and together with search', async () => {
    const filteredParams = [
      { status: 'Resolved' },
      { priority: 'Critical' },
      { status: 'In Progress', priority: 'High', search: 'vpn' },
    ];

    for (const params of filteredParams) {
      mockTicketList();
      const response = await authorized('get', '/api/tickets').query(params);

      expect(response.status).toBe(200);
      expect(mockTicketFind).toHaveBeenLastCalledWith(
        expect.objectContaining({
          createdBy: userId,
          ...(params.status && { status: params.status }),
          ...(params.priority && { priority: params.priority }),
        }),
      );
    }

    expect(mockTicketFind.mock.calls[2][0].$or).toHaveLength(2);
  });

  it('supports newest and oldest sorting with deterministic tie-breaks', async () => {
    const newest = mockTicketList();
    const newestResponse = await authorized('get', '/api/tickets')
      .query({ sort: 'newest' });
    const oldest = mockTicketList();
    const oldestResponse = await authorized('get', '/api/tickets')
      .query({ sort: 'oldest' });

    expect(newestResponse.status).toBe(200);
    expect(oldestResponse.status).toBe(200);
    expect(newest.sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(oldest.sort).toHaveBeenCalledWith({ createdAt: 1, _id: 1 });
  });

  it('supports custom pagination and returns empty results for valid out-of-range pages', async () => {
    const customPagination = mockTicketList({ tickets: [ticket], total: 45 });
    const customResponse = await authorized('get', '/api/tickets')
      .query({ page: 3, limit: 10 });

    expect(customResponse.status).toBe(200);
    expect(customPagination.skip).toHaveBeenCalledWith(20);
    expect(customPagination.limit).toHaveBeenCalledWith(10);
    expect(customResponse.body.pagination).toEqual({
      page: 3,
      limit: 10,
      total: 45,
      totalPages: 5,
    });

    const outOfRange = mockTicketList({ tickets: [], total: 21 });
    const outOfRangeResponse = await authorized('get', '/api/tickets')
      .query({ page: 3, limit: 10 });

    expect(outOfRangeResponse.status).toBe(200);
    expect(outOfRangeResponse.body.tickets).toEqual([]);
    expect(outOfRangeResponse.body.pagination.totalPages).toBe(3);
    expect(outOfRange.skip).toHaveBeenCalledWith(20);
  });

  it('accepts the maximum safe page and pagination offset boundaries', async () => {
    const maxPage = mockTicketList({ tickets: [], total: 0 });
    const maxPageResponse = await authorized('get', '/api/tickets')
      .query({ page: 10000, limit: 1 });
    const maxOffset = mockTicketList({ tickets: [], total: 0 });
    const maxOffsetResponse = await authorized('get', '/api/tickets')
      .query({ page: 1001, limit: 100 });

    expect(maxPageResponse.status).toBe(200);
    expect(maxPage.skip).toHaveBeenCalledWith(9999);
    expect(maxOffsetResponse.status).toBe(200);
    expect(maxOffset.skip).toHaveBeenCalledWith(100000);
  });

  it('rejects pagination values outside the specified page, limit, and offset bounds', async () => {
    const invalidQueries = [
      { page: '0' },
      { page: '-1' },
      { page: '1.5' },
      { page: '1e2' },
      { page: '10001' },
      { page: '9007199254740992' },
      { limit: '0' },
      { limit: '101' },
      { page: '1002', limit: '100' },
    ];

    for (const params of invalidQueries) {
      const response = await authorized('get', '/api/tickets').query(params);
      expect(response.status).toBe(400);
    }

    expect(mockTicketFind).not.toHaveBeenCalled();
    expect(mockTicketCountDocuments).not.toHaveBeenCalled();
  });

  it('rejects repeated, non-scalar, unknown, and NoSQL operator query parameters', async () => {
    const repeated = await request(app)
      .get('/api/tickets?page=1&page=2')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor()}`);
    const nonScalar = await request(app)
      .get('/api/tickets?search%5B%24ne%5D=value')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor()}`);
    const unknown = await request(app)
      .get('/api/tickets?unexpected=value')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor()}`);
    const operator = await request(app)
      .get('/api/tickets?status=%24ne')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor()}`);

    expect(repeated.status).toBe(400);
    expect(nonScalar.status).toBe(400);
    expect(unknown.status).toBe(400);
    expect(operator.status).toBe(400);
    expect(mockTicketFind).not.toHaveBeenCalled();
  });

  it('uses identical owner-scoped criteria for list retrieval and total counts', async () => {
    mockTicketList();

    const response = await authorized('get', '/api/tickets')
      .query({ status: 'Open', priority: 'High', search: 'vpn' });

    expect(response.status).toBe(200);
    const ticketFilter = mockTicketFind.mock.calls[0][0];
    const countFilter = mockTicketCountDocuments.mock.calls[0][0];
    expect(ticketFilter).toEqual(countFilter);
    expect(ticketFilter.createdBy).toBe(userId);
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

    const update = await authorized(
      'patch',
      `/api/tickets/${ticketId}`,
      otherUserId,
    ).send({ status: 'Closed' });
    const remove = await authorized(
      'delete',
      `/api/tickets/${ticketId}`,
      otherUserId,
    );

    expect(update.status).toBe(404);
    expect(remove.status).toBe(404);
    expect(mockTicketFindOneAndUpdate).toHaveBeenCalledWith(
      { _id: ticketId, createdBy: otherUserId },
      { $set: { status: 'Closed' } },
      { new: true, runValidators: true },
    );
    expect(mockTicketFindOneAndDelete).toHaveBeenCalledWith({
      _id: ticketId,
      createdBy: otherUserId,
    });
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

  it.each([
    ['post', '/api/tickets', {
      title: 'Cannot access VPN',
      description: 'The VPN client rejects my credentials after update.',
    }],
    ['patch', `/api/tickets/${ticketId}`, { status: 'Closed' }],
    ['delete', `/api/tickets/${ticketId}`, undefined],
  ])('rejects missing and unauthorized origins for %s %s', async (method, path, body) => {
    for (const originHeader of [undefined, 'null', 'https://attacker.example']) {
      let apiRequest = request(app)[method](path)
        .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor()}`);
      if (originHeader !== undefined) {
        apiRequest = apiRequest.set('Origin', originHeader);
      }
      if (body !== undefined) apiRequest = apiRequest.send(body);

      const response = await apiRequest;
      expect(response.status).toBe(403);
    }

    expect(mockTicketCreate).not.toHaveBeenCalled();
    expect(mockTicketFindOneAndUpdate).not.toHaveBeenCalled();
    expect(mockTicketFindOneAndDelete).not.toHaveBeenCalled();
  });

  it('rejects unauthorized, missing, and null origins on auth mutations', async () => {
    const cases = [
      ['register', 'https://attacker.example', {
        name: 'ResolveHub User',
        email: 'user@example.com',
        password: 'correct horse battery',
      }],
      ['login', undefined, {
        email: 'user@example.com',
        password: 'correct horse battery',
      }],
      ['logout', 'null', undefined],
    ];

    for (const [endpoint, originHeader, body] of cases) {
      let apiRequest = request(app).post(`/api/auth/${endpoint}`);
      if (originHeader !== undefined) {
        apiRequest = apiRequest.set('Origin', originHeader);
      }
      if (body) apiRequest = apiRequest.send(body);

      const response = await apiRequest;
      expect(response.status).toBe(403);
      expect(response.body.message).toBe('Request origin is not allowed.');
    }

    expect(mockTicketCreate).not.toHaveBeenCalled();
  });
});
