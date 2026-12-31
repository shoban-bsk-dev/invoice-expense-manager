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

// GET /api/dashboard/chart (monthly income vs expense for chart)
router.get('/chart', async (req, res) => {
  try {
    const { month } = req.query;
    if (!validateMonth(month)) {
      return res.status(400).json({ error: 'month must be in YYYY-MM format', statusCode: 400 });
    }

    const [year, monthNum] = month.split('-').map(Number);
    const startMonth = monthNum >= 3 ? monthNum - 2 : 1;
    const startYear = monthNum >= 3 ? year : year - 1;

    const data = [];
    for (let i = 0; i < 3; i++) {
      const m = startMonth + i;
      const y = startYear;
      const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });

      const s = `${y}-${String(m).padStart(2, '0')}-01`;
      const e = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;

      let iq = `SELECT COALESCE(SUM(amount), 0) AS total FROM invoices WHERE due_date >= $1 AND due_date < $2`;
      let eq = `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE expense_date >= $1 AND expense_date < $2`;
      const vals = [s, e];

      if (req.user.role !== 'admin') {
        const p = vals.length + 1;
        iq += ` AND user_id = $${p}`;
        eq += ` AND user_id = $${p}`;
        vals.push(req.user.id);
      }

      const ir = await pool.query(iq, vals);
      const er = await pool.query(eq, vals);

      data.push({
        key: `${y}-${String(m).padStart(2, '0')}`,
        month: label,
        income: parseFloat(ir.rows[0].total) || 0,
        expense: parseFloat(er.rows[0].total) || 0,
      });
    }

    res.json({ month, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// GET /api/dashboard/recent (recent invoices + expenses combined)
router.get('/recent', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || '5', 10);
    const { month } = req.query;

    let iq = 'SELECT id, client_name AS description, amount, due_date AS date, status, \'invoice\' AS type FROM invoices';
    let eq = 'SELECT id, COALESCE(description, category) AS description, amount, expense_date AS date, NULL::text AS status, \'expense\' AS type FROM expenses';
    const whereI = [];
    const whereE = [];
    const vals = [];

    if (month && validateMonth(month)) {
      const [year, monthNum] = month.split('-').map(Number);
      const startDate = `${year}-${String(monthNum).padStart(2, '0')}-01`;
      const endDate = monthNum === 12 ? `${year + 1}-01-01` : `${year}-${String(monthNum + 1).padStart(2, '0')}-01`;
      whereI.push('due_date >= $' + (vals.length + 1) + ' AND due_date < $' + (vals.length + 2));
      whereE.push('expense_date >= $' + (vals.length + 1) + ' AND expense_date < $' + (vals.length + 2));
      vals.push(startDate, endDate);
    }

    if (req.user.role !== 'admin') {
      whereI.push('user_id = $' + (vals.length + 1));
      whereE.push('user_id = $' + (vals.length + 1));
      vals.push(req.user.id);
    }

    if (whereI.length) iq += ' WHERE ' + whereI.join(' AND ');
    if (whereE.length) eq += ' WHERE ' + whereE.join(' AND ');

    const combined = `(${iq} UNION ALL ${eq}) ORDER BY date DESC LIMIT $${vals.length + 1}`;
    vals.push(limit);

    const result = await pool.query(combined, vals);

    const rows = result.rows.map((r) => ({
      id: r.id,
      type: r.type,
      description: r.description,
      amount: parseFloat(r.amount),
      date: r.date,
      status: r.status,
      amountColor: r.type === 'invoice' ? 'text-green-600' : 'text-red-600',
      amountPrefix: r.type === 'invoice' ? '+' : '−',
    }));

    res.json({ recent: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

module.exports = router;
