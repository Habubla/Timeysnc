// @ts-check
'use strict';

const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Extract and verify a Bearer token from the Authorization header.
 *
 * @param {string | undefined} authHeader - Value of the Authorization header.
 * @returns {{ userId: string }} Decoded JWT payload.
 * @throws {Error} When token is missing or invalid.
 */
function verifyToken(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Authentication required');
    err.code = 'AUTH_ERROR';
    throw err;
  }

  const token = authHeader.slice(7); // Strip "Bearer "
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (jwtErr) {
    const err = new Error('Invalid or expired token');
    err.code = 'AUTH_ERROR';
    err.originalError = jwtErr;
    throw err;
  }
}

/**
 * Express middleware that requires a valid JWT.
 *
 * On success, attaches `req.user` (full user record without passwordHash).
 * On failure, responds with 401.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function authenticate(req, res, next) {
  try {
    const decoded = verifyToken(req.headers.authorization);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        homeTimezone: true,
        workStartLocal: true,
        workEndLocal: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        error: { message: 'User no longer exists', code: 'AUTH_ERROR' },
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      error: { message: err.message, code: 'AUTH_ERROR' },
    });
  }
}

/**
 * Express middleware that optionally authenticates.
 *
 * If a valid Bearer token is present, attaches `req.user`.
 * If no token is present, continues without error (req.user will be undefined).
 * If a token IS present but invalid, continues without attaching user.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function optionalAuth(req, res, next) {
  try {
    if (!req.headers.authorization) {
      return next();
    }

    const decoded = verifyToken(req.headers.authorization);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        homeTimezone: true,
        workStartLocal: true,
        workEndLocal: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (user) {
      req.user = user;
    }

    next();
  } catch {
    // Token present but invalid — silently continue
    next();
  }
}

module.exports = { authenticate, optionalAuth };
