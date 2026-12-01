const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

router.use(auth);

const CATEGORIES = ['Food', 'Transportation', 'School', 'Utilities', 'Shopping', 'Others'];
const TRASH_RETENTION_DAYS = 30;

// Keep validated values inside the storage columns so a bad request returns a
// clear 400 instead of failing during the INSERT/UPDATE with a 500.
const MAX_ID = 4294967295; // INT UNSIGNED
const MAX_MONEY = 9999999999.99; // DECIMAL(12,2)
const MAX_NAME_LENGTH = 120; // users.full_name, budgets.name, goals.name
const MAX_EMAIL_LENGTH = 190; // users.email
const MAX_DESCRIPTION_LENGTH = 255; // expenses.description
const MIN_DATE = '1000-01-01'; // MySQL DATE lower bound

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const isNumericInput = (v) => typeof v === 'number' || typeof v === 'string';

const toId = (v) => {
  if (!isNumericInput(v)) return null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n <= MAX_ID ? n : null;
};

// Round to the DECIMAL(12,2) scale and reject values that would store as 0.00.
const toMoney = (v) => {
  if (!isNumericInput(v)) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_MONEY) return null;
  const rounded = Math.round(n * 100) / 100;
  return rounded >= 0.01 ? rounded : null;
};

// Compare money values without failing on floating-point representation of
// DECIMAL columns (e.g. 0.1 + 0.2).
const exceedsMoney = (amount, available) => amount - available > 0.005;
const formatMoney = (n) => (Math.round(Math.max(n, 0) * 100) / 100).toFixed(2);

const isValidDate = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  if (v < MIN_DATE) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// MySQL returns DATE columns as Date objects (and occasionally as strings,
// depending on the driver settings), so normalise to YYYY-MM-DD for
// string comparisons that are safe in the server's local timezone.
const toDateString = (value) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  return typeof value === 'string' ? value.slice(0, 10) : '';
};

const logError = (label, error) => console.error(`[data] ${label}:`, error);

// --- GET ALL DASHBOARD DATA ---
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;

    // Purge trash that has passed the 30-day retention window, so the UI
    // promise ("auto-deleted after 30 days") is actually enforced.
    await db.query(
      'DELETE FROM expenses WHERE user_id = ? AND deleted_at IS NOT NULL AND deleted_at < DATE_SUB(NOW(), INTERVAL ? DAY)',
      [userId, TRASH_RETENTION_DAYS]
    );

    const [budgets] = await db.query('SELECT * FROM budgets WHERE user_id = ? ORDER BY id DESC', [userId]);
    const [users] = await db.query('SELECT id, full_name, email, username FROM users WHERE id = ?', [userId]);

    // Only active (non-deleted) expenses
    const [expenses] = await db.query(`
      SELECT * FROM expenses
      WHERE user_id = ? AND deleted_at IS NULL 
      ORDER BY expense_date DESC
    `, [userId]);

    const [trash] = await db.query(`
      SELECT * FROM expenses
      WHERE user_id = ? AND deleted_at IS NOT NULL 
      ORDER BY deleted_at DESC
    `, [userId]);

    const [goals] = await db.query('SELECT * FROM goals WHERE user_id = ?', [userId]);

    // Contribution ledger lets the client show how much of the selected
    // budget has been moved into goals.
    const [goalContributions] = await db.query(
      'SELECT id, goal_id, budget_id, amount FROM goal_contributions WHERE user_id = ?',
      [userId]
    );

    res.json({ budgets, expenses, goals, trash, goalContributions, user: users[0] });
  } catch (error) {
    logError('fetch data', error);
    res.status(500).json({ error: 'Failed to fetch data.' });
  }
});

