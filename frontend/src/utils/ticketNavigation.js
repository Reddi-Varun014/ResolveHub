import { getSafeInternalDestination } from './authRedirect.js';

export function getTicketListReturnTo(destination) {
  const safeDestination = getSafeInternalDestination(destination);

  try {
    const url = new URL(safeDestination, window.location.origin);
    if (url.pathname === '/tickets') {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    return '/tickets';
  }

  return '/tickets';
}
