const protectedPaths = [
  '/dashboard',
  '/tickets',
  '/tickets/new',
];

function isAllowedPath(pathname) {
  return protectedPaths.includes(pathname)
    || /^\/tickets\/[A-Za-z0-9_-]+(?:\/edit)?$/.test(pathname);
}

export function getSafeInternalDestination(destination) {
  if (!destination) {
    return '/dashboard';
  }

  const origin = window.location.origin;
  let url;

  try {
    if (typeof destination === 'string') {
      if (
        !destination.startsWith('/')
        || destination.startsWith('//')
        || destination.includes('\\')
      ) {
        return '/dashboard';
      }
      url = new URL(destination, origin);
    } else if (
      typeof destination === 'object'
      && typeof destination.pathname === 'string'
      && destination.pathname.startsWith('/')
      && !destination.pathname.startsWith('//')
      && !destination.pathname.includes('\\')
      && typeof (destination.search ?? '') === 'string'
      && typeof (destination.hash ?? '') === 'string'
    ) {
      url = new URL(
        `${destination.pathname}${destination.search ?? ''}${destination.hash ?? ''}`,
        origin,
      );
    } else {
      return '/dashboard';
    }
  } catch {
    return '/dashboard';
  }

  if (url.origin !== origin || !isAllowedPath(url.pathname)) {
    return '/dashboard';
  }

  return `${url.pathname}${url.search}${url.hash}`;
}
