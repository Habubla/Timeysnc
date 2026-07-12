// @ts-check
'use strict';

const { DateTime, IANAZone } = require('luxon');

/**
 * Curated list of commonly used IANA timezone identifiers.
 * Covers all major population centers and UTC.
 * @type {string[]}
 */
const COMMON_TIMEZONES = [
  // UTC
  'UTC',
  // Americas
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'America/Phoenix',
  'America/Toronto',
  'America/Vancouver',
  'America/Mexico_City',
  'America/Bogota',
  'America/Lima',
  'America/Santiago',
  'America/Buenos_Aires',
  'America/Sao_Paulo',
  // Europe
  'Europe/London',
  'Europe/Dublin',
  'Europe/Lisbon',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Amsterdam',
  'Europe/Brussels',
  'Europe/Zurich',
  'Europe/Rome',
  'Europe/Madrid',
  'Europe/Vienna',
  'Europe/Warsaw',
  'Europe/Prague',
  'Europe/Stockholm',
  'Europe/Oslo',
  'Europe/Copenhagen',
  'Europe/Helsinki',
  'Europe/Athens',
  'Europe/Bucharest',
  'Europe/Istanbul',
  'Europe/Moscow',
  // Africa
  'Africa/Cairo',
  'Africa/Lagos',
  'Africa/Nairobi',
  'Africa/Johannesburg',
  'Africa/Casablanca',
  // Asia
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Tehran',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Colombo',
  'Asia/Dhaka',
  'Asia/Bangkok',
  'Asia/Jakarta',
  'Asia/Singapore',
  'Asia/Kuala_Lumpur',
  'Asia/Hong_Kong',
  'Asia/Shanghai',
  'Asia/Taipei',
  'Asia/Seoul',
  'Asia/Tokyo',
  // Oceania
  'Australia/Perth',
  'Australia/Adelaide',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Australia/Brisbane',
  'Pacific/Auckland',
  'Pacific/Fiji',
];

/**
 * Check whether a string is a valid IANA timezone identifier.
 *
 * @param {string} tz - Timezone identifier to validate (e.g. 'America/New_York').
 * @returns {boolean} `true` when `tz` resolves to a valid IANA zone.
 */
function isValidTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  return IANAZone.isValidZone(tz);
}

/**
 * Return the curated list of common IANA timezone names.
 *
 * @returns {string[]} Array of IANA timezone strings.
 */
function getAllTimezones() {
  return [...COMMON_TIMEZONES];
}

/**
 * Get the current date-time in a given timezone.
 *
 * @param {string} tz - Valid IANA timezone identifier.
 * @returns {DateTime} Luxon DateTime set to the requested zone.
 * @throws {Error} If `tz` is not a valid IANA zone.
 */
function getCurrentTimeInZone(tz) {
  if (!isValidTimezone(tz)) {
    throw new Error(`Invalid IANA timezone: ${tz}`);
  }
  return DateTime.now().setZone(tz);
}

/**
 * Format a Luxon DateTime for human-friendly display.
 *
 * Output example: "Wed, Jul 12 · 3:45 PM"
 *
 * @param {DateTime} dt - Luxon DateTime instance.
 * @returns {string} Formatted display string.
 * @throws {Error} If `dt` is not a valid DateTime.
 */
function formatForDisplay(dt) {
  if (!dt || !dt.isValid) {
    throw new Error('Invalid DateTime provided to formatForDisplay');
  }
  // "EEE" = Wed, "MMM d" = Jul 12, "h:mm a" = 3:45 PM
  return dt.toFormat("EEE, MMM d '·' h:mm a");
}

module.exports = {
  isValidTimezone,
  getAllTimezones,
  getCurrentTimeInZone,
  formatForDisplay,
  COMMON_TIMEZONES,
};
