// @ts-check
'use strict';

const { PrismaClient } = require('@prisma/client');
const conversionService = require('./conversionService');
const { isValidTimezone } = require('../utils/timezone');

const prisma = new PrismaClient();

/**
 * Create a new team and automatically add the creator as owner.
 *
 * @param {string} name - Team display name.
 * @param {string} ownerId - UUID of the creating user.
 * @returns {Promise<object>} Created team with owner membership.
 */
async function createTeam(name, ownerId) {
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    const err = new Error('Team name is required');
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const team = await prisma.team.create({
    data: {
      name: name.trim(),
      ownerId,
      members: {
        create: { userId: ownerId, role: 'owner', status: 'accepted' },
      },
    },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true, homeTimezone: true } } },
      },
    },
  });

  return team;
}

/**
 * List all teams a user belongs to, including member counts.
 *
 * @param {string} userId - UUID of the requesting user.
 * @returns {Promise<object[]>} Array of teams with `memberCount` field.
 */
async function getUserTeams(userId) {
  const memberships = await prisma.teamMember.findMany({
    where: { userId, status: 'accepted' },
    include: {
      team: {
        include: {
          _count: { select: { members: { where: { status: 'accepted' } } } },
          owner: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { joinedAt: 'desc' },
  });

  return memberships.map((m) => ({
    id: m.team.id,
    name: m.team.name,
    role: m.role,
    owner: m.team.owner,
    memberCount: m.team._count.members,
    joinedAt: m.joinedAt,
  }));
}

/**
 * Get detailed team info (verify that the requester is a member).
 *
 * @param {string} teamId - Team UUID.
 * @param {string} requesterId - UUID of the requesting user.
 * @returns {Promise<object>} Team with full member list.
 * @throws {Error} NOT_FOUND if team does not exist, FORBIDDEN if requester is not a member.
 */
async function getTeamById(teamId, requesterId) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              homeTimezone: true,
              workStartLocal: true,
              workEndLocal: true,
            },
          },
        },
        orderBy: { joinedAt: 'asc' },
      },
    },
  });

  if (!team) {
    const err = new Error('Team not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Verify membership
  const isMember = team.members.some((m) => m.userId === requesterId);
  if (!isMember) {
    const err = new Error('You are not a member of this team');
    err.code = 'FORBIDDEN';
    throw err;
  }

  return team;
}

/**
 * Add a user to a team by email. Requester must be owner or admin.
 *
 * @param {string} teamId - Team UUID.
 * @param {string} email - Email of the user to add.
 * @param {string} requesterId - UUID of the requesting user.
 * @returns {Promise<object>} Created TeamMember record.
 */
async function addMember(teamId, email, requesterId) {
  // Verify requester has permission
  const requesterMembership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: requesterId } },
  });

  if (!requesterMembership) {
    const err = new Error('You are not a member of this team');
    err.code = 'FORBIDDEN';
    throw err;
  }

  if (!['owner', 'admin'].includes(requesterMembership.role)) {
    const err = new Error('Only owners and admins can add members');
    err.code = 'FORBIDDEN';
    throw err;
  }

  // Find the user to add
  const userToAdd = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    select: { id: true, name: true, email: true, homeTimezone: true },
  });

  if (!userToAdd) {
    const err = new Error('No user found with that email address');
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Check not already a member
  const existing = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: userToAdd.id } },
  });

  if (existing) {
    const err = new Error('User is already in the team or has a pending invite');
    err.code = 'CONFLICT';
    throw err;
  }

  const membership = await prisma.teamMember.create({
    data: { teamId, userId: userToAdd.id, role: 'member', status: 'pending' },
    include: {
      user: { select: { id: true, name: true, email: true, homeTimezone: true } },
    },
  });

  return membership;
}