// --- ADD EXPENSE ---
router.post('/expenses', async (req, res) => {
  try {
    const { budgetId, category, name, amount, date } = req.body || {};

    if (!isNonEmptyString(name)) return res.status(400).json({ error: 'Description is required.' });
    if (name.trim().length > MAX_DESCRIPTION_LENGTH) {
      return res.status(400).json({ error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.` });
    }
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Please choose a valid category.' });

    const value = toMoney(amount);
    if (value === null) {
      return res.status(400).json({ error: 'Amount must be between 0.01 and 9,999,999,999.99.' });
    }
    if (!isValidDate(date)) return res.status(400).json({ error: 'Please provide a valid date.' });
    if (date > localToday()) {
      return res.status(400).json({ error: 'Expense date cannot be in the future.' });
    }

    const budgetIdValue = toId(budgetId);
    if (!budgetIdValue) return res.status(400).json({ error: 'No active budget found. Create a budget first.' });

    const [budgets] = await db.query('SELECT id, start_date FROM budgets WHERE id = ? AND user_id = ?', [budgetIdValue, req.user.id]);
    if (budgets.length === 0) return res.status(404).json({ error: 'Budget not found.' });

    const budgetStart = toDateString(budgets[0].start_date);
    if (budgetStart && date < budgetStart) {
      return res.status(400).json({ error: `Expense date cannot be before the budget start date (${budgetStart}).` });
    }

    await db.query(
      'INSERT INTO expenses (user_id, budget_id, category, description, amount, expense_date) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, budgets[0].id, category, name.trim(), value, date]
    );
    res.status(201).json({ message: 'Expense added' });
  } catch (error) {
    logError('add expense', error);
    res.status(500).json({ error: 'Failed to add expense.' });
  }
});

// --- UPDATE EXPENSE ---
router.put('/expenses/:id', async (req, res) => {
  try {
    const expenseId = toId(req.params.id);
    if (!expenseId) return res.status(400).json({ error: 'Invalid expense id.' });

    const { name, category, amount, date } = req.body || {};

    if (!isNonEmptyString(name)) return res.status(400).json({ error: 'Description is required.' });
    if (name.trim().length > MAX_DESCRIPTION_LENGTH) {
      return res.status(400).json({ error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.` });
    }
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Please choose a valid category.' });

    const value = toMoney(amount);
    if (value === null) {
      return res.status(400).json({ error: 'Amount must be between 0.01 and 9,999,999,999.99.' });
    }
    if (!isValidDate(date)) return res.status(400).json({ error: 'Please provide a valid date.' });
    if (date > localToday()) return res.status(400).json({ error: 'Expense date cannot be in the future.' });

    // Only active expenses owned by this user can be edited.
    const [expenses] = await db.query(
      'SELECT id, budget_id FROM expenses WHERE id = ? AND user_id = ? AND deleted_at IS NULL',
      [expenseId, req.user.id]
    );
    if (expenses.length === 0) return res.status(404).json({ error: 'Expense not found.' });

    const [budgets] = await db.query(
      'SELECT start_date FROM budgets WHERE id = ? AND user_id = ?',
      [expenses[0].budget_id, req.user.id]
    );
    const budgetStart = budgets.length ? toDateString(budgets[0].start_date) : '';
    if (budgetStart && date < budgetStart) {
      return res.status(400).json({ error: `Expense date cannot be before the budget start date (${budgetStart}).` });
    }

    await db.query(
      'UPDATE expenses SET description = ?, category = ?, amount = ?, expense_date = ? WHERE id = ? AND user_id = ? AND deleted_at IS NULL',
      [name.trim(), category, value, date, expenseId, req.user.id]
    );
    res.json({ message: 'Expense updated' });
  } catch (error) {
    logError('update expense', error);
    res.status(500).json({ error: 'Failed to update expense.' });
  }
});

