// @ts-check
'use strict';

const { Router } = require('express');
const userService = require('../services/userService');
const { sanitizeString } = require('../utils/sanitize');

const router = Router();

/**
 * POST /api/auth/signup
 *
 * Register a new user account.
 *
 * Body: { name: string, email: string, password: string, homeTimezone?: string }
 * Returns 201: { user, token }
 */
router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password, homeTimezone } = req.body;

    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        error: { message: 'Name is required', code: 'VALIDATION_ERROR' },
      });
    }

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({
        error: { message: 'A valid email is required', code: 'VALIDATION_ERROR' },
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        error: { message: 'Password must be at least 6 characters', code: 'VALIDATION_ERROR' },
      });
    }

    // Sanitize name
    const sanitizedName = sanitizeString(name, 100);

    const result = await userService.createUser({ name: sanitizedName, email, password, homeTimezone });
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login
 *
 * Authenticate with email + password.
 *
 * Body: { email: string, password: string }
 * Returns 200: { user, token }
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        error: { message: 'Email is required', code: 'VALIDATION_ERROR' },
      });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        error: { message: 'Password is required', code: 'VALIDATION_ERROR' },
      });
    }

    const result = await userService.authenticateUser(email, password);
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/refresh
 *
 * Refresh access token using refresh token.
 */
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: { message: 'Refresh token required', code: 'VALIDATION_ERROR' } });
    }

    const result = await userService.refreshAccessToken(refreshToken);
    return res.json(result);
  } catch (err) {
    if (err.code === 'AUTH_ERROR') {
      return res.status(401).json({ error: { message: err.message, code: err.code } });
    }
    next(err);
  }
});

/**
 * POST /api/auth/logout
 *
 * Revoke refresh token.
 */
router.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await userService.revokeRefreshToken(refreshToken);
    }
    return res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