/**
 * Remove a user from a team. Owners cannot be removed.
 *
 * @param {string} teamId - Team UUID.
 * @param {string} userId - UUID of the user to remove.
 * @param {string} requesterId - UUID of the requesting user.
 * @returns {Promise<{ message: string }>}
 */
async function removeMember(teamId, userId, requesterId) {
  // Verify requester permission
  const requesterMembership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: requesterId } },
  });

  if (!requesterMembership) {
    const err = new Error('You are not a member of this team');
    err.code = 'FORBIDDEN';
    throw err;
  }

  // Members can remove themselves; admins/owners can remove others
  const isSelf = userId === requesterId;
  if (!isSelf && !['owner', 'admin'].includes(requesterMembership.role)) {
    const err = new Error('Only owners and admins can remove other members');
    err.code = 'FORBIDDEN';
    throw err;
  }

  // Look up the target membership
  const targetMembership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } },
  });

  if (!targetMembership) {
    const err = new Error('User is not a member of this team');
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Owner can never be removed
  if (targetMembership.role === 'owner') {
    const err = new Error('The team owner cannot be removed');
    err.code = 'FORBIDDEN';
    throw err;
  }

  await prisma.teamMember.delete({
    where: { teamId_userId: { teamId, userId } },
  });

  return { message: 'Member removed successfully' };
}

/**
 * Get a live overview of all team members with their current local time
 * and working-hours status.
 *
 * @param {string} teamId - Team UUID.
 * @returns {Promise<object[]>} Array of member info with live timezone data.
 */
async function getTeamOverview(teamId) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              homeTimezone: true,
              workStartLocal: true,
              workEndLocal: true,
            },
          },
        },
        orderBy: { joinedAt: 'asc' },
      },
    },
  });

  if (!team) {
    const err = new Error('Team not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Pre-calculate live times for all members
  return team.members.map((m) => {
    const timeInfo = conversionService.getCurrentTimeInZone(m.user.homeTimezone);
    
    // Check if current time is within working hours
    let workingStatus = 'outside_hours';
    try {
      const currentHm = timeInfo.datetime.substring(11, 16); // e.g. "14:30"
      if (m.user.workStartLocal && m.user.workEndLocal) {
        if (m.user.workStartLocal < m.user.workEndLocal) {
          if (currentHm >= m.user.workStartLocal && currentHm <= m.user.workEndLocal) workingStatus = 'working';
        } else {
          // Overnight shift (e.g., 22:00 to 06:00)
          if (currentHm >= m.user.workStartLocal || currentHm <= m.user.workEndLocal) workingStatus = 'working';
        }
      }
    } catch (e) {
      // Fallback
    }

    return {
      userId: m.user.id,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      status: m.status,
      timezone: m.user.homeTimezone,
      ...timeInfo,
      workingStatus,
    };
  });
}

/**
 * Find overlapping working-hour windows for all team members.
 *
 * @param {string} teamId - Team UUID.
 * @param {number} durationMinutes - Minimum meeting duration in minutes.
 * @param {string} dateStr - ISO date (YYYY-MM-DD).
 * @returns {Promise<object[]>} Overlap windows from conversionService.
 */
async function findOverlapWindows(teamId, durationMinutes, dateStr) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              homeTimezone: true,
              workStartLocal: true,
              workEndLocal: true,
            },
          },
        },
      },
    },
  });

  if (!team) {
    const err = new Error('Team not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  const members = team.members.map((m) => ({
    userId: m.user.id,
    name: m.user.name,
    homeTimezone: m.user.homeTimezone,
    workStartLocal: m.user.workStartLocal,
    workEndLocal: m.user.workEndLocal,
  }));

  return conversionService.getOverlapWindows(members, durationMinutes, dateStr);
}

/**
 * Check if two users share at least one team.
 *
 * @param {string} userIdA
 * @param {string} userIdB
 * @returns {Promise<boolean>}
 */
