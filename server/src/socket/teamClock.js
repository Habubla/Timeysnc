// @ts-check
'use strict';

const { DateTime } = require('luxon');

/** Interval in milliseconds between UTC tick broadcasts. */
const TICK_INTERVAL_MS = 60_000;

/**
 * Initialise Socket.IO event handlers for team clock features.
 *
 * Handles:
 *   - `join-team`  — subscribe a socket to a team's room.
 *   - `leave-team` — unsubscribe a socket from a team's room.
 *   - `utc-tick`   — broadcast the current UTC time to all connected
 *                     clients every 60 seconds.
 *
 * @param {import('socket.io').Server} io - Socket.IO server instance.
 */
function initializeSocket(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    /**
     * Join a team room to receive team-specific events.
     * Expects: { teamId: string }
     */
    socket.on('join-team', ({ teamId }) => {
      if (!teamId || typeof teamId !== 'string') {
        socket.emit('error', { message: 'teamId is required' });
        return;
      }
      socket.join(`team:${teamId}`);
      console.log(`[Socket] ${socket.id} joined team:${teamId}`);
    });

    /**
     * Leave a team room.
     * Expects: { teamId: string }
     */
    socket.on('leave-team', ({ teamId }) => {
      if (!teamId || typeof teamId !== 'string') {
        socket.emit('error', { message: 'teamId is required' });
        return;
      }
      socket.leave(`team:${teamId}`);
      console.log(`[Socket] ${socket.id} left team:${teamId}`);
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Client disconnected: ${socket.id} (${reason})`);
    });
  });

  // ── Global UTC tick broadcast ──────────────────────────────────────────
  // Sends the current UTC time to ALL connected clients every 60 seconds.
  // Clients use this to keep their local clocks in sync without drift.
  const tickInterval = setInterval(() => {
    const now = DateTime.utc();
    io.emit('utc-tick', {
      utc: now.toISO(),
      epoch: now.toMillis(),
    });
  }, TICK_INTERVAL_MS);

  // Ensure the interval is cleaned up if the server shuts down
  io.on('close', () => {
    clearInterval(tickInterval);
  });

  console.log(`[Socket] Initialised — UTC tick every ${TICK_INTERVAL_MS / 1000}s`);
}

/**
 * Emit a `team-updated` event to all sockets in a team's room.
 *
 * Call this after any mutation that changes team membership or member data
 * so that connected clients can refresh their team overview.
 *
 * @param {import('socket.io').Server} io - Socket.IO server instance.
 * @param {string} teamId - UUID of the team that was updated.
 */
function notifyTeamUpdate(io, teamId) {
  io.to(`team:${teamId}`).emit('team-updated', {
    teamId,
    updatedAt: DateTime.utc().toISO(),
  });
}

module.exports = { initializeSocket, notifyTeamUpdate };