// --- SOFT DELETE EXPENSE (Move to Trash) ---
router.delete('/expenses/:id', async (req, res) => {
  try {
    const expenseId = toId(req.params.id);
    if (!expenseId) return res.status(400).json({ error: 'Invalid expense id.' });

    const [result] = await db.query(
      'UPDATE expenses SET deleted_at = NOW() WHERE id = ? AND user_id = ? AND deleted_at IS NULL',
      [expenseId, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Expense not found.' });

    res.json({ message: 'Expense moved to trash' });
  } catch (error) {
    logError('soft delete expense', error);
    res.status(500).json({ error: 'Failed to delete expense.' });
  }
});

// --- RESTORE EXPENSE FROM TRASH ---
router.put('/expenses/:id/restore', async (req, res) => {
  try {
    const expenseId = toId(req.params.id);
    if (!expenseId) return res.status(400).json({ error: 'Invalid expense id.' });

    const [result] = await db.query(
      'UPDATE expenses SET deleted_at = NULL WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL',
      [expenseId, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Item not found in Recently Deleted.' });

    res.json({ message: 'Expense restored' });
  } catch (error) {
    logError('restore expense', error);
    res.status(500).json({ error: 'Failed to restore expense.' });
  }
});

// --- PERMANENTLY DELETE EXPENSE ---
router.delete('/expenses/:id/permanent', async (req, res) => {
  try {
    const expenseId = toId(req.params.id);
    if (!expenseId) return res.status(400).json({ error: 'Invalid expense id.' });

    const [result] = await db.query('DELETE FROM expenses WHERE id = ? AND user_id = ?', [expenseId, req.user.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Expense not found.' });

    res.json({ message: 'Expense permanently deleted' });
  } catch (error) {
    logError('permanently delete expense', error);
    res.status(500).json({ error: 'Failed to permanently delete expense.' });
  }
});

// --- ADD BUDGET ---
router.post('/budgets', async (req, res) => {
  try {
    const { name, limit, startDate } = req.body || {};

    if (!isNonEmptyString(name)) return res.status(400).json({ error: 'Budget name is required.' });
    if (name.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({ error: `Budget name must be ${MAX_NAME_LENGTH} characters or fewer.` });
    }

    const value = toMoney(limit);
    if (value === null) {
      return res.status(400).json({ error: 'Budget amount must be between 0.01 and 9,999,999,999.99.' });
    }
    if (startDate != null && !isValidDate(startDate)) {
      return res.status(400).json({ error: 'Please provide a valid start date.' });
    }
    if (startDate != null && startDate > localToday()) {
      return res.status(400).json({ error: 'Budget start date cannot be in the future.' });
    }

    await db.query(
      'INSERT INTO budgets (user_id, name, amount_limit, start_date) VALUES (?, ?, ?, ?)',
      [req.user.id, name.trim(), value, startDate || localToday()]
    );
    res.status(201).json({ message: 'Budget started' });
  } catch (error) {
    logError('add budget', error);
    res.status(500).json({ error: 'Failed to start budget.' });
  }
});

// --- ADD GOAL ---
router.post('/goals', async (req, res) => {
  try {
    const { name, target } = req.body || {};

    if (!isNonEmptyString(name)) return res.status(400).json({ error: 'Goal name is required.' });
    if (name.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({ error: `Goal name must be ${MAX_NAME_LENGTH} characters or fewer.` });
    }

    const value = toMoney(target);
    if (value === null) {
      return res.status(400).json({ error: 'Target amount must be between 0.01 and 9,999,999,999.99.' });
    }

    await db.query(
      'INSERT INTO goals (user_id, name, target_amount) VALUES (?, ?, ?)',
      [req.user.id, name.trim(), value]
    );
    res.status(201).json({ message: 'Goal added' });
  } catch (error) {
    logError('add goal', error);
    res.status(500).json({ error: 'Failed to add goal.' });
  }
});

// --- SAVE TO GOAL ---
router.put('/goals/:id/save', async (req, res) => {
  const goalId = toId(req.params.id);
  const budgetId = toId((req.body || {}).budgetId);
  const amount = toMoney((req.body || {}).amount);

  if (!goalId) return res.status(400).json({ error: 'Invalid goal id.' });
  if (amount === null) {
    return res.status(400).json({ error: 'Amount must be between 0.01 and 9,999,999,999.99.' });
  }
  if (!budgetId) return res.status(400).json({ error: 'No active budget found. Create a budget first.' });

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [goals] = await conn.query(
      'SELECT id, saved_amount, target_amount FROM goals WHERE id = ? AND user_id = ? FOR UPDATE',
      [goalId, req.user.id]
    );
    if (goals.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Goal not found.' });
    }

    const [budgets] = await conn.query(
      'SELECT id, amount_limit, start_date FROM budgets WHERE id = ? AND user_id = ? FOR UPDATE',
      [budgetId, req.user.id]
    );
    if (budgets.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Budget not found.' });
    }

    const remainingTarget = Number(goals[0].target_amount) - Number(goals[0].saved_amount);
    if (exceedsMoney(amount, remainingTarget)) {
      await conn.rollback();
      return res.status(400).json({
        error: `Amount exceeds what is left to save for this goal (${formatMoney(remainingTarget)}).`
      });
    }

    // amount_limit already excludes money moved to goals earlier, so subtract
    // this cycle's expenses to get the amount that can still be moved.
    const [spentRows] = await conn.query(
      `SELECT COALESCE(SUM(amount), 0) AS spent FROM expenses
       WHERE user_id = ? AND budget_id = ? AND deleted_at IS NULL
         AND expense_date >= ? AND expense_date <= ?`,
      [req.user.id, budgetId, toDateString(budgets[0].start_date), localToday()]
    );
    const remainingBudget = Number(budgets[0].amount_limit) - Number(spentRows[0].spent);
    if (exceedsMoney(amount, remainingBudget)) {
      await conn.rollback();
      return res.status(400).json({
        error: `Amount exceeds your remaining budget (${formatMoney(remainingBudget)}).`
      });
    }

    // Record which budget funded this goal so deleting the goal refunds the
    // correct cycle even after the user starts new budgets.
    await conn.query(
      'INSERT INTO goal_contributions (user_id, goal_id, budget_id, amount) VALUES (?, ?, ?, ?)',
      [req.user.id, goalId, budgetId, amount]
    );
    await conn.query(
      'UPDATE goals SET saved_amount = saved_amount + ? WHERE id = ? AND user_id = ?',
      [amount, goalId, req.user.id]
    );
    await conn.query(
      'UPDATE budgets SET amount_limit = amount_limit - ? WHERE id = ? AND user_id = ?',
      [amount, budgetId, req.user.id]
    );

    await conn.commit();
    res.json({ message: 'Funds saved to goal' });
  } catch (error) {
    if (conn) await conn.rollback().catch(() => {});
    logError('save to goal', error);
    res.status(500).json({ error: 'Failed to save to goal.' });
  } finally {
    if (conn) conn.release();
  }
});

// --- UPDATE GOAL ---
router.put('/goals/:id', async (req, res) => {
  try {
    const goalId = toId(req.params.id);
    if (!goalId) return res.status(400).json({ error: 'Invalid goal id.' });

    const { name, target } = req.body || {};
    if (!isNonEmptyString(name)) return res.status(400).json({ error: 'Goal name is required.' });
    if (name.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({ error: `Goal name must be ${MAX_NAME_LENGTH} characters or fewer.` });
    }

    const value = toMoney(target);
    if (value === null) {
      return res.status(400).json({ error: 'Target amount must be between 0.01 and 9,999,999,999.99.' });
    }

    const [goals] = await db.query(
      'SELECT saved_amount FROM goals WHERE id = ? AND user_id = ?',
      [goalId, req.user.id]
    );
    if (goals.length === 0) return res.status(404).json({ error: 'Goal not found.' });

    if (value < Number(goals[0].saved_amount)) {
      return res.status(400).json({ error: 'Target cannot be lower than the amount already saved.' });
    }

    await db.query(
      'UPDATE goals SET name = ?, target_amount = ? WHERE id = ? AND user_id = ?',
      [name.trim(), value, goalId, req.user.id]
    );
    res.json({ message: 'Goal updated' });
  } catch (error) {
    logError('update goal', error);
    res.status(500).json({ error: 'Failed to update goal.' });
  }
});

// --- DELETE GOAL (Refunds money) ---
router.delete('/goals/:id', async (req, res) => {
  const goalId = toId(req.params.id);
  if (!goalId) return res.status(400).json({ error: 'Invalid goal id.' });

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [goals] = await conn.query(
      'SELECT saved_amount FROM goals WHERE id = ? AND user_id = ? FOR UPDATE',
      [goalId, req.user.id]
    );
    if (goals.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Goal not found.' });
    }

    const savedAmount = Number(goals[0].saved_amount);

    // Refund each contribution to the budget that actually funded it.
    const [contributions] = await conn.query(
      'SELECT budget_id, amount FROM goal_contributions WHERE goal_id = ? AND user_id = ? FOR UPDATE',
      [goalId, req.user.id]
    );
    let refunded = 0;
    for (const contribution of contributions) {
      const contributionAmount = Number(contribution.amount);
      await conn.query(
        'UPDATE budgets SET amount_limit = amount_limit + ? WHERE id = ? AND user_id = ?',
        [contributionAmount, contribution.budget_id, req.user.id]
      );
      refunded += contributionAmount;
    }

    // Goals created before contribution tracking have no ledger rows. Refund
    // any unmatched remainder to the latest budget as a best effort.
    const remainder = savedAmount - refunded;
    if (remainder > 0.005) {
      const [budgets] = await conn.query(
        'SELECT id FROM budgets WHERE user_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE',
        [req.user.id]
      );
      if (budgets.length > 0) {
        await conn.query(
          'UPDATE budgets SET amount_limit = amount_limit + ? WHERE id = ? AND user_id = ?',
          [remainder, budgets[0].id, req.user.id]
        );
      }
    }

    await conn.query('DELETE FROM goal_contributions WHERE goal_id = ? AND user_id = ?', [goalId, req.user.id]);
    await conn.query('DELETE FROM goals WHERE id = ? AND user_id = ?', [goalId, req.user.id]);

    await conn.commit();
    res.json({ message: 'Goal deleted and funds refunded.' });
  } catch (error) {
    if (conn) await conn.rollback().catch(() => {});
    logError('delete goal', error);
    res.status(500).json({ error: 'Failed to delete goal.' });
  } finally {
    if (conn) conn.release();
  }
});

// --- UPDATE PROFILE ---
router.put('/profile', async (req, res) => {
  try {
    const { fullName, email } = req.body || {};

    if (!isNonEmptyString(fullName)) return res.status(400).json({ error: 'Full name is required.' });
    if (fullName.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({ error: `Full name must be ${MAX_NAME_LENGTH} characters or fewer.` });
    }
    if (typeof email !== 'string' || email.trim().length > MAX_EMAIL_LENGTH || !isEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ? AND id <> ?',
      [email.trim(), req.user.id]
    );
    if (existing.length > 0) return res.status(409).json({ error: 'That email address is already in use.' });

    await db.query(
      'UPDATE users SET full_name = ?, email = ? WHERE id = ?',
      [fullName.trim(), email.trim(), req.user.id]
    );
    res.json({ message: 'Profile updated' });
  } catch (error) {
    logError('update profile', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// --- DELETE ACCOUNT (all user data) ---
router.delete('/account', async (req, res) => {
  const password = typeof (req.body || {}).password === 'string' ? (req.body || {}).password : '';
  if (!password) return res.status(400).json({ error: 'Current password is required.' });

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [users] = await conn.query(
      'SELECT password_hash FROM users WHERE id = ? FOR UPDATE',
      [req.user.id]
    );
    if (users.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Account not found.' });
    }

    // Re-authenticate before a destructive action. Use 403 rather than 401 so
    // the shared client response handler does not treat it as an expired session.
    const matches = await bcrypt.compare(password, users[0].password_hash);
    if (!matches) {
      await conn.rollback();
      return res.status(403).json({ error: 'Current password is incorrect.' });
    }

    // Delete the ledger first so it also works on databases without the
    // foreign-key cascades from schema.sql.
    await conn.query('DELETE FROM goal_contributions WHERE user_id = ?', [req.user.id]);
    await conn.query('DELETE FROM goals WHERE user_id = ?', [req.user.id]);
    await conn.query('DELETE FROM expenses WHERE user_id = ?', [req.user.id]);
    await conn.query('DELETE FROM budgets WHERE user_id = ?', [req.user.id]);

    const [result] = await conn.query('DELETE FROM users WHERE id = ?', [req.user.id]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Account not found.' });
    }

    await conn.commit();
    res.json({ message: 'Account and all data deleted.' });
  } catch (error) {
    if (conn) await conn.rollback().catch(() => {});
    logError('delete account', error);
    res.status(500).json({ error: 'Failed to delete your account.' });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;
