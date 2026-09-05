// @ts-check
'use strict';

const { Router } = require('express');
const { authenticate, optionalAuth } = require('../middleware/auth');
const sharedTimeService = require('../services/sharedTimeService');
const { sanitizeString } = require('../utils/sanitize');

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

    const sanitizedLabel = label ? sanitizeString(label, 200) : undefined;

    const result = await sharedTimeService.createSharedTime(req.user.id, {
      datetime,
      sourceTimezone,
      label: sanitizedLabel,
    });

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

const rateLimit = require('express-rate-limit');

const resolveLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: { message: 'Too many requests', code: 'RATE_LIMIT' } },
});

/**
 * GET /api/shared-times/:id
 *
 * Resolve a shared time, optionally converting to a viewer's timezone.
 * Query: ?tz=America/New_York (optional, defaults to UTC)
 * Query: ?key=accessKey
 * Public endpoint (no auth required, optional auth supported).
 */
router.get('/:id', resolveLimiter, optionalAuth, async (req, res, next) => {
  try {
    const viewerTimezone = req.query.tz || (req.user ? req.user.homeTimezone : 'UTC');
    const accessKey = req.query.key;

    if (!accessKey) {
      return res.status(404).json({ error: { message: 'Shared time not found', code: 'NOT_FOUND' } });
    }

    const result = await sharedTimeService.resolveSharedTime(req.params.id, accessKey, viewerTimezone);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/shared-times/:id/:accessKey
 * Resolve via path params (for robust link sharing).
 */
router.get('/:id/:accessKey', resolveLimiter, optionalAuth, async (req, res, next) => {
  try {
    const viewerTimezone = req.query.tz || (req.user ? req.user.homeTimezone : 'UTC');
    const result = await sharedTimeService.resolveSharedTime(req.params.id, req.params.accessKey, viewerTimezone);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
