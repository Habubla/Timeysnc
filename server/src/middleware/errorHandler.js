// @ts-check
'use strict';

const { Prisma } = require('@prisma/client');
const { JsonWebTokenError, TokenExpiredError } = require('jsonwebtoken');

/**
 * Map a Prisma error code to a user-friendly message + HTTP status.
 *
 * @param {import('@prisma/client/runtime/library').PrismaClientKnownRequestError} err
 * @returns {{ status: number, message: string, code: string }}
 */
function handlePrismaError(err) {
  switch (err.code) {
    case 'P2002': {
      // Unique constraint violation
      const fields = err.meta?.target;
      const fieldStr = Array.isArray(fields) ? fields.join(', ') : 'field';
      return {
        status: 409,
        message: `A record with that ${fieldStr} already exists`,
        code: 'CONFLICT',
      };
    }
    case 'P2025':
      // Record not found
      return {
        status: 404,
        message: err.meta?.cause || 'Record not found',
        code: 'NOT_FOUND',
      };
    case 'P2003':
      // Foreign key constraint failure
      return {
        status: 400,
        message: 'Related record not found',
        code: 'FOREIGN_KEY_ERROR',
      };
    default:
      return {
        status: 500,
        message: 'A database error occurred',
        code: 'DATABASE_ERROR',
      };
  }
}

/**
 * Global Express error-handling middleware.
 *
 * Normalises all errors into the consistent response shape:
 * ```json
 * { "error": { "message": "...", "code": "..." } }
 * ```
 *
 * @param {Error & { code?: string, status?: number, statusCode?: number }} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, _req, res, _next) {
  // ── Prisma known errors ──────────────────────────────────────────────
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = handlePrismaError(err);
    return res.status(mapped.status).json({
      error: { message: mapped.message, code: mapped.code },
    });
  }

  // Prisma validation errors (bad input shape)
  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      error: { message: 'Invalid data provided', code: 'VALIDATION_ERROR' },
    });
  }

  // ── JWT errors ───────────────────────────────────────────────────────
  if (err instanceof TokenExpiredError) {
    return res.status(401).json({
      error: { message: 'Token has expired', code: 'AUTH_ERROR' },
    });
  }

  if (err instanceof JsonWebTokenError) {
    return res.status(401).json({
      error: { message: 'Invalid token', code: 'AUTH_ERROR' },
    });
  }

  // ── Application-level errors with a code ─────────────────────────────
  if (err.code === 'AUTH_ERROR') {
    return res.status(401).json({
      error: { message: err.message, code: 'AUTH_ERROR' },
    });
  }

  if (err.code === 'NOT_FOUND') {
    return res.status(404).json({
      error: { message: err.message, code: 'NOT_FOUND' },
    });
  }

  if (err.code === 'VALIDATION_ERROR') {
    return res.status(400).json({
      error: { message: err.message, code: 'VALIDATION_ERROR' },
    });
  }

  if (err.code === 'FORBIDDEN') {
    return res.status(403).json({
      error: { message: err.message, code: 'FORBIDDEN' },
    });
  }

  if (err.code === 'ENUMERATION_SAFE') {
    return res.status(201).json({
      message: err.message,
      // Provide mock token structure if frontend needs it to not crash immediately
      // Alternatively, the frontend should be prepared to handle just a message
      token: 'mock-token-for-enum-safety',
      refreshToken: 'mock-refresh-for-enum-safety',
      user: {
        id: '00000000-0000-0000-0000-000000000000',
        name: 'Pending User',
        email: 'pending@example.com'
      }
    });
  }

  // ── Syntax / JSON parse errors (from express.json()) ─────────────────
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { message: 'Malformed JSON in request body', code: 'PARSE_ERROR' },
    });
  }

  // ── Fallback: unexpected / unhandled errors ──────────────────────────
  const status = err.status || err.statusCode || 500;
  const message = status === 500 ? 'Internal server error' : err.message;

  if (status === 500) {
    console.error('[ErrorHandler] Unhandled error:', err);
  }

  return res.status(status).json({
    error: { message, code: 'INTERNAL_ERROR' },
  });
}

module.exports = { errorHandler };
