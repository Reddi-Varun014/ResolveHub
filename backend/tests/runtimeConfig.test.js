import { describe, expect, it } from '@jest/globals';
import {
  getClientOrigin,
  normalizeClientOrigin,
  validateJwtSecret,
} from '../src/config/runtimeConfig.js';

describe('runtime configuration validation', () => {
  it('accepts a secret at the 32-byte boundary and counts UTF-8 bytes', () => {
    expect(validateJwtSecret('a'.repeat(32))).toBe('a'.repeat(32));
    expect(Buffer.byteLength('é'.repeat(16), 'utf8')).toBe(32);
    expect(validateJwtSecret('é'.repeat(16))).toBe('é'.repeat(16));
  });

  it.each([
    undefined,
    '',
    ' \t\n ',
    'short-secret',
    'replace_with_a_long_random_secret',
    '  REPLACE_WITH_A_LONG_RANDOM_SECRET ',
    'your_jwt_secret',
    'change-this-secret',
  ])('rejects missing, short, blank, or placeholder JWT secrets', (secret) => {
    expect(() => validateJwtSecret(secret)).toThrow(/JWT_SECRET/);
  });

  it('normalizes valid HTTP and HTTPS origins with optional trailing slashes', () => {
    expect(normalizeClientOrigin('http://localhost:5173/'))
      .toBe('http://localhost:5173');
    expect(getClientOrigin('https://resolvehub.example'))
      .toBe('https://resolvehub.example');
  });

  it.each([
    undefined,
    null,
    '',
    'not a URL',
    'ftp://resolvehub.example',
    'file:///tmp/resolvehub',
    'https://user:password@resolvehub.example',
    'https://resolvehub.example/app',
    'https://resolvehub.example?mode=test',
    'https://resolvehub.example#section',
    '*',
  ])('rejects malformed or unsupported CLIENT_URL values', (clientUrl) => {
    expect(() => normalizeClientOrigin(clientUrl)).toThrow(/CLIENT_URL/);
  });
});
