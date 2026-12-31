const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres.hovbjwxvcndrkxnwvaie:JYIE6VRFSWHdpY4S@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});
(async () => {
  await pool.query(`CREATE TABLE IF NOT EXISTS invoice_line_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES invoices(id) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    quantity DECIMAL(12, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    rate DECIMAL(12, 2) NOT NULL CHECK (rate >= 0),
    amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`);
  console.log('line_items table created');
  process.exit(0);
})().catch(e => { console.error('migration error:', e.message); process.exit(1); });
