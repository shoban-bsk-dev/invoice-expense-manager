const express = require('express');
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

router.use(authenticateToken);

function currentMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function validateMonth(month) {
  return /^\d{4}-\d{2}$/.test(month);
}

router.get('/summary', async (req, res) => {
  try {
    const month = req.query.month || currentMonth();
    if (!validateMonth(month)) {
      return res.status(400).json({ error: 'month must be in YYYY-MM format', statusCode: 400 });
    }

    const [year, monthNum] = month.split('-').map(Number);
    const startDate = `${year}-${String(monthNum).padStart(2, '0')}-01`;
    const endDate = monthNum === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(monthNum + 1).padStart(2, '0')}-01`;

    let incomeQuery = `SELECT COALESCE(SUM(amount), 0) AS total FROM invoices WHERE due_date >= $1 AND due_date < $2`;
    let expenseQuery = `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE expense_date >= $1 AND expense_date < $2`;
    const values = [startDate, endDate];

    if (req.user.role !== 'admin') {
      const userIdParam = values.length + 1;
      incomeQuery += ` AND user_id = $${userIdParam}`;
      expenseQuery += ` AND user_id = $${userIdParam}`;
      values.push(req.user.id);
    }

    const incomeResult = await pool.query(incomeQuery, values);
    const expenseResult = await pool.query(expenseQuery, values);

    const income = parseFloat(incomeResult.rows[0].total) || 0;
    const expense = parseFloat(expenseResult.rows[0].total) || 0;

    res.json({
      month,
      income,
      expense,
      profit: income - expense
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

module.exports = router;
