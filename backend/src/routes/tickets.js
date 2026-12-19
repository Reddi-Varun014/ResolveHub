import { Router } from 'express';
import { body, matchedData, param, query } from 'express-validator';
import {
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  updateTicket,
} from '../controllers/ticketController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireSameOrigin } from '../middleware/requireSameOrigin.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const CREATE_FIELDS = new Set(['title', 'description', 'priority', 'status']);
const UPDATE_FIELDS = CREATE_FIELDS;
const TICKET_QUERY_FIELDS = new Set([
  'search',
  'status',
  'priority',
  'sort',
  'page',
  'limit',
]);

function rejectUnknownFields(allowedFields) {
  return body().custom((_, { req }) => {
    if (
      req.body === null
      || typeof req.body !== 'object'
      || Array.isArray(req.body)
    ) {
      throw new Error('Request body must be a JSON object.');
    }

    const unexpectedFields = Object.keys(req.body).filter(
      (field) => !allowedFields.has(field),
    );

    if (unexpectedFields.length > 0) {
      throw new Error(
        `Unexpected or protected fields: ${unexpectedFields.join(', ')}.`,
      );
    }

    return true;
  });
}

function ticketIdValidation() {
  return param('id').isMongoId().withMessage('Ticket ID must be a valid MongoDB ObjectId.');
}

function paginationOffsetValidation() {
  return query().custom((_, { req }) => {
    const values = matchedData(req, { locations: ['query'] });
    const page = values.page ?? 1;
    const limit = values.limit ?? 20;
    const offset = (page - 1) * limit;

    if (Number.isSafeInteger(offset) && offset <= 100000) {
      return true;
    }

    throw new Error('Pagination offset must not exceed 100000.');
  });
}

const ticketQueryShapeValidation = query().custom((_, { req }) => {
  for (const [key, value] of Object.entries(req.query)) {
    if (!TICKET_QUERY_FIELDS.has(key)) {
      throw new Error(`Unknown query parameter: ${key}.`);
    }

    if (typeof value !== 'string') {
      throw new Error(`Query parameter "${key}" must be a single value.`);
    }
  }

  return true;
});

const listQueryValidations = [
  ticketQueryShapeValidation,
  query('search')
    .optional()
    .isString()
    .withMessage('Search must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Search must not be empty.')
    .bail()
    .isLength({ max: 100 })
    .withMessage('Search must not exceed 100 characters.'),
  query('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}.`),
  query('priority')
    .optional()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}.`),
  query('sort')
    .optional()
    .isIn(['newest', 'oldest'])
    .withMessage('Sort must be either "newest" or "oldest".'),
  query('page')
    .optional()
    .isString()
    .withMessage('Page must be a single integer value.')
    .bail()
    .matches(/^\d+$/)
    .withMessage('Page must be a positive whole number.')
    .bail()
    .toInt()
    .custom(Number.isSafeInteger)
    .withMessage('Page must be a safe integer.')
    .bail()
    .isInt({ min: 1, max: 10000 })
    .withMessage('Page must be between 1 and 10000.'),
  query('limit')
    .optional()
    .isString()
    .withMessage('Limit must be a single integer value.')
    .bail()
    .matches(/^\d+$/)
    .withMessage('Limit must be a positive whole number.')
    .bail()
    .toInt()
    .custom(Number.isSafeInteger)
    .withMessage('Limit must be a safe integer.')
    .bail()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
  paginationOffsetValidation(),
  validateRequest,
];

const titleValidation = body('title')
  .isString()
  .withMessage('Title must be a string.')
  .bail()
  .trim()
  .isLength({ min: 3, max: 120 })
  .withMessage('Title must be between 3 and 120 characters.');

const descriptionValidation = body('description')
  .isString()
  .withMessage('Description must be a string.')
  .bail()
  .trim()
  .isLength({ min: 10, max: 5000 })
  .withMessage('Description must be between 10 and 5000 characters.');

const priorityValidation = body('priority')
  .optional()
  .isIn(PRIORITIES)
  .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}.`);

const statusValidation = body('status')
  .optional()
  .isIn(STATUSES)
  .withMessage(`Status must be one of: ${STATUSES.join(', ')}.`);

router.use(authenticate);

router.post(
  '/',
  requireSameOrigin,
  rejectUnknownFields(CREATE_FIELDS),
  titleValidation,
  descriptionValidation,
  priorityValidation,
  statusValidation,
  validateRequest,
  createTicket,
);

router.get('/', listQueryValidations, listTickets);

router.get(
  '/:id',
  ticketIdValidation(),
  validateRequest,
  getTicket,
);

router.patch(
  '/:id',
  requireSameOrigin,
  ticketIdValidation(),
  rejectUnknownFields(UPDATE_FIELDS),
  body().custom((_, { req }) => {
    if (Object.keys(req.body).length === 0) {
      throw new Error('Update request must include at least one editable field.');
    }
    return true;
  }),
  titleValidation.optional({ checkFalsy: false }),
  descriptionValidation.optional({ checkFalsy: false }),
  priorityValidation,
  statusValidation,
  validateRequest,
  updateTicket,
);

router.delete(
  '/:id',
  requireSameOrigin,
  ticketIdValidation(),
  validateRequest,
  deleteTicket,
);

export default router;
