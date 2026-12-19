import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';
import {
  getCurrentUser,
  login,
  logout,
  register,
} from './auth.js';

const user = { id: 'user-1', name: 'Ada Lovelace', email: 'ada@example.com' };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('authentication API service', () => {
  it('uses the cookie-enabled centralized client and existing timeout', () => {
    expect(api.defaults.withCredentials).toBe(true);
    expect(api.defaults.timeout).toBe(15000);
  });

  it('matches registration, login, session, and logout API contracts', async () => {
    const post = vi.spyOn(api, 'post');
    const get = vi.spyOn(api, 'get');
    post
      .mockResolvedValueOnce({ data: { user } })
      .mockResolvedValueOnce({ data: { user } })
      .mockResolvedValueOnce({ data: { message: 'Logged out successfully.' } });
    get.mockResolvedValueOnce({ data: { user } });
    const controller = new AbortController();
    const registrationPayload = {
      name: user.name,
      email: user.email,
      password: 'password123',
    };

    await expect(register(registrationPayload)).resolves.toEqual(user);
    await expect(login({ email: user.email, password: 'password123' })).resolves.toEqual(user);
    await expect(getCurrentUser({ signal: controller.signal })).resolves.toEqual(user);
    await logout();

    expect(post).toHaveBeenNthCalledWith(1, '/auth/register', registrationPayload);
    expect(post).toHaveBeenNthCalledWith(2, '/auth/login', {
      email: user.email,
      password: 'password123',
    });
    expect(get).toHaveBeenCalledWith('/auth/me', { signal: controller.signal });
    expect(post).toHaveBeenNthCalledWith(3, '/auth/logout');
    expect(registrationPayload).not.toHaveProperty('confirmPassword');
  });
});