async function shareTeam(userIdA, userIdB) {
  if (userIdA === userIdB) return true;

  const count = await prisma.teamMember.count({
    where: {
      userId: userIdA,
      status: 'accepted',
      team: {
        members: {
          some: { userId: userIdB, status: 'accepted' }
        }
      }
    }
  });
  return count > 0;
}

/**
 * Get pending team invitations for a user.
 */
async function getUserInvites(userId) {
  const memberships = await prisma.teamMember.findMany({
    where: { userId, status: 'pending' },
    include: {
      team: {
        select: {
          id: true,
          name: true,
          owner: { select: { name: true } },
        },
      },
    },
    orderBy: { joinedAt: 'desc' },
  });

  return memberships.map(m => m.team);
}

/**
 * Accept a pending team invitation.
 */
async function acceptInvite(teamId, userId) {
  return prisma.teamMember.update({
    where: { teamId_userId: { teamId, userId } },
    data: { status: 'accepted', joinedAt: new Date() },
  });
}

/**
 * Decline a pending team invitation.
 */
async function declineInvite(teamId, userId) {
  return prisma.teamMember.delete({
    where: { teamId_userId: { teamId, userId } },
  });
}

/**
 * Get or generate an invite link for a team.
 */
async function getInviteLink(teamId, requesterId) {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: requesterId } },
  });
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    const err = new Error('Only owners and admins can generate invite links');
    err.code = 'FORBIDDEN';
    throw err;
  }
  let team = await prisma.team.findUnique({ where: { id: teamId } });
  if (!team.inviteToken) {
    const crypto = require('crypto');
    const token = crypto.randomBytes(16).toString('hex');
    team = await prisma.team.update({
      where: { id: teamId },
      data: { inviteToken: token }
    });
  }
  return team.inviteToken;
}

/**
 * Join a team via invite link.
 */
async function joinViaLink(token, userId) {
  const team = await prisma.team.findUnique({ where: { inviteToken: token } });
  if (!team) {
    const err = new Error('Invalid or expired invite link');
    err.code = 'NOT_FOUND';
    throw err;
  }
  
  const existing = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: team.id, userId } }
  });
  
  if (existing) {
    if (existing.status === 'pending') {
      return prisma.teamMember.update({
        where: { teamId_userId: { teamId: team.id, userId } },
        data: { status: 'accepted', joinedAt: new Date() }
      });
    }
    return existing;
  }
  
  return prisma.teamMember.create({
    data: { teamId: team.id, userId, role: 'member', status: 'accepted' },
    include: { team: true }
  });
}

/**
 * Update member role.
 */
async function updateRole(teamId, targetUserId, newRole, requesterId) {
  const requesterMembership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: requesterId } },
  });
  if (!requesterMembership || !['owner', 'admin'].includes(requesterMembership.role)) {
    const err = new Error('Forbidden');
    err.code = 'FORBIDDEN';
    throw err;
  }
  
  const targetMembership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId: targetUserId } },
  });
  if (!targetMembership) {
    const err = new Error('Member not found');
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (targetMembership.role === 'owner') {
    const err = new Error('Cannot change owner role');
    err.code = 'FORBIDDEN';
    throw err;
  }
  if (requesterMembership.role === 'admin' && newRole === 'admin') {
    const err = new Error('Only owners can promote to admin');
    err.code = 'FORBIDDEN';
    throw err;
  }
  if (!['admin', 'member'].includes(newRole)) {
    const err = new Error('Invalid role');
    err.code = 'VALIDATION_ERROR';
    throw err;
  }
  
  return prisma.teamMember.update({
    where: { teamId_userId: { teamId, userId: targetUserId } },
    data: { role: newRole }
  });
}

module.exports = {
  createTeam,
  getUserTeams,
  getTeamById,
  addMember,
  removeMember,
  getTeamOverview,
  findOverlapWindows,
  shareTeam,
  getUserInvites,
  acceptInvite,
  declineInvite,
  getInviteLink,
  joinViaLink,
  updateRole,
};