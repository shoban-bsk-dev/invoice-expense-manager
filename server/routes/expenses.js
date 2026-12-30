const express = require('express');
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

function parseDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
}

router.use(authenticateToken);

// POST /api/expenses (create)
router.post('/', async (req, res) => {
  try {
    const { category, amount, expense_date, description } = req.body;

    if (!category || String(category).trim() === '') {
      return res.status(400).json({ error: 'category is required', statusCode: 400 });
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return res.status(400).json({ error: 'amount must be greater than 0', statusCode: 400 });
    }

    const date = parseDate(expense_date);
    if (!date) {
      return res.status(400).json({ error: 'expense_date must be a valid date', statusCode: 400 });
    }

    const result = await pool.query(
      `INSERT INTO expenses (user_id, category, amount, expense_date, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, category, amount, expense_date, description, created_at`,
      [req.user.id, String(category).trim(), amountNum, expense_date, description || null]
    );

    res.status(201).json({ message: 'Expense created', expense: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// GET /api/expenses (list + optional ?month=YYYY-MM filter)
router.get('/', async (req, res) => {
  try {
    const { month } = req.query;

    let query = 'SELECT * FROM expenses';
    const values = [];
    let paramIndex = 1;

    if (req.user.role !== 'admin') {
      query += ` WHERE user_id = $${paramIndex++}`;
      values.push(req.user.id);
    }

    if (month) {
      const m = /^(\d{4})-(\d{2})$/.exec(month);
      if (!m) {
        return res.status(400).json({ error: 'month must be in YYYY-MM format', statusCode: 400 });
      }
      const whereClause = req.user.role === 'admin' ? 'WHERE' : 'AND';
      query += ` ${whereClause} to_char(expense_date, 'YYYY-MM') = $${paramIndex++}`;
      values.push(m[1] + '-' + m[2]);
    }

    query += ' ORDER BY expense_date DESC, created_at DESC';

    const result = await pool.query(query, values);
    res.json({ expenses: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// GET /api/expenses/:id (single)
router.get('/:id', async (req, res) => {
  try {
    const expenseId = parseInt(req.params.id, 10);
    if (isNaN(expenseId)) {
      return res.status(400).json({ error: 'Invalid expense id', statusCode: 400 });
    }

    const result = await pool.query(
      'SELECT * FROM expenses WHERE id = $1 AND user_id = $2',
      [expenseId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found', statusCode: 404 });
    }

    res.json({ expense: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// PUT /api/expenses/:id (update)
router.put('/:id', async (req, res) => {
  try {
    const expenseId = parseInt(req.params.id, 10);
    if (isNaN(expenseId)) {
      return res.status(400).json({ error: 'Invalid expense id', statusCode: 400 });
    }

    const { category, amount, expense_date, description } = req.body;

    const existing = await pool.query(
      'SELECT id FROM expenses WHERE id = $1 AND user_id = $2',
      [expenseId, req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found or not authorized', statusCode: 404 });
    }

    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (category !== undefined) {
      if (String(category).trim() === '') {
        return res.status(400).json({ error: 'category cannot be empty', statusCode: 400 });
      }
      updates.push(`category = $${paramIndex++}`);
      values.push(String(category).trim());
    }

    if (amount !== undefined) {
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ error: 'amount must be greater than 0', statusCode: 400 });
      }
      updates.push(`amount = $${paramIndex++}`);
      values.push(amountNum);
    }

    if (expense_date !== undefined) {
      const date = parseDate(expense_date);
      if (!date) {
        return res.status(400).json({ error: 'expense_date must be a valid date', statusCode: 400 });
      }
      updates.push(`expense_date = $${paramIndex++}`);
      values.push(expense_date);
    }

    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      values.push(description === null ? null : description);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update', statusCode: 400 });
    }

    values.push(expenseId);

    const result = await pool.query(
      `UPDATE expenses SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, user_id, category, amount, expense_date, description, created_at`,
      values
    );

    res.json({ message: 'Expense updated', expense: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// DELETE /api/expenses/:id (delete)
router.delete('/:id', async (req, res) => {
  try {
    const expenseId = parseInt(req.params.id, 10);
    if (isNaN(expenseId)) {
      return res.status(400).json({ error: 'Invalid expense id', statusCode: 400 });
    }

    const existing = await pool.query(
      'SELECT id FROM expenses WHERE id = $1 AND user_id = $2',
      [expenseId, req.user.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found or not authorized', statusCode: 404 });
    }

    await pool.query('DELETE FROM expenses WHERE id = $1', [expenseId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

module.exports = router;
