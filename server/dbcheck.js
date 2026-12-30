require('dotenv').config();
const { Pool } = require('pg');
const { parse } = require('pg-connection-string');

function connectPool() {
  const parsed = parse(process.env.DATABASE_URL);
  return new Pool({
    host: parsed.host,
    port: parsed.port,
    user: parsed.user,
    password: parsed.password,
    database: parsed.database,
    ssl: { rejectUnauthorized: false },
  });
}

async function main() {
  const pool = connectPool();
  try {
    const t = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1"
    );
    console.log('PUBLIC TABLES:', t.rows.map((x) => x.table_name).join(', ') || 'none');
    const u = await pool.query('SELECT id, email, role FROM users ORDER BY id');
    console.log('USERS:', u.rows.length ? u.rows.map((x) => `${x.id}:${x.email}:${x.role}`).join(', ') : 'none');
    for (const table of ['invoices', 'expenses']) {
      try {
        const c = await pool.query(`SELECT count(*)::int AS c FROM ${table}`);
        console.log(`${table} count:`, c.rows[0].c);
      } catch (e) {
        console.log(`${table} count: ERROR ${e.message}`);
      }
    }
  } catch (e) {
    console.error('DB ERROR:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();

