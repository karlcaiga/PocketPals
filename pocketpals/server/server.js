const express = require('express');
const cors = require('cors');
const db = require('./db');
const authRoutes = require('./routes/auth');
const dataRoutes = require('./routes/data'); // Import data routes
require('dotenv').config();

const app = express();

// --- CORS ---
// Allow explicit origins via a comma-separated CORS_ORIGINS env var. When it
// is unset, fall back to local development origins (localhost/127.0.0.1 on any
// port) so the app still works with Live Server, `npx serve`, etc. Deployments
// should always set CORS_ORIGINS to the real frontend origin(s).
const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const LOCAL_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function isAllowedOrigin(origin) {
  if (!origin) return true; // Non-browser clients and same-origin requests.
  if (configuredOrigins.includes(origin)) return true;
  if (configuredOrigins.length === 0) return LOCAL_ORIGIN_PATTERN.test(origin);
  return false;
}

app.use(cors({
  origin(origin, callback) {
    // Rejecting via `false` omits the CORS headers, so the browser blocks the
    // response; the request itself is not treated as a server error.
    callback(null, isAllowedOrigin(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
}));
app.use(express.json()); 

app.use('/api/auth', authRoutes);
app.use('/api/data', dataRoutes); // Connect data routes

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT 1 + 1 AS result');
    res.json({ status: 'success', message: 'Backend is running and DB is connected!', result: rows[0].result });
  } catch (error) {
    console.error('[health]', error);
    res.status(500).json({ status: 'error', message: 'Database connection failed.' });
  }
});

// Return JSON for unknown API paths instead of Express's HTML 404 page, so the
// frontend can always parse a useful error.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Central error handler: keep internals in the server log and send a safe JSON
// message. This also covers malformed JSON bodies rejected by express.json().
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = Number(err && (err.status || err.statusCode)) || 500;
  const safeStatus = status >= 400 && status < 600 ? status : 500;

  console.error('[server]', err);

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  if (safeStatus === 413) {
    return res.status(413).json({ error: 'Request body is too large.' });
  }
  const message = safeStatus === 404 ? 'Not found.' : safeStatus < 500 ? 'Request failed.' : 'Server error.';
  res.status(safeStatus).json({ error: message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});