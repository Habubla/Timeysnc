// @ts-check
'use strict';

const { Router } = require('express');
const { authenticate, optionalAuth } = require('../middleware/auth');
const sharedTimeService = require('../services/sharedTimeService');

const router = Router();

/**
 * POST /api/shared-times
 *
 * Create a shareable time reference.
 * Body: { datetime: string, sourceTimezone: string, label?: string }
 * Requires: Bearer token.
 * Returns 201: shared time object.
 */
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { datetime, sourceTimezone, label } = req.body;

    if (!datetime || typeof datetime !== 'string') {
      return res.status(400).json({
        error: { message: 'datetime is required (ISO-8601 string)', code: 'VALIDATION_ERROR' },
      });
    }

    if (!sourceTimezone || typeof sourceTimezone !== 'string') {
      return res.status(400).json({
        error: { message: 'sourceTimezone is required (IANA zone name)', code: 'VALIDATION_ERROR' },
      });
    }

    const result = await sharedTimeService.createSharedTime(req.user.id, {
      datetime,
      sourceTimezone,
      label,
    });

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/shared-times/:id
 *
 * Resolve a shared time, optionally converting to a viewer's timezone.
 * Query: ?tz=America/New_York (optional, defaults to UTC)
 * Public endpoint (no auth required, optional auth supported).
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const viewerTimezone = req.query.tz || (req.user ? req.user.homeTimezone : 'UTC');

    const result = await sharedTimeService.resolveSharedTime(req.params.id, viewerTimezone);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
