export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export const DEFAULT_TICKET_VALUES = {
  title: '',
  description: '',
  priority: 'Medium',
  status: 'Open',
};

const editableFields = ['title', 'description', 'priority', 'status'];

export function normalizeTicketValues(values) {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    priority: values.priority,
    status: values.status,
  };
}

export function validateTicketValues(values) {
  const normalized = normalizeTicketValues(values);
  const errors = {};

  if (normalized.title.length < 3 || normalized.title.length > 120) {
    errors.title = 'Title must be between 3 and 120 characters.';
  }
  if (
    normalized.description.length < 10
    || normalized.description.length > 5000
  ) {
    errors.description = 'Description must be between 10 and 5000 characters.';
  }
  if (!TICKET_PRIORITIES.includes(normalized.priority)) {
    errors.priority = 'Select a valid priority.';
  }
  if (!TICKET_STATUSES.includes(normalized.status)) {
    errors.status = 'Select a valid status.';
  }

  return errors;
}

export function getChangedTicketFields(values, originalValues) {
  const normalized = normalizeTicketValues(values);
  const original = normalizeTicketValues(originalValues);

  return Object.fromEntries(
    editableFields
      .filter((field) => normalized[field] !== original[field])
      .map((field) => [field, normalized[field]]),
  );
}
