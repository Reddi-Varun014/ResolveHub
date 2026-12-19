import { jest } from '@jest/globals';

process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';

const mockCreate = jest.fn();
const mockFindOne = jest.fn();
const mockFindById = jest.fn();

jest.unstable_mockModule('../src/models/user.js', () => ({
  default: {
    create: mockCreate,
    findOne: mockFindOne,
    findById: mockFindById,
  },
}));

const { default: app } = await import('../src/app.js');
const bcrypt = (await import('bcryptjs')).default;
const jwt = (await import('jsonwebtoken')).default;
const { AUTH_COOKIE_NAME } = await import('../src/utils/authCookie.js');
const request = (await import('supertest')).default;

const origin = 'http://localhost:5173';
const user = {
  _id: 'user-123',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
};

function authRequest(method, path) {
  return request(app)[method](path).set('Origin', origin);
}

function tokenCookieFrom(response) {
  const setCookie = response.headers['set-cookie'][0];
  return setCookie.split(';')[0];
}

describe('user authentication API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NODE_ENV = 'test';
  });

  it('registers a user, sets an HttpOnly cookie, and never returns credentials', async () => {
    mockFindOne.mockResolvedValue(null);
    mockCreate.mockResolvedValue(user);

    const response = await authRequest('post', '/api/auth/register').send({
      name: '  Ada Lovelace  ',
      email: ' ADA@EXAMPLE.COM ',
      password: 'correct horse battery',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: 'user-123',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|token/);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ada@example.com' }),
    );
    expect(mockCreate.mock.calls[0][0].passwordHash).not.toBe(
      'correct horse battery',
    );
    const cookie = response.headers['set-cookie'][0];
    expect(cookie).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toContain('Secure');
  });

  it('rejects duplicate email addresses before creating an account', async () => {
    mockFindOne.mockResolvedValue(user);

    const response = await authRequest('post', '/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct horse battery',
    });

    expect(response.status).toBe(409);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('handles a duplicate email uniqueness race from MongoDB', async () => {
    mockFindOne.mockResolvedValue(null);
    mockCreate.mockRejectedValue({ code: 11000 });

    const response = await authRequest('post', '/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct horse battery',
    });

    expect(response.status).toBe(409);
  });

  it('rejects invalid registration input and passwords over bcrypt byte limit', async () => {
    const invalidInput = await authRequest('post', '/api/auth/register').send({
      name: ' ',
      email: 'not-an-email',
      password: 'short',
    });
    const overlongBytes = await authRequest('post', '/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: '😀'.repeat(19),
    });

    expect(invalidInput.status).toBe(400);
    expect(overlongBytes.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('rejects state-changing requests from an untrusted origin', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Origin', 'https://attacker.example')
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'correct horse battery',
      });

    expect(response.status).toBe(403);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('logs in with a correct password and returns no hash or token', async () => {
    const passwordHash = await bcrypt.hash('correct horse battery', 4);
    mockFindOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({ ...user, passwordHash }),
    });

    const response = await authRequest('post', '/api/auth/login').send({
      email: ' ADA@EXAMPLE.COM ',
      password: 'correct horse battery',
    });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('ada@example.com');
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|token/);
    expect(mockFindOne).toHaveBeenCalledWith({ email: 'ada@example.com' });
    expect(mockFindOne.mock.results[0].value.select).toHaveBeenCalledWith(
      '+passwordHash',
    );
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
  });

  it('rejects an incorrect password with a generic authentication error', async () => {
    const passwordHash = await bcrypt.hash('correct horse battery', 4);
    mockFindOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({ ...user, passwordHash }),
    });

    const response = await authRequest('post', '/api/auth/login').send({
      email: 'ada@example.com',
      password: 'incorrect password',
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid email or password.');
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('returns the authenticated user profile without a password hash', async () => {
    mockFindById.mockResolvedValue(user);
    const token = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
      expiresIn: '1m',
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: 'user-123',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|token/);
    expect(mockFindById).toHaveBeenCalledWith(user._id);
  });

  it('rejects missing, invalid, and expired JWT cookies', async () => {
    const missing = await request(app).get('/api/auth/me');
    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=not-a-jwt`);
    const expiredToken = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
      expiresIn: -1,
    });
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${expiredToken}`);

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
    expect(expired.status).toBe(401);
    expect(expired.body.message).toMatch(/expired/i);
    expect(mockFindById).not.toHaveBeenCalled();
  });

  it('logs out and clears the cookie with matching security attributes', async () => {
    const response = await authRequest('post', '/api/auth/logout');

    expect(response.status).toBe(200);
    const cookie = response.headers['set-cookie'][0];
    expect(cookie).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970');
  });

  it('marks the auth cookie Secure in production', async () => {
    process.env.NODE_ENV = 'production';
    mockFindOne.mockResolvedValue(null);
    mockCreate.mockResolvedValue(user);

    const response = await authRequest('post', '/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct horse battery',
    });

    expect(response.status).toBe(201);
    expect(response.headers['set-cookie'][0]).toContain('Secure');
  });
});
