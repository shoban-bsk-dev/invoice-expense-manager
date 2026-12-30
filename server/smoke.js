require('dotenv').config();
const { spawn } = require('child_process');
const express = require('express');
const { authenticateToken, requireRole } = require('./middleware/auth');

const BASE = 'http://127.0.0.1:5000';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function api(method, path, { headers = {}, body } = {}) {
  const opts = { method, headers };
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(BASE + path, opts);
  let json = null;
  try {
    json = await res.json();
  } catch (e) {}
  return { status: res.status, json };
}

async function main() {
  // Start the real server (server/index.js) as a child process
  const child = spawn(process.execPath, ['index.js'], { cwd: __dirname, env: process.env });
  child.stdout.on('data', (d) => process.stdout.write('[srv] ' + d));
  child.stderr.on('data', (d) => process.stdout.write('[srv-err] ' + d));

  // Wait for server to come up
  let up = false;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE + '/health');
      if (r.ok) {
        up = true;
        break;
      }
    } catch (e) {}
    await sleep(200);
  }
  if (!up) {
    console.error('Server did not start');
    child.kill();
    process.exit(1);
  }

  // In-process app to exercise authenticateToken / requireRole
  const mapp = express();
  mapp.get('/protected', authenticateToken, (req, res) => res.json({ ok: true, user: req.user }));
  mapp.get('/admin', authenticateToken, requireRole('admin'), (req, res) => res.json({ ok: true }));
  const mserver = mapp.listen(0);
  const mbase = `http://127.0.0.1:${mserver.address().port}`;

  const results = [];
  function check(name, cond, extra) {
    results.push({ name, pass: !!cond, extra: extra === undefined ? '' : JSON.stringify(extra) });
  }

  try {
    // Task 4 / base checks
    let r = await api('GET', '/health');
    check('GET /health -> 200 {status:"ok"}', r.status === 200 && r.json && r.json.status === 'ok', r);

    r = await api('GET', '/api/does-not-exist');
    check('GET unknown route -> 404 via global handler', r.status === 404, r);

    r = await api('POST', '/api/auth/signup', { body: {} });
    check('signup {} -> 400', r.status === 400, r);

    r = await api('POST', '/api/auth/signup', { body: { email: 'not-an-email', password: 'secret123' } });
    check('signup invalid email -> 400', r.status === 400, r);

    r = await api('POST', '/api/auth/signup', { body: { email: 't4@example.com', password: '123' } });
    check('signup short password -> 400', r.status === 400, r);

    const testEmail = `smoke-${Date.now()}@example.com`;
    r = await api('POST', '/api/auth/signup', { body: { email: testEmail, password: 'secret123' } });
    check('signup new user -> 201 + token', r.status === 201 && r.json && r.json.token, r);

    r = await api('POST', '/api/auth/signup', { body: { email: testEmail, password: 'secret123' } });
    check('duplicate signup -> 400', r.status === 400, r);

    r = await api('POST', '/api/auth/login', { body: { email: testEmail, password: 'wrongpass' } });
    check('login wrong password -> 401', r.status === 401, r);

    r = await api('POST', '/api/auth/login', { body: { email: 'nobody@example.com', password: 'x' } });
    check('login unknown email -> 401', r.status === 401, r);

    r = await api('POST', '/api/auth/login', { body: { email: 'admin@example.com', password: 'password123' } });
    check('login seed admin (password123) -> 200 + token', r.status === 200 && r.json && r.json.token, r);
    const adminToken = r.json && r.json.token;

    r = await api('POST', '/api/auth/login', { body: { email: 'staff@example.com', password: 'password123' } });
    check('login seed staff (password123) -> 200 + token', r.status === 200 && r.json && r.json.token, r);
    const staffToken = r.json && r.json.token;

    // Middleware tests
    let mr = await fetch(mbase + '/protected');
    check('GET /protected without token -> 401', mr.status === 401, mr.status);

    mr = await fetch(mbase + '/protected', { headers: { authorization: 'Bearer invalid.token.here' } });
    check('GET /protected with invalid token -> 403', mr.status === 403, mr.status);

    mr = await fetch(mbase + '/protected', { headers: { authorization: 'Bearer ' + adminToken } });
    check('GET /protected with valid token -> 200', mr.status === 200, mr.status);

    mr = await fetch(mbase + '/admin', { headers: { authorization: 'Bearer ' + staffToken } });
    check('GET /admin with staff token -> 403', mr.status === 403, mr.status);

    mr = await fetch(mbase + '/admin', { headers: { authorization: 'Bearer ' + adminToken } });
    check('GET /admin with admin token -> 200', mr.status === 200, mr.status);

    // Server still alive after all requests
    r = await api('GET', '/health');
    check('GET /health still 200 after tests', r.status === 200, r);
  } finally {
    console.log('\n===== SMOKE RESULTS =====');
    for (const t of results) {
      console.log((t.pass ? 'PASS' : 'FAIL') + ' | ' + t.name + (t.pass ? '' : ' | ' + t.extra));
    }
    const failed = results.filter((t) => !t.pass);
    console.log(`\n${results.length - failed.length}/${results.length} passed`);
    child.kill();
    mserver.close();
    process.exit(failed.length ? 1 : 0);
  }
}

main();
