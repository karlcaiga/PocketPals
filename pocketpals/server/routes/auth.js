const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
require('dotenv').config();

const router = express.Router();

// --- VALIDATION HELPERS ---
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,30}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt only uses the first 72 bytes
const MAX_FULL_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 190;

// Keep registration and reset responses generic so they cannot be used to
// discover whether a username or email is already registered.
const REGISTRATION_FAILED_MESSAGE = 'Unable to create an account with those details. Please try a different username or email.';
const PASSWORD_RESET_MESSAGE = 'Password updated successfully.';

const asTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');
const byteLength = (value) => Buffer.byteLength(value, 'utf8');

function validateRegistration(body) {
  const fullName = asTrimmedString(body && body.fullName);
  const email = asTrimmedString(body && body.email);
  const username = asTrimmedString(body && body.username);
  const password = typeof (body && body.password) === 'string' ? body.password : '';

  if (!fullName) return { error: 'Full name is required.' };
  if (fullName.length > MAX_FULL_NAME_LENGTH) {
    return { error: `Full name must be ${MAX_FULL_NAME_LENGTH} characters or fewer.` };
  }
  if (!email) return { error: 'Email address is required.' };
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return { error: 'Please provide a valid email address.' };
  }
  if (!username) return { error: 'Username is required.' };
  if (!USERNAME_PATTERN.test(username)) {
    return { error: 'Username must be 3-30 characters and use only letters, numbers, dots, dashes, or underscores.' };
  }
  if (!password) return { error: 'Password is required.' };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (byteLength(password) > MAX_PASSWORD_BYTES) {
    return { error: 'Password is too long.' };
  }

  return { values: { fullName, email, username, password } };
}

// --- REGISTER ROUTE ---
router.post('/register', async (req, res) => {
  const validation = validateRegistration(req.body || {});
  if (validation.error) return res.status(400).json({ error: validation.error });

  const { fullName, email, username, password } = validation.values;

  try {
    // 1. Check if user already exists
    const [existing] = await db.query('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: REGISTRATION_FAILED_MESSAGE });
    }

    // 2. Hash the password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 3. Insert user into database
    const [result] = await db.query(
      'INSERT INTO users (full_name, email, username, password_hash) VALUES (?, ?, ?, ?)',
      [fullName, email, username, passwordHash]
    );

    res.status(201).json({ message: 'Account created successfully!', userId: result.insertId });
  } catch (error) {
    // The unique indexes are the final guard if two requests race the check above.
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: REGISTRATION_FAILED_MESSAGE });
    }
    console.error(error);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// --- LOGIN ROUTE ---
router.post('/login', async (req, res) => {
  const username = asTrimmedString(req.body && req.body.username);
  const password = typeof (req.body && req.body.password) === 'string' ? req.body.password : '';

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    // 1. Find user
    const [users] = await db.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, username]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const user = users[0];

    // 2. Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 3. Generate JWT Token (valid for 7 days)
    const token = jwt.sign(
      { id: user.id, username: user.username }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    // 4. Send back token and user info (never send password_hash!)
    res.json({
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        username: user.username
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// --- RESET PASSWORD ROUTE ---
// Demo-only flow: this endpoint intentionally has no token/OTP verification.
// It must be replaced with a real reset-token flow before deployment.
router.post('/reset-password', async (req, res) => {
  const username = asTrimmedString(req.body && req.body.username);
  const newPassword = typeof (req.body && req.body.newPassword) === 'string' ? req.body.newPassword : '';

  if (!username || !newPassword) {
    return res.status(400).json({ error: 'Username and new password are required.' });
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
  }
  if (byteLength(newPassword) > MAX_PASSWORD_BYTES) {
    return res.status(400).json({ error: 'Password is too long.' });
  }

  try {
    // 1. Look up the account. Unknown and known accounts get the same response
    //    and the same hashing work, so this cannot be used for enumeration.
    const [users] = await db.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, username]);

    // 2. Hash the new password even when the account does not exist.
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // 3. Update the database only when the account exists.
    if (users.length > 0) {
      await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, users[0].id]);
    }

    res.json({ message: PASSWORD_RESET_MESSAGE });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during password reset.' });
  }
});

module.exports = router;