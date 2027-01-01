const express = require('express');
const { Pool } = require('pg');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

router.use(authenticateToken, requireRole('admin'));

// GET /api/users — list all users (admin)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, role, created_at FROM users ORDER BY id ASC'
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// PATCH /api/users/:id/role — change a user's role (admin)
router.patch('/:id/role', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { role } = req.body;
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid user id', statusCode: 400 });
    }
    if (!['admin', 'staff'].includes(role)) {
      return res.status(400).json({ error: 'Role must be admin or staff', statusCode: 400 });
    }
    if (req.user.id === id) {
      return res.status(400).json({ error: 'You cannot change your own role', statusCode: 400 });
    }

    const result = await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, role, created_at',
      [role, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found', statusCode: 404 });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

module.exports = router;