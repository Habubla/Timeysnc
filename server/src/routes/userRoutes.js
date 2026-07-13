// @ts-check
'use strict';

const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const userService = require('../services/userService');
const { sanitizeString } = require('../utils/sanitize');

const router = Router();

/**
 * GET /api/users/me
 *
 * Return the authenticated user's profile.
 * Requires: Bearer token.
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.user.id);
    return res.json({ user });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/users/me
 *
 * Update the authenticated user's profile.
 * Accepts: { name?, homeTimezone?, workStartLocal?, workEndLocal? }
 * Requires: Bearer token.
 */
router.put('/me', authenticate, async (req, res, next) => {
  try {
    const { name, homeTimezone, workStartLocal, workEndLocal } = req.body;

    // Sanitize inputs
    if (name !== undefined) {
      req.body.name = sanitizeString(name, 100);
    }

    const user = await userService.updateUser(req.user.id, {
      name,
      homeTimezone,
      workStartLocal,
      workEndLocal,
    });
    return res.json({ user });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/users/:id/local-time
 *
 * Return the current local time for any user (public endpoint).
 */
router.get('/:id/local-time', async (req, res, next) => {
  try {
    const timeInfo = await userService.getUserLocalTime(req.params.id);
    return res.json(timeInfo);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
