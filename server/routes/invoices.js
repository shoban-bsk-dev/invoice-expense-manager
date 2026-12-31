const express = require('express');
const { Pool } = require('pg');
const PDFDocument = require('pdfkit');
const { authenticateToken, requireRole } = require('../middleware/auth');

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

// POST /api/invoices (create, requires auth)
router.post('/', async (req, res) => {
  const client = await pool.connect();
  try {
    const { client_name, amount, tax, due_date, status, line_items } = req.body;

    if (!client_name || String(client_name).trim() === '') {
      return res.status(400).json({ error: 'client_name is required', statusCode: 400 });
    }

    const due = parseDate(due_date);
    if (!due) {
      return res.status(400).json({ error: 'due_date must be a valid date', statusCode: 400 });
    }

    const taxNum = tax === undefined || tax === null ? 0 : parseFloat(tax);
    const statusVal = status || 'pending';

    await client.query('BEGIN');

    let amountNum = amount === undefined || amount === null ? 0 : parseFloat(amount);
    let itemsToInsert = line_items || [];

    if (itemsToInsert.length > 0) {
      amountNum = itemsToInsert.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    }

    if (isNaN(amountNum) || amountNum <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'amount must be greater than 0', statusCode: 400 });
    }

    const result = await client.query(
      `INSERT INTO invoices (user_id, client_name, amount, tax, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, client_name, amount, tax, due_date, status, created_at`,
      [req.user.id, String(client_name).trim(), amountNum, taxNum, due_date, statusVal]
    );

    const invoiceId = result.rows[0].id;

    for (const item of itemsToInsert) {
      const desc = String(item.description || '').trim();
      if (!desc) continue;
      const qty = parseFloat(item.quantity) || 1;
      const rate = parseFloat(item.rate) || 0;
      const itemAmt = parseFloat(item.amount) || (qty * rate);
      await client.query(
        `INSERT INTO invoice_line_items (invoice_id, description, quantity, rate, amount)
         VALUES ($1, $2, $3, $4, $5)`,
        [invoiceId, desc, qty, rate, itemAmt]
      );
    }

    await client.query('COMMIT');

    // Fetch line items to return
    const itemsResult = await pool.query(
      'SELECT * FROM invoice_line_items WHERE invoice_id = $1 ORDER BY id',
      [invoiceId]
    );

    res.status(201).json({
      message: 'Invoice created',
      invoice: { ...result.rows[0], line_items: itemsResult.rows },
    });
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  } finally {
    client.release();
  }
});

// GET /api/invoices (list user's invoices; admin sees all)
router.get('/', async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const result = await pool.query(
        'SELECT i.*, u.email FROM invoices i JOIN users u ON i.user_id = u.id ORDER BY i.created_at DESC'
      );
      return res.json({ invoices: result.rows });
    }

    const result = await pool.query(
      'SELECT * FROM invoices WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ invoices: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// GET /api/invoices/:id (single invoice)
router.get('/:id', async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.id, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice id', statusCode: 400 });
    }

    let result;
    if (req.user.role === 'admin') {
      result = await pool.query(
        'SELECT i.*, u.email FROM invoices i JOIN users u ON i.user_id = u.id WHERE i.id = $1',
        [invoiceId]
      );
    } else {
      result = await pool.query(
        'SELECT * FROM invoices WHERE id = $1 AND user_id = $2',
        [invoiceId, req.user.id]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found', statusCode: 404 });
    }

    const invoice = result.rows[0];
    const itemsResult = await pool.query(
      'SELECT * FROM invoice_line_items WHERE invoice_id = $1 ORDER BY id',
      [invoiceId]
    );

    res.json({ invoice: { ...invoice, line_items: itemsResult.rows } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// PUT /api/invoices/:id (update, owner or admin only)
router.put('/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const invoiceId = parseInt(req.params.id, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice id', statusCode: 400 });
    }

    const { client_name, amount, tax, due_date, status, line_items } = req.body;

    let query = 'SELECT * FROM invoices WHERE id = $1';
    const params = [invoiceId];
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      params.push(req.user.id);
    }

    const existing = await client.query(query, params);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found or not authorized', statusCode: 404 });
    }

    await client.query('BEGIN');

    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (client_name !== undefined) {
      if (String(client_name).trim() === '') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'client_name cannot be empty', statusCode: 400 });
      }
      updates.push(`client_name = $${paramIndex++}`);
      values.push(String(client_name).trim());
    }

    let amountNum = null;
    if (amount !== undefined) {
      amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'amount must be greater than 0', statusCode: 400 });
      }
      updates.push(`amount = $${paramIndex++}`);
      values.push(amountNum);
    }

    if (tax !== undefined) {
      const taxNum = parseFloat(tax);
      if (isNaN(taxNum)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'tax must be a valid number', statusCode: 400 });
      }
      updates.push(`tax = $${paramIndex++}`);
      values.push(taxNum);
    }

    if (due_date !== undefined) {
      const due = parseDate(due_date);
      if (!due) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'due_date must be a valid date', statusCode: 400 });
      }
      updates.push(`due_date = $${paramIndex++}`);
      values.push(due_date);
    }

    if (status !== undefined) {
      updates.push(`status = $${paramIndex++}`);
      values.push(status);
    }

    if (updates.length > 0) {
      values.push(invoiceId);
      await client.query(
        `UPDATE invoices SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, user_id, client_name, amount, tax, due_date, status, created_at`,
        values
      );
    }

    // Replace line items if provided
    if (line_items !== undefined) {
      await client.query('DELETE FROM invoice_line_items WHERE invoice_id = $1', [invoiceId]);
      for (const item of line_items) {
        const desc = String(item.description || '').trim();
        if (!desc) continue;
        const qty = parseFloat(item.quantity) || 1;
        const rate = parseFloat(item.rate) || 0;
        const itemAmt = parseFloat(item.amount) || (qty * rate);
        await client.query(
          `INSERT INTO invoice_line_items (invoice_id, description, quantity, rate, amount)
           VALUES ($1, $2, $3, $4, $5)`,
          [invoiceId, desc, qty, rate, itemAmt]
        );
      }
    }

    await client.query('COMMIT');

    const invResult = await pool.query(
      'SELECT * FROM invoices WHERE id = $1',
      [invoiceId]
    );
    const itemsResult = await pool.query(
      'SELECT * FROM invoice_line_items WHERE invoice_id = $1 ORDER BY id',
      [invoiceId]
    );

    res.json({
      message: 'Invoice updated',
      invoice: { ...invResult.rows[0], line_items: itemsResult.rows },
    });
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  } finally {
    client.release();
  }
});

// DELETE /api/invoices/:id (delete, owner or admin only)
router.delete('/:id', async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.id, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice id', statusCode: 400 });
    }

    let query = 'SELECT id FROM invoices WHERE id = $1';
    const params = [invoiceId];
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      params.push(req.user.id);
    }

    const existing = await pool.query(query, params);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found or not authorized', statusCode: 404 });
    }

    await pool.query('DELETE FROM invoices WHERE id = $1', [invoiceId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', statusCode: 500 });
  }
});

// GET /api/invoices/:id/pdf (generate PDF, return file)
router.get('/:id/pdf', async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.id, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice id', statusCode: 400 });
    }

    let query = 'SELECT * FROM invoices WHERE id = $1';
    const values = [invoiceId];
    if (req.user.role !== 'admin') {
      query += ' AND user_id = $2';
      values.push(req.user.id);
    }

    const result = await pool.query(query, values);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found or not authorized', statusCode: 404 });
    }

    const inv = result.rows[0];

    const itemsResult = await pool.query(
      'SELECT * FROM invoice_line_items WHERE invoice_id = $1 ORDER BY id',
      [invoiceId]
    );
    const lineItems = itemsResult.rows;

    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${inv.id}.pdf"`);
    doc.pipe(res);

    doc.fontSize(26).text('INVOICE', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Invoice #: INV-${String(inv.id).padStart(4, '0')}`);
    doc.text(`Client: ${inv.client_name}`);
    doc.text(`Due Date: ${inv.due_date}`);
    doc.text(`Status: ${inv.status}`);
    doc.moveDown();

    if (lineItems.length > 0) {
      doc.fontSize(12).text('Items', { underline: true });
      doc.moveDown(0.5);
      const startY = doc.y;
      doc.fontSize(10);
      doc.text('Description', 50, doc.y);
      doc.text('Qty', 300, doc.y);
      doc.text('Rate', 360, doc.y);
      doc.text('Amount', 450, doc.y, { align: 'right' });
      doc.moveDown(0.5);
      let y = doc.y;
      for (const item of lineItems) {
        doc.text(item.description, 50, y);
        doc.text(String(item.quantity), 300, y);
        doc.text('$' + Number(item.rate).toFixed(2), 360, y);
        doc.text('$' + Number(item.amount).toFixed(2), 450, y, { align: 'right' });
        y += 20;
      }
      doc.y = y + 10;
      doc.moveDown();
    }

    const subtotal = Number(inv.amount);
    const taxAmt = Number(inv.tax || 0);
    const total = subtotal + taxAmt;

    doc.fontSize(12).text(`Subtotal: $${subtotal.toFixed(2)}`, { align: 'right' });
    doc.text(`Tax: $${taxAmt.toFixed(2)}`, { align: 'right' });
    doc.fontSize(14).text(`Total: $${total.toFixed(2)}`, { align: 'right' });
    doc.moveDown();
    doc.fontSize(10).text('Generated by Invoice & Expense Manager', { align: 'center', color: '#666' });

    doc.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Server error', statusCode: 500 });
    }
  }
});

module.exports = router;
