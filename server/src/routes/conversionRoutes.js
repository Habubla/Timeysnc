// @ts-check
'use strict';

const { Router } = require('express');
const conversionService = require('../services/conversionService');
const { isValidTimezone, getAllTimezones } = require('../utils/timezone');

const router = Router();

/**
 * POST /api/convert
 *
 * Convert a datetime from one timezone to one or more target timezones.
 *
 * Body: { datetime: string, fromTimezone: string, toTimezones: string[] }
 * Returns: { source: object, conversions: object[] }
 */
router.post('/convert', async (req, res, next) => {
  try {
    const { datetime, fromTimezone, toTimezones } = req.body;

    // Validate required fields
    if (!datetime || typeof datetime !== 'string') {
      return res.status(400).json({
        error: { message: 'datetime is required (ISO-8601 string)', code: 'VALIDATION_ERROR' },
      });
    }

    if (!fromTimezone || typeof fromTimezone !== 'string') {
      return res.status(400).json({
        error: { message: 'fromTimezone is required (IANA zone name)', code: 'VALIDATION_ERROR' },
      });
    }

    if (!Array.isArray(toTimezones) || toTimezones.length === 0) {
      return res.status(400).json({
        error: { message: 'toTimezones must be a non-empty array of IANA zone names', code: 'VALIDATION_ERROR' },
      });
    }

    // Cap the number of target timezones to prevent abuse
    if (toTimezones.length > 50) {
      return res.status(400).json({
        error: { message: 'Maximum 50 target timezones per request', code: 'VALIDATION_ERROR' },
      });
    }

    const result = conversionService.convertTime(datetime, fromTimezone, toTimezones);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/convert/timezones
 *
 * Return the curated list of supported IANA timezones.
 */
router.get('/timezones', (_req, res) => {
  return res.json({ timezones: getAllTimezones() });
});

/**
 * GET /api/convert/now/:timezone
 *
 * Return the current time in a single timezone.
 */
router.get('/now/:timezone(*)', (req, res, next) => {
  try {
    const tz = req.params.timezone;
    if (!isValidTimezone(tz)) {
      return res.status(400).json({
        error: { message: `Invalid timezone: ${tz}`, code: 'VALIDATION_ERROR' },
      });
    }
    const result = conversionService.getCurrentTimeInZone(tz);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
