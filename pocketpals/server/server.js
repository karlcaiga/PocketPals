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
    res.status(500).json({ status: 'error', message: 'Database connection failed', error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});