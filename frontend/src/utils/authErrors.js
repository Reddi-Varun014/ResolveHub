const safeMessages = {
  400: 'Please review the information and try again.',
  401: 'Email or password is incorrect.',
  403: 'This request could not be verified. Please refresh and try again.',
  409: 'An account with this email already exists.',
  429: 'Too many attempts. Please wait a few minutes and try again.',
};

export function getAuthErrorMessage(error) {
  const status = error.response?.status;

  if (status === 429) return safeMessages[429];
  if (status >= 500) {
    return 'ResolveHub is temporarily unavailable. Please try again.';
  }
  if (status in safeMessages) return safeMessages[status];
  if (!error.response) {
    return 'Unable to reach ResolveHub. Check your connection and try again.';
  }

  return 'Something went wrong. Please try again.';
}

export function getFieldErrors(error, allowedFields) {
  const details = error.response?.data?.details;
  if (!Array.isArray(details)) return {};

  return details.reduce((errors, detail) => {
    if (
      detail
      && allowedFields.includes(detail.field)
      && typeof detail.message === 'string'
      && !errors[detail.field]
    ) {
      errors[detail.field] = detail.message;
    }
    return errors;
  }, {});
}
