import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.js';
import {
  AUTH_COOKIE_NAME,
  AUTH_TOKEN_TTL_SECONDS,
  getAuthCookieOptions,
} from '../utils/authCookie.js';

const BCRYPT_ROUNDS = 12;

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

function createToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign({}, secret, {
    subject: user._id.toString(),
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });
}

function setAuthCookie(res, user) {
  const token = createToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: AUTH_TOKEN_TTL_SECONDS * 1000,
  });
}

function sendDuplicateEmailError(next) {
  const error = new Error('An account with this email already exists.');
  error.statusCode = 409;
  return next(error);
}

export async function register(req, res, next) {
  const { name, email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendDuplicateEmailError(next);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ name, email, passwordHash });

    setAuthCookie(res, user);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return sendDuplicateEmailError(next);
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email }).select('+passwordHash');
    const passwordMatches = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!passwordMatches) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      return next(error);
    }

    setAuthCookie(res, user);
    return res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  return res.status(200).json({ message: 'Logged out successfully.' });
}

export function me(req, res) {
  return res.status(200).json({ user: publicUser(req.user) });
}
