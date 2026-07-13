// @ts-check
'use strict';

/**
 * Sanitize a string input by removing HTML tags, trimming whitespace,
 * and enforcing maximum length.
 *
 * @param {string} input - Input string to sanitize
 * @param {number} maxLength - Maximum allowed length
 * @returns {string} Sanitized string
 * @throws {Error} If input is invalid or exceeds max length
 */
function sanitizeString(input, maxLength) {
  if (typeof input !== 'string') {
    throw new Error('Input must be a string');
  }

  // Trim whitespace
  let sanitized = input.trim();

  // Remove HTML tags using regex
  sanitized = sanitized.replace(/<[^>]*>/g, '');

  // Truncate if exceeds max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  // Check if result is empty after sanitization
  if (sanitized.length === 0) {
    throw new Error('Input cannot be empty');
  }

  return sanitized;
}

module.exports = { sanitizeString };