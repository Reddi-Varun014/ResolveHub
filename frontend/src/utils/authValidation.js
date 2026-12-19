const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const encoder = new TextEncoder();

export function validateEmail(email) {
  if (!email.trim() || !emailPattern.test(email.trim())) {
    return 'Enter a valid email address.';
  }

  return '';
}

export function validatePassword(password) {
  if (password.length < 8 || password.length > 128) {
    return 'Password must be between 8 and 128 characters.';
  }
  if (encoder.encode(password).length > 72) {
    return 'Password must not exceed 72 UTF-8 bytes.';
  }

  return '';
}

export function validateLogin(values) {
  const errors = {};
  const emailError = validateEmail(values.email);
  const passwordError = validatePassword(values.password);

  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function validateRegistration(values) {
  const errors = {};
  const nameLength = values.name.trim().length;
  const emailError = validateEmail(values.email);
  const passwordError = validatePassword(values.password);

  if (nameLength < 1 || nameLength > 80) {
    errors.name = 'Name must be between 1 and 80 characters.';
  }
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}
