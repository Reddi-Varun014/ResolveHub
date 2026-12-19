import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { body } from 'express-validator';
import {
  login,
  logout,
  me,
  register,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireSameOrigin } from '../middleware/requireSameOrigin.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many authentication attempts. Try again later.',
  },
});

const emailValidation = body('email')
  .isString()
  .withMessage('Email must be a string.')
  .bail()
  .trim()
  .isEmail()
  .withMessage('A valid email is required.')
  .bail()
  .toLowerCase();

const passwordValidation = body('password')
  .isString()
  .withMessage('Password must be a string.')
  .bail()
  .isLength({ min: 8, max: 128 })
  .withMessage('Password must be between 8 and 128 characters.')
  .bail()
  .custom((password) => {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error('Password must not exceed bcrypt’s 72-byte limit.');
    }
    return true;
  });

router.post(
  '/register',
  authRateLimit,
  requireSameOrigin,
  body('name')
    .isString()
    .withMessage('Name must be a string.')
    .bail()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Name must be between 1 and 80 characters.'),
  emailValidation,
  passwordValidation,
  validateRequest,
  register,
);

router.post(
  '/login',
  authRateLimit,
  requireSameOrigin,
  emailValidation,
  passwordValidation,
  validateRequest,
  login,
);

router.post('/logout', requireSameOrigin, logout);
router.get('/me', authenticate, me);

export default router;
