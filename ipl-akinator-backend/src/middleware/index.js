/**
 * middleware/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Express middleware:
 *  - JSON body parsing with size limits
 *  - CORS headers (open for development, configure for production)
 *  - Rate limiting (protect the LLM API quota)
 *  - Request logging
 *  - Global error handler
 */

'use strict';

const express    = require('express');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');

/**
 * Apply all middleware to the Express app.
 * @param {express.Application} app
 */
function applyMiddleware(app) {
  // ── JSON body parser ──────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));

  // ── CORS ──────────────────────────────────────────────────────────────────
  // In development: allow all origins
  // In production: restrict to your frontend domain
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
    : true; // Allow all in dev

  app.use(cors({
    origin:      allowedOrigins,
    methods:     ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // ── Rate limiting ─────────────────────────────────────────────────────────
  // Protects your free LLM API quota.
  // Each user gets 60 requests per 15 minutes.
  const limiter = rateLimit({
    windowMs:         15 * 60 * 1000,
    max:              60,
    standardHeaders:  true,
    legacyHeaders:    false,
    message: {
      success: false,
      error:   'Too many requests. Please wait a few minutes before trying again.',
    },
    // Key by IP (use your proxy's real IP header if behind Nginx/Cloudflare)
    keyGenerator: (req) => req.headers['x-forwarded-for']?.split(',')[0] || req.ip,
  });

  app.use('/api', limiter);

  // ── Stricter limit for /game/start ────────────────────────────────────────
  // Prevent session flooding — 10 new games per 15 min per IP
  const startLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max:      10,
    message: {
      success: false,
      error:   'Too many games started. Please wait before starting another.',
    },
  });

  app.use('/api/game/start', startLimiter);

  // ── Request logger ────────────────────────────────────────────────────────
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const color    = res.statusCode >= 400 ? '\x1b[31m' : '\x1b[32m';
      const reset    = '\x1b[0m';
      console.log(
        `${color}${req.method}${reset} ${req.path} → ${res.statusCode} [${duration}ms]`
      );
    });
    next();
  });
}

/**
 * Global error handler — must be applied AFTER routes.
 * @param {express.Application} app
 */
function applyErrorHandler(app) {
  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error:   `Route ${req.method} ${req.path} not found.`,
      hint:    'Available routes: POST /api/game/start, POST /api/game/answer, POST /api/game/feedback, GET /api/game/status/:id, GET /api/health',
    });
  });

  // Global error handler
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error('[Unhandled Error]', err);
    res.status(500).json({
      success: false,
      error:   'An unexpected error occurred.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  });
}

module.exports = { applyMiddleware, applyErrorHandler };
