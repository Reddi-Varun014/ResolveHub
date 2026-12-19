import { jest } from '@jest/globals';

process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

const userId = '507f1f77bcf86cd799439011';
const otherUserId = '507f1f77bcf86cd799439012';
const mockAggregate = jest.fn();
const mockUserFindById = jest.fn();

jest.unstable_mockModule('../src/models/ticket.js', () => ({
  default: {
    aggregate: mockAggregate,
  },
}));

jest.unstable_mockModule('../src/models/user.js', () => ({
  default: {
    findById: mockUserFindById,
  },
}));

const { default: app } = await import('../src/app.js');
const jwt = (await import('jsonwebtoken')).default;
const mongoose = (await import('mongoose')).default;
const { AUTH_COOKIE_NAME } = await import('../src/utils/authCookie.js');
const request = (await import('supertest')).default;

const counts = {
  total: 9,
  status0: 3,
  status1: 2,
  status2: 2,
  status3: 2,
  priority0: 1,
  priority1: 3,
  priority2: 4,
  priority3: 1,
};

function tokenFor(sub = userId) {
  return jwt.sign({ sub }, process.env.JWT_SECRET, { expiresIn: '5m' });
}

function dashboardRequest(sub = userId) {
  return request(app)
    .get('/api/dashboard/stats')
    .set('Cookie', `${AUTH_COOKIE_NAME}=${tokenFor(sub)}`);
}

describe('GET /api/dashboard/stats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserFindById.mockImplementation((id) => ({ _id: id }));
  });

  it('requires authentication', async () => {
    const response = await request(app).get('/api/dashboard/stats');

    expect(response.status).toBe(401);
    expect(mockAggregate).not.toHaveBeenCalled();
  });

  it('returns total, status, and priority counts for the authenticated owner', async () => {
    mockAggregate.mockResolvedValue([counts]);

    const response = await dashboardRequest();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      stats: {
        total: 9,
        byStatus: {
          Open: 3,
          'In Progress': 2,
          Resolved: 2,
          Closed: 2,
        },
        byPriority: {
          Low: 1,
          Medium: 3,
          High: 4,
          Critical: 1,
        },
      },
    });

    const pipeline = mockAggregate.mock.calls[0][0];
    expect(pipeline[0].$match.createdBy).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(pipeline[0].$match.createdBy.toString()).toBe(userId);
  });

  it('returns zero-filled statistics when the authenticated user has no tickets', async () => {
    mockAggregate.mockResolvedValue([]);

    const response = await dashboardRequest();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      stats: {
        total: 0,
        byStatus: {
          Open: 0,
          'In Progress': 0,
          Resolved: 0,
          Closed: 0,
        },
        byPriority: {
          Low: 0,
          Medium: 0,
          High: 0,
          Critical: 0,
        },
      },
    });
  });

  it('isolates aggregation results by each authenticated user ObjectId', async () => {
    mockAggregate.mockResolvedValue([]);

    const first = await dashboardRequest(userId);
    const second = await dashboardRequest(otherUserId);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(mockAggregate).toHaveBeenNthCalledWith(
      1,
      expect.arrayContaining([
        { $match: { createdBy: new mongoose.Types.ObjectId(userId) } },
        expect.any(Object),
      ]),
    );
    expect(mockAggregate.mock.calls[1][0][0].$match.createdBy.toString())
      .toBe(otherUserId);
    expect(mockAggregate.mock.calls[0][0][0].$match.createdBy.toString())
      .not.toBe(otherUserId);
  });
});
