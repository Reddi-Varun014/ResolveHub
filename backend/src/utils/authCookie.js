export const AUTH_COOKIE_NAME = 'resolvehub_token';
export const AUTH_TOKEN_TTL_SECONDS = 15 * 60;

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}
