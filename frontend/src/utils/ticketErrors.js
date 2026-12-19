const editableFields = ['title', 'description', 'priority', 'status'];

export function isCanceledRequest(error) {
  return error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError';
}

export function getTicketFieldErrors(error) {
  const details = error.response?.data?.details;
  if (!Array.isArray(details)) return {};

  return details.reduce((errors, detail) => {
    if (
      detail
      && editableFields.includes(detail.field)
      && typeof detail.message === 'string'
      && !errors[detail.field]
    ) {
      errors[detail.field] = detail.message;
    }
    return errors;
  }, {});
}

export function getTicketErrorMessage(error, operation = 'read') {
  const status = error.response?.status;

  if (status === 401) return '';
  if (status === 403) {
    return 'This request could not be completed. Please refresh and try again.';
  }
  if (status === 404) return 'Ticket not found or unavailable.';
  if (status === 429) return 'Too many requests. Please wait and try again.';
  if (status === 400) return 'Please review the ticket information and try again.';
  if (status >= 500) {
    return operation === 'read'
      ? 'ResolveHub is temporarily unavailable. Please try again.'
      : 'The server could not confirm this change. Check the ticket before retrying.';
  }
  if (!error.response) {
    if (operation === 'create') {
      return 'We could not confirm whether the ticket was created. Check your tickets before retrying.';
    }
    if (operation === 'update') {
      return 'We could not confirm whether the changes were saved. Reload the ticket before retrying.';
    }
    if (operation === 'delete') {
      return 'We could not confirm deletion. Check the ticket list before retrying.';
    }
    return 'Unable to reach ResolveHub. Check your connection and try again.';
  }

  return 'Something went wrong. Please try again.';
}
