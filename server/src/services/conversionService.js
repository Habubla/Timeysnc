// @ts-check
'use strict';

const { DateTime, Interval } = require('luxon');
const { isValidTimezone, formatForDisplay } = require('../utils/timezone');

/**
 * Build a standardised time-info object for a given DateTime.
 *
 * @param {import('luxon').DateTime} dt - Zone-aware Luxon DateTime.
 * @returns {{ timezone: string, datetime: string, formatted: string, abbreviation: string, utcOffset: string }}
 */
function buildTimeInfo(dt) {
  const offsetMinutes = dt.offset; // total minutes
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absMinutes = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absMinutes / 60)).padStart(2, '0');
  const mins = String(absMinutes % 60).padStart(2, '0');

  return {
    timezone: dt.zoneName,
    datetime: dt.toISO(),
    formatted: formatForDisplay(dt),
    abbreviation: dt.toFormat('ZZZZ'), // e.g. "EST", "IST"
    utcOffset: `${sign}${hours}:${mins}`,
  };
}

/**
 * Convert a datetime from one timezone to one or more target timezones.
 *
 * All conversions go through UTC internally — no manual offset arithmetic.
 *
 * @param {string} datetimeStr - ISO-8601 datetime string (without offset, interpreted in `fromTz`).
 * @param {string} fromTz - Source IANA timezone (e.g. 'America/New_York').
 * @param {string[]} toTzArray - Array of target IANA timezone identifiers.
 * @returns {{ source: object, conversions: object[] }} Source info plus per-zone conversion results.
 * @throws {Error} On invalid timezone or unparseable datetime.
 */
function convertTime(datetimeStr, fromTz, toTzArray) {
  if (!isValidTimezone(fromTz)) {
    throw new Error(`Invalid source timezone: ${fromTz}`);
  }

  // Parse the datetime string in the source timezone
  let sourceDt = DateTime.fromISO(datetimeStr, { zone: fromTz });
  if (!sourceDt.isValid) {
    throw new Error(`Unable to parse datetime: ${datetimeStr} (${sourceDt.invalidExplanation})`);
  }

  const sourceDate = sourceDt.toISODate(); // YYYY-MM-DD for date-change comparison
  const sourceInfo = {
    ...buildTimeInfo(sourceDt),
    dateChanged: false,
  };

  const conversions = toTzArray.map((tz) => {
    if (!isValidTimezone(tz)) {
      throw new Error(`Invalid target timezone: ${tz}`);
    }
    // Convert via Luxon's zone-aware setZone (internally through UTC)
    const targetDt = sourceDt.setZone(tz);
    return {
      ...buildTimeInfo(targetDt),
      dateChanged: targetDt.toISODate() !== sourceDate,
    };
  });

  return { source: sourceInfo, conversions };
}

/**
 * Return the current time in a given IANA timezone.
 *
 * @param {string} zone - IANA timezone identifier.
 * @returns {{ timezone: string, datetime: string, formatted: string, abbreviation: string, utcOffset: string, isWorkingHours: null }}
 * @throws {Error} On invalid timezone.
 */
function getCurrentTimeInZone(zone) {
  if (!isValidTimezone(zone)) {
    throw new Error(`Invalid timezone: ${zone}`);
  }

  const dt = DateTime.now().setZone(zone);
  return {
    ...buildTimeInfo(dt),
    isWorkingHours: null, // Caller may enrich this with user prefs
  };
}

/**
 * @typedef {Object} MemberSchedule
 * @property {string} homeTimezone - IANA timezone identifier.
 * @property {string} workStartLocal - Local start time in HH:mm (24h).
 * @property {string} workEndLocal - Local end time in HH:mm (24h).
 * @property {string} [userId] - Optional user id for identification.
 * @property {string} [name] - Optional user display name.
 */

