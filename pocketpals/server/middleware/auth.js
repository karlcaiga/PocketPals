const jwt = require('jsonwebtoken');
const db = require('../db');
require('dotenv').config();

module.exports = async function (req, res, next) {
  const header = req.header('Authorization');

  if (!header) return res.status(401).json({ error: 'Access denied. No token provided.' });
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Invalid or expired token.' });

  const token = header.slice(7).trim();
  if (!token) return res.status(401).json({ error: 'Invalid or expired token.' });

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (ex) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  const userId = Number(decoded && decoded.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  // A valid signature alone is not enough: the account may have been deleted
  // since the token was issued. Confirm the user still exists before granting
  // access, and use the current username rather than the token's copy.
  let users;
  try {
    [users] = await db.query('SELECT id, username FROM users WHERE id = ?', [userId]);
  } catch (error) {
    console.error('[auth] user lookup failed:', error);
    return res.status(500).json({ error: 'Authentication check failed.' });
  }

  if (users.length === 0) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  req.user = { id: users[0].id, username: users[0].username };
  return next();
};
