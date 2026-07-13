// @ts-check
'use strict';

const { sanitizeString } = require('./sanitize');

describe('sanitizeString', () => {
  test('should sanitize HTML tags from input', () => {
    const result = sanitizeString('<script>alert("xss")</script>Hello World', 100);
    expect(result).toBe('Hello World');
  });

  test('should trim whitespace', () => {
    const result = sanitizeString('   Hello World   ', 100);
    expect(result).toBe('Hello World');
  });

  test('should truncate input that exceeds max length', () => {
    const longInput = 'A'.repeat(150);
    const result = sanitizeString(longInput, 100);
    expect(result.length).toBe(100);
    expect(result).toBe('A'.repeat(100));
  });

  test('should reject empty strings after sanitization', () => {
    expect(() => sanitizeString('<script></script>', 100)).toThrow('Input cannot be empty');
  });

  test('should handle non-string inputs', () => {
    expect(() => sanitizeString(null, 100)).toThrow('Input must be a string');
    expect(() => sanitizeString(undefined, 100)).toThrow('Input must be a string');
  });
});