require('dotenv').config();
const fs = require('fs');
const path = require('path');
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
    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
    const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    const seed = fs.readFileSync(seedPath, 'utf8');
    await pool.query(schema);
    console.log('schema applied');
    await pool.query(seed);
    console.log('seed applied');
  } catch (e) {
    console.error('DB APPLY ERROR:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
