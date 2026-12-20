const DEFAULT_CLIENT_URL = 'http://localhost:5173';
const PLACEHOLDER_SECRETS = new Set([
  'secret',
  'password',
  'changeme',
  'change-me',
  'your-secret',
  'your_secret',
  'your_jwt_secret',
  'replace_with_a_long_random_secret',
]);

const placeholderPattern = /(?:^(?:your|example|placeholder)[-_ ]?(?:jwt[-_ ]?)?(?:secret|key|token)$|(?:change|replace)[-_ ]?(?:this|me|secret))/i;

export function validateJwtSecret(secret) {
  if (typeof secret !== 'string' || secret.trim().length === 0) {
    throw new Error('JWT_SECRET must be a non-empty secret.');
  }

  const normalizedSecret = secret.trim().toLowerCase();
  if (
    PLACEHOLDER_SECRETS.has(normalizedSecret)
    || placeholderPattern.test(normalizedSecret)
  ) {
    throw new Error('JWT_SECRET must not be a known placeholder.');
  }

  if (Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be at least 32 UTF-8 bytes.');
  }

  return secret;
}

export function normalizeClientOrigin(clientUrl) {
  if (typeof clientUrl !== 'string' || clientUrl.trim().length === 0) {
    throw new Error('CLIENT_URL must be an absolute HTTP or HTTPS origin.');
  }

  const trimmedClientUrl = clientUrl.trim();
  if (trimmedClientUrl.includes('?') || trimmedClientUrl.includes('#')) {
    throw new Error(
      'CLIENT_URL must contain only an HTTP or HTTPS origin, with no path, query, or fragment.',
    );
  }

  let url;
  try {
    url = new URL(trimmedClientUrl);
  } catch {
    throw new Error('CLIENT_URL must be an absolute HTTP or HTTPS origin.');
  }

  if (
    !['http:', 'https:'].includes(url.protocol)
    || !url.hostname
    || url.username
    || url.password
    || url.pathname !== '/'
    || url.search
    || url.hash
    || url.origin === 'null'
  ) {
    throw new Error(
      'CLIENT_URL must contain only an HTTP or HTTPS origin, with no path, query, or fragment.',
    );
  }

  return url.origin;
}

export function getClientOrigin(clientUrl = process.env.CLIENT_URL || DEFAULT_CLIENT_URL) {
  return normalizeClientOrigin(clientUrl);
}
