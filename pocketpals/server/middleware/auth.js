const jwt = require('jsonwebtoken');
require('dotenv').config();

module.exports = function (req, res, next) {
  const header = req.header('Authorization');

  if (!header) return res.status(401).json({ error: 'Access denied. No token provided.' });
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Invalid or expired token.' });

  const token = header.slice(7).trim();
  if (!token) return res.status(401).json({ error: 'Invalid or expired token.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Adds { id, username } to the request
    next();
  } catch (ex) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};