/**
 * @typedef {Object} OverlapWindow
 * @property {string} startUtc - ISO string of window start in UTC.
 * @property {string} endUtc - ISO string of window end in UTC.
 * @property {number} durationMinutes - Length of the window in minutes.
 * @property {Object[]} memberTimes - Each member's local start/end for this window.
 */

/**
 * Find overlapping working-hour windows across all members for a given date.
 *
 * Algorithm:
 *   1. For each member, compute their working-hours interval in UTC for `dateStr`.
 *   2. Intersect all intervals to find the common window(s).
 *   3. Filter windows that are >= `durationMinutes`.
 *   4. Return each window with per-member local times.
 *
 * @param {MemberSchedule[]} members - Array of team members with timezone + work hours.
 * @param {number} durationMinutes - Minimum meeting duration to look for.
 * @param {string} dateStr - ISO date string (YYYY-MM-DD) interpreted in each member's local zone.
 * @returns {OverlapWindow[]} Array of valid overlap windows (may be empty).
 * @throws {Error} If any member has an invalid timezone.
 */
function getOverlapWindows(members, durationMinutes, dateStr) {
  if (!members || members.length === 0) {
    return [];
  }

  if (durationMinutes <= 0) {
    throw new Error('durationMinutes must be a positive number');
  }

  // Step 1 — build UTC intervals for each member's working hours on the given date.
  const memberIntervals = members.map((member) => {
    if (!isValidTimezone(member.homeTimezone)) {
      throw new Error(`Invalid timezone for member: ${member.homeTimezone}`);
    }

    const [startH, startM] = member.workStartLocal.split(':').map(Number);
    const [endH, endM] = member.workEndLocal.split(':').map(Number);

    // Create zone-aware DateTimes for work start and end on the requested date
    const workStart = DateTime.fromObject(
      { year: +dateStr.slice(0, 4), month: +dateStr.slice(5, 7), day: +dateStr.slice(8, 10), hour: startH, minute: startM },
      { zone: member.homeTimezone },
    );

    let workEnd = DateTime.fromObject(
      { year: +dateStr.slice(0, 4), month: +dateStr.slice(5, 7), day: +dateStr.slice(8, 10), hour: endH, minute: endM },
      { zone: member.homeTimezone },
    );

    // Handle overnight shifts (e.g. 22:00 → 06:00)
    if (workEnd <= workStart) {
      workEnd = workEnd.plus({ days: 1 });
    }

    return Interval.fromDateTimes(workStart, workEnd);
  });

  // Step 2 — intersect all intervals progressively.
  let overlap = memberIntervals[0];
  for (let i = 1; i < memberIntervals.length; i++) {
    if (!overlap) break;
    overlap = overlap.intersection(memberIntervals[i]);
  }

  if (!overlap || !overlap.isValid || overlap.length('minutes') < durationMinutes) {
    return [];
  }

  // Step 3 — we have a single continuous overlap; split isn't needed in the
  // single-day case, but we still filter by minimum duration.
  const windows = [];
  const windowDuration = overlap.length('minutes');

  if (windowDuration >= durationMinutes) {
    // Step 4 — compute per-member local times for this window.
    const memberTimes = members.map((member) => {
      const localStart = overlap.start.setZone(member.homeTimezone);
      const localEnd = overlap.end.setZone(member.homeTimezone);
      return {
        userId: member.userId || null,
        name: member.name || null,
        timezone: member.homeTimezone,
        localStart: formatForDisplay(localStart),
        localStartISO: localStart.toISO(),
        localEnd: formatForDisplay(localEnd),
        localEndISO: localEnd.toISO(),
      };
    });

    windows.push({
      startUtc: overlap.start.toUTC().toISO(),
      endUtc: overlap.end.toUTC().toISO(),
      durationMinutes: Math.floor(windowDuration),
      memberTimes,
    });
  }

  return windows;
}

module.exports = {
  convertTime,
  getCurrentTimeInZone,
  getOverlapWindows,
};
