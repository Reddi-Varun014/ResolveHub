import { jest } from '@jest/globals';

process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

const mockFindOne = jest.fn();
jest.unstable_mockModule('../src/models/user.js', () => ({
  default: {
    findOne: mockFindOne,
  },
}));

const { default: app } = await import('../src/app.js');
const request = (await import('supertest')).default;

const origin = 'http://localhost:5173';
const validLogin = {
  email: 'ada@example.com',
  password: 'correct horse battery',
};

describe('authentication rate limiting', () => {
  it('allows ten requests per client window and rejects the eleventh', async () => {
    for (let requestNumber = 0; requestNumber < 10; requestNumber += 1) {
      mockFindOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });

      const response = await request(app)
        .post('/api/auth/login')
        .set('Origin', origin)
        .send(validLogin);

      expect(response.status).toBe(401);
    }

    const rateLimited = await request(app)
      .post('/api/auth/login')
      .set('Origin', origin)
      .send(validLogin);

    expect(rateLimited.status).toBe(429);
    expect(mockFindOne).toHaveBeenCalledTimes(10);
  });
});
