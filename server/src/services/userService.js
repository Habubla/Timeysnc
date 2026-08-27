// @ts-check
'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { isValidTimezone } = require('../utils/timezone');
const conversionService = require('./conversionService');

const prisma = new PrismaClient();

const { v4: uuidv4 } = require('uuid');

const BCRYPT_ROUNDS = 10;
const JWT_EXPIRY = '15m'; // Short-lived access token
const REFRESH_EXPIRY_DAYS = 7; // Long-lived refresh token

/**
 * Fields to select when returning a user (excludes passwordHash).
 * @type {Record<string, boolean>}
 */
const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  homeTimezone: true,
  workStartLocal: true,
  workEndLocal: true,
  createdAt: true,
  updatedAt: true,
};

/**
 * Sign a JWT for a given user id.
 *
 * @param {string} userId - UUID of the user.
 * @returns {string} Signed JWT string.
 */
function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

/**
 * Generate and store a refresh token.
 */
async function signRefreshToken(userId) {
  const token = uuidv4();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_EXPIRY_DAYS);
  
  await prisma.refreshToken.create({
    data: { token, userId, expiresAt }
  });
  return token;
}

/**
 * Register a new user.
 *
 * @param {{ name: string, email: string, password: string, homeTimezone?: string }} data
 * @returns {Promise<{ user: object, token: string, refreshToken: string }>}
 * @throws {Error} On invalid timezone or duplicate email (propagated as Prisma P2002).
 */
async function createUser({ name, email, password, homeTimezone = 'UTC' }) {
  if (!isValidTimezone(homeTimezone)) {
    const err = new Error(`Invalid IANA timezone: ${homeTimezone}`);
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase().trim(), passwordHash, homeTimezone },
      select: PUBLIC_USER_SELECT,
    });

    const token = signToken(user.id);
    const refreshToken = await signRefreshToken(user.id);
    return { user, token, refreshToken };
  } catch (err) {
    if (err.code === 'P2002') {
      const genericErr = new Error("If this email is available, you'll receive a confirmation.");
      genericErr.code = 'ENUMERATION_SAFE';
      throw genericErr;
    }
    throw err;
  }
}

/**
 * Authenticate an existing user by email + password.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: object, token: string, refreshToken: string }>}
 * @throws {Error} With `code: 'AUTH_ERROR'` when credentials are invalid.
 */
async function authenticateUser(email, password) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });

  if (!user) {
    const err = new Error('Invalid email or password');
    err.code = 'AUTH_ERROR';
    throw err;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.code = 'AUTH_ERROR';
    throw err;
  }

  const { passwordHash: _, ...safeUser } = user;
  const token = signToken(user.id);
  const refreshToken = await signRefreshToken(user.id);
  return { user: safeUser, token, refreshToken };
}

/**
 * Exchange a valid refresh token for a new access token.
 */
async function refreshAccessToken(tokenStr) {
  const token = await prisma.refreshToken.findUnique({
    where: { token: tokenStr },
    include: { user: { select: PUBLIC_USER_SELECT } }
  });

  if (!token || token.expiresAt < new Date()) {
    if (token) {
      await prisma.refreshToken.delete({ where: { token: tokenStr } });
    }
    const err = new Error('Invalid or expired refresh token');
    err.code = 'AUTH_ERROR';
    throw err;
  }

  const newAccessToken = signToken(token.userId);
  return { token: newAccessToken, user: token.user };
}

/**
 * Revoke a refresh token.
 */
async function revokeRefreshToken(tokenStr) {
  try {
    await prisma.refreshToken.delete({ where: { token: tokenStr } });
  } catch (err) {
    // Ignore if not found
  }
}

/**
 * Retrieve a single user by ID (without passwordHash).
 *
 * @param {string} id - User UUID.
 * @returns {Promise<object>}
 * @throws {Error} With `code: 'NOT_FOUND'` if user does not exist.
 */
async function getUserById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    const err = new Error('User not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  return user;
}

/**
 * Update editable user fields (name, homeTimezone, workStartLocal, workEndLocal).
 *
 * @param {string} id - User UUID.
 * @param {{ name?: string, homeTimezone?: string, workStartLocal?: string, workEndLocal?: string }} data
 * @returns {Promise<object>} Updated user (without passwordHash).
 */
async function updateUser(id, data) {
  const updatePayload = {};

  if (data.name !== undefined) {
    updatePayload.name = data.name;
  }

  if (data.homeTimezone !== undefined) {
    if (!isValidTimezone(data.homeTimezone)) {
      const err = new Error(`Invalid IANA timezone: ${data.homeTimezone}`);
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
    updatePayload.homeTimezone = data.homeTimezone;
  }

  if (data.workStartLocal !== undefined) {
    if (!/^\d{2}:\d{2}$/.test(data.workStartLocal)) {
      const err = new Error('workStartLocal must be in HH:mm format');
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
    updatePayload.workStartLocal = data.workStartLocal;
  }

  if (data.workEndLocal !== undefined) {
    if (!/^\d{2}:\d{2}$/.test(data.workEndLocal)) {
      const err = new Error('workEndLocal must be in HH:mm format');
      err.code = 'VALIDATION_ERROR';
      throw err;
    }
    updatePayload.workEndLocal = data.workEndLocal;
  }

  const user = await prisma.user.update({
    where: { id },
    data: updatePayload,
    select: PUBLIC_USER_SELECT,
  });

  return user;
}

/**
 * Get the user's current local time based on their homeTimezone.
 *
 * @param {string} id - User UUID.
 * @returns {Promise<object>} Time info from conversionService.
 */
async function getUserLocalTime(id) {
  const user = await getUserById(id);
  const timeInfo = conversionService.getCurrentTimeInZone(user.homeTimezone);

  return {
    userId: user.id,
    name: user.name,
    ...timeInfo,
  };
}

module.exports = {
  createUser,
  authenticateUser,
  refreshAccessToken,
  revokeRefreshToken,
  getUserById,
  updateUser,
  getUserLocalTime,
};
