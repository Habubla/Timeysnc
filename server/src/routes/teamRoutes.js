// @ts-check
'use strict';

const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const teamService = require('../services/teamService');

const router = Router();

/**
 * POST /api/teams
 *
 * Create a new team. The authenticated user becomes the owner.
 * Body: { name: string }
 * Requires: Bearer token.
 */
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        error: { message: 'Team name is required', code: 'VALIDATION_ERROR' },
      });
    }

    const team = await teamService.createTeam(name, req.user.id);
    return res.status(201).json({ team });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/teams
 *
 * List all teams the authenticated user belongs to.
 * Requires: Bearer token.
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const teams = await teamService.getUserTeams(req.user.id);
    return res.json({ teams });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/teams/:id
 *
 * Get team details (members, roles). Requester must be a member.
 * Requires: Bearer token.
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const team = await teamService.getTeamById(req.params.id, req.user.id);
    return res.json({ team });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/teams/:id/members
 *
 * Add a member to the team by email. Requester must be owner or admin.
 * Body: { email: string }
 * Requires: Bearer token.
 */
router.post('/:id/members', authenticate, async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({
        error: { message: 'A valid email is required', code: 'VALIDATION_ERROR' },
      });
    }

    const membership = await teamService.addMember(req.params.id, email, req.user.id);

    // Notify connected clients about the team update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      const { notifyTeamUpdate } = require('../socket/teamClock');
      notifyTeamUpdate(io, req.params.id);
    }

    return res.status(201).json({ member: membership });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/teams/:id/members/:userId
 *
 * Remove a member from the team. Owner cannot be removed.
 * Requires: Bearer token.
 */
router.delete('/:id/members/:userId', authenticate, async (req, res, next) => {
  try {
    const result = await teamService.removeMember(req.params.id, req.params.userId, req.user.id);

    // Notify connected clients
    const io = req.app.get('io');
    if (io) {
      const { notifyTeamUpdate } = require('../socket/teamClock');
      notifyTeamUpdate(io, req.params.id);
    }

    return res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/teams/:id/overview
 *
 * Get a live overview of all team members with current local times.
 * Requires: Bearer token + team membership.
 */
router.get('/:id/overview', authenticate, async (req, res, next) => {
  try {
    // Verify membership first
    await teamService.getTeamById(req.params.id, req.user.id);
    const overview = await teamService.getTeamOverview(req.params.id);
    return res.json({ teamId: req.params.id, members: overview });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/teams/:id/find-overlap
 *
 * Find overlapping working-hour windows for all team members.
 * Body: { durationMinutes: number, date: string (YYYY-MM-DD) }
 * Requires: Bearer token + team membership.
 */
router.post('/:id/find-overlap', authenticate, async (req, res, next) => {
  try {
    // Verify membership
    await teamService.getTeamById(req.params.id, req.user.id);

    const { durationMinutes, date } = req.body;

    if (!durationMinutes || typeof durationMinutes !== 'number' || durationMinutes <= 0) {
      return res.status(400).json({
        error: { message: 'durationMinutes must be a positive number', code: 'VALIDATION_ERROR' },
      });
    }

    if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        error: { message: 'date must be in YYYY-MM-DD format', code: 'VALIDATION_ERROR' },
      });
    }

    const windows = await teamService.findOverlapWindows(req.params.id, durationMinutes, date);
    return res.json({ teamId: req.params.id, date, durationMinutes, windows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
