import { describe, expect, it } from 'vitest';
import { getAuthErrorMessage, getFieldErrors } from './authErrors.js';
import { getSafeInternalDestination } from './authRedirect.js';
import { validateLogin, validatePassword, validateRegistration } from './authValidation.js';

describe('authentication form validation', () => {
  it('validates trimmed names, email, password length, and confirmation', () => {
    expect(validateRegistration({
      name: '   ',
      email: 'not-an-email',
      password: 'short',
      confirmPassword: 'different',
    })).toEqual({
      name: 'Name must be between 1 and 80 characters.',
      email: 'Enter a valid email address.',
      password: 'Password must be between 8 and 128 characters.',
      confirmPassword: 'Passwords do not match.',
    });
  });

  it('enforces the backend UTF-8 byte limit without trimming passwords', () => {
    expect(validatePassword('😀'.repeat(18))).toBe('');
    expect(validatePassword('😀'.repeat(19))).toBe('Password must not exceed 72 UTF-8 bytes.');
    expect(validateLogin({ email: ' user@example.com ', password: ' 1234567 ' })).toEqual({});
  });

  it('maps only recognized backend validation fields', () => {
    const error = {
      response: {
        data: {
          details: [
            { field: 'email', message: 'A valid email is required.' },
            { field: 'passwordHash', message: 'Private detail' },
          ],
        },
      },
    };

    expect(getFieldErrors(error, ['email', 'password'])).toEqual({
      email: 'A valid email is required.',
    });
  });

  it('uses safe messages for network, rate-limit, and server failures', () => {
    expect(getAuthErrorMessage({ response: { status: 400 } })).toMatch(/review the information/);
    expect(getAuthErrorMessage({ response: { status: 403 } })).toMatch(/could not be verified/);
    expect(getAuthErrorMessage({ response: { status: 401 } })).toMatch(/Email or password/);
    expect(getAuthErrorMessage({ response: { status: 409 } })).toMatch(/already exists/);
    expect(getAuthErrorMessage(new Error('offline'))).toMatch(/Unable to reach/);
    expect(getAuthErrorMessage({ response: { status: 429 } })).toMatch(/Too many attempts/);
    expect(getAuthErrorMessage({ response: { status: 503 } })).toMatch(/temporarily unavailable/);
  });
});

describe('safe authentication return destinations', () => {
  it('preserves approved internal destinations and query strings', () => {
    expect(getSafeInternalDestination({
      pathname: '/tickets/123/edit',
      search: '?tab=activity',
      hash: '#comments',
    })).toBe('/tickets/123/edit?tab=activity#comments');
  });

  it.each([
    'https://example.com/dashboard',
    'http://localhost/dashboard',
    '//example.com/dashboard',
    '/login',
    '/register',
    '/settings',
    '/tickets/../dashboard',
    '/\\example.com/dashboard',
  ])('rejects unsafe or unapproved destination %s', (destination) => {
    expect(getSafeInternalDestination(destination)).toBe('/dashboard');
  });
});
