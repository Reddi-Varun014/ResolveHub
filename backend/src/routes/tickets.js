import { Router } from 'express';
import { body, param } from 'express-validator';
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

router.get('/', listTickets);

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
