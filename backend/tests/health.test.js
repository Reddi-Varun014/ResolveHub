import request from 'supertest';
import app from '../src/app.js';

describe('GET /api/health', () => {
  it('returns the application health without requiring a database connection', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      application: 'ResolveHub API',
      status: 'ok',
    });
  });
});
