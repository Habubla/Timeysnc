// @ts-check
'use strict';

const { DateTime } = require('luxon');
const { PrismaClient } = require('@prisma/client');
const { isValidTimezone, formatForDisplay } = require('../utils/timezone');
const conversionService = require('./conversionService');

const prisma = new PrismaClient();

/**
 * Create a shareable time reference.
 *
 * The datetime is parsed in the source timezone, converted to UTC for storage,
 * and the original source timezone is preserved for display context.
 *
 * @param {string} userId - UUID of the creating user.
 * @param {{ datetime: string, sourceTimezone: string, label?: string }} data
 * @returns {Promise<object>} Created SharedTime record with display info.
 * @throws {Error} On invalid timezone or unparseable datetime.
 */
async function createSharedTime(userId, { datetime, sourceTimezone, label }) {
  if (!isValidTimezone(sourceTimezone)) {
    const err = new Error(`Invalid IANA timezone: ${sourceTimezone}`);
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  // Parse the datetime string in the source timezone
  const sourceDt = DateTime.fromISO(datetime, { zone: sourceTimezone });
  if (!sourceDt.isValid) {
    const err = new Error(`Unable to parse datetime: ${datetime} (${sourceDt.invalidExplanation})`);
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  // Convert to UTC for storage — single source of truth
  const utcDatetime = sourceDt.toUTC().toJSDate();

  const shared = await prisma.sharedTime.create({
    data: {
      createdById: userId,
      utcDatetime,
      sourceTimezone,
      label: label || null,
    },
    include: {
      createdBy: {
        select: { id: true, name: true },
      },
    },
  });

  // Return with formatted source-zone display
  return {
    id: shared.id,
    accessKey: shared.accessKey,
    label: shared.label,
    utcDatetime: shared.utcDatetime.toISOString(),
    sourceTimezone: shared.sourceTimezone,
    sourceFormatted: formatForDisplay(sourceDt),
    createdBy: shared.createdBy,
    createdAt: shared.createdAt,
  };
}

/**
 * Resolve a shared time, converting it to the viewer's timezone.
 *
 * @param {string} id - SharedTime UUID.
 * @param {string} accessKey - Access key for validation.
 * @param {string} [viewerTimezone='UTC'] - IANA timezone for the viewer's display.
 * @returns {Promise<object>} Source display + viewer display information.
 * @throws {Error} NOT_FOUND if id is invalid or accessKey mismatches, VALIDATION_ERROR if timezone is invalid.
 */
async function resolveSharedTime(id, accessKey, viewerTimezone = 'UTC') {
  if (!isValidTimezone(viewerTimezone)) {
    const err = new Error(`Invalid viewer timezone: ${viewerTimezone}`);
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const shared = await prisma.sharedTime.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: { id: true, name: true },
      },
    },
  });

  if (!shared || shared.accessKey !== accessKey) {
    const err = new Error('Shared time not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Reconstruct zone-aware DateTimes from the stored UTC value
  const utcDt = DateTime.fromJSDate(shared.utcDatetime, { zone: 'UTC' });
  const sourceDt = utcDt.setZone(shared.sourceTimezone);
  const viewerDt = utcDt.setZone(viewerTimezone);

  return {
    id: shared.id,
    label: shared.label,
    utcDatetime: utcDt.toISO(),
    createdBy: shared.createdBy,
    createdAt: shared.createdAt,
    source: {
      timezone: shared.sourceTimezone,
      datetime: sourceDt.toISO(),
      formatted: formatForDisplay(sourceDt),
      abbreviation: sourceDt.toFormat('ZZZZ'),
    },
    viewer: {
      timezone: viewerTimezone,
      datetime: viewerDt.toISO(),
      formatted: formatForDisplay(viewerDt),
      abbreviation: viewerDt.toFormat('ZZZZ'),
      dateChanged: viewerDt.toISODate() !== sourceDt.toISODate(),
    },
  };
}

module.exports = {
  createSharedTime,
  resolveSharedTime,
};
