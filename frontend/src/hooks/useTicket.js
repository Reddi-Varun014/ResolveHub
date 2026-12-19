import { useEffect, useState } from 'react';
import { getTicket } from '../services/tickets.js';
import { getTicketErrorMessage, isCanceledRequest } from '../utils/ticketErrors.js';

const objectIdPattern = /^[a-f\d]{24}$/i;

export function useTicket(id) {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({
    requestKey: '',
    ticket: null,
    error: null,
    errorStatus: null,
  });
  const isValidId = objectIdPattern.test(id ?? '');
  const requestKey = `${id}:${retryCount}`;

  useEffect(() => {
    if (!isValidId) return undefined;

    const controller = new AbortController();
    getTicket(id, { signal: controller.signal })
      .then((ticket) => {
        if (controller.signal.aborted) return;
        setResult({ requestKey, ticket, error: null, errorStatus: null });
      })
      .catch((error) => {
        if (
          controller.signal.aborted
          || isCanceledRequest(error)
          || error.response?.status === 401
        ) {
          return;
        }
        setResult({
          requestKey,
          ticket: null,
          error: getTicketErrorMessage(error),
          errorStatus: error.response?.status ?? null,
        });
      });

    return () => controller.abort();
  }, [id, isValidId, requestKey]);

  const retry = () => setRetryCount((current) => current + 1);
  if (!isValidId) {
    return {
      ticket: null,
      isLoading: false,
      error: 'Ticket not found or unavailable.',
      errorStatus: 400,
      retry,
    };
  }

  const isLoading = result.requestKey !== requestKey;
  return {
    ticket: isLoading ? null : result.ticket,
    isLoading,
    error: isLoading ? null : result.error,
    errorStatus: isLoading ? null : result.errorStatus,
    retry,
  };
}
