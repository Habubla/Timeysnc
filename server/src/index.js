// @ts-check
'use strict';

// ── Load environment variables first ─────────────────────────────────────────
require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Server: SocketIOServer } = require('socket.io');

// Route imports
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const conversionRoutes = require('./routes/conversionRoutes');
const teamRoutes = require('./routes/teamRoutes');
const sharedTimeRoutes = require('./routes/sharedTimeRoutes');

// Middleware
const { errorHandler } = require('./middleware/errorHandler');
const { securityHeaders } = require('./middleware/security');

// Socket
const { initializeSocket } = require('./socket/teamClock');

// ── App & server setup ───────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);

// ── CORS ─────────────────────────────────────────────────────────────────────
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// ── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));

// ── Security headers ─────────────────────────────────────────────────────────
app.use(securityHeaders);

// ── Rate limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window per IP
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    error: {
      message: 'Too many requests, please try again later',
      code: 'RATE_LIMIT',
    },
  },
});
app.use(limiter);

const authLimiter = rateLimit({
  windowMs: 60 * 1000,       // 1 minute
  max: 20,                   // 20 attempts
  message: { error: { message: 'Too many auth attempts, try again in a minute', code: 'RATE_LIMIT' } },
});

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── API routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/convert', conversionRoutes);
app.use('/api/teams', teamRoutes);

const publicCors = cors({ origin: '*', methods: ['GET'] });
app.use('/api/shared-times/:id', publicCors);
app.use('/api/shared-times', sharedTimeRoutes);

// ── Global error handler (must be after routes) ──────────────────────────────
app.use(errorHandler);

// ── Socket.IO ────────────────────────────────────────────────────────────────
const io = new SocketIOServer(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Store io on the app for access in route handlers
app.set('io', io);

// Initialise socket event handlers & UTC tick
initializeSocket(io);

// ── Start server ─────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT, 10) || 3001;

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║         ⏰  TimeSync Server Running          ║
╠══════════════════════════════════════════════╣
║  HTTP  →  http://localhost:${PORT}              ║
║  WS    →  ws://localhost:${PORT}                ║
║  CORS  →  ${CLIENT_URL.padEnd(32)}║
╚══════════════════════════════════════════════╝
  `);
});

// ── Graceful shutdown ────────────────────────────────────────────────────────
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received — shutting down gracefully');
  io.close();
  server.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received — shutting down gracefully');
  io.close();
  server.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });
});

module.exports = { app, server, io };
