const puppeteer = require('puppeteer-core');
const WEB = 'https://invoice-expense-manager-olive.vercel.app/';
const API = 'https://invoice-expense-manager.onrender.com/api';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failures = 0;
function check(n, c) { console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); if (!c) failures++; }
async function login(page, email, pass) {
  const r = await (await fetch(API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json();
  await page.goto(WEB, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.evaluate((t, u) => { localStorage.setItem('invoice_expense_token', t); localStorage.setItem('invoice_expense_user', JSON.stringify(u)); }, r.token, r.user);
  await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(2000);
}
const bc = async (page, path, expected) => {
  await page.goto(WEB + path, { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1200);
  const txt = await page.evaluate(() => { const n = document.querySelector('nav[aria-label="Breadcrumb"]'); return n ? n.innerText.replace(/\s+/g, ' ').trim() : null; });
  check(`Breadcrumb ${path}`, txt && txt.includes('Home') && txt.includes(expected));
};
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const errors = [];
  // login page password toggle in a FRESH (unauthenticated) context
  const fresh = await browser.createBrowserContext();
  const lpage = await fresh.newPage();
  lpage.on('pageerror', e => errors.push(e.message));
  lpage.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await lpage.goto(WEB + 'login', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1500);
  const t1 = await lpage.evaluate(() => document.querySelector('input[name="password"]')?.type);
  await lpage.evaluate(() => { const b = [...document.querySelectorAll('button[aria-label]')].find(x => x.getAttribute('aria-label') === 'Show password'); if (b) b.click(); });
  await lpage.waitForFunction(() => document.querySelector('input[name="password"]')?.type === 'text', { timeout: 3000 }).catch(() => {});
  const t2 = await lpage.evaluate(() => document.querySelector('input[name="password"]')?.type);
  await lpage.evaluate(() => { const b = [...document.querySelectorAll('button[aria-label]')].find(x => x.getAttribute('aria-label') === 'Hide password'); if (b) b.click(); });
  await lpage.waitForFunction(() => document.querySelector('input[name="password"]')?.type === 'password', { timeout: 3000 }).catch(() => {});
  const t3 = await lpage.evaluate(() => document.querySelector('input[name="password"]')?.type);
  check('Password hidden by default', t1 === 'password');
  check('Password Show reveals', t2 === 'text');
  check('Password Hide re-masks', t3 === 'password');
  await fresh.close();

  // logged-in staff page
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource.*401/.test(m.text())) errors.push(m.text()); });
  await login(page, 'staff@example.com', 'password123');
  await bc(page, '/dashboard', 'Dashboard');
  await bc(page, '/invoices', 'Invoices');
  await bc(page, '/invoices/3', 'Invoice #3');
  await bc(page, '/reports', 'Reports');
  await bc(page, '/settings', 'Settings');
  await bc(page, '/profile', 'Profile');
  await bc(page, '/expenses/new', 'New Expense');

  // profile change password wrong current
  await page.goto(WEB + 'profile', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1200);
  await page.type('input[name="currentPassword"]', 'wrongpass123');
  await page.type('input[name="newPassword"]', 'newpass12345');
  await page.type('input[name="confirmPassword"]', 'newpass12345');
  await page.click('button[type="submit"]');
  try { await page.waitForFunction(() => /incorrect/i.test(document.body.innerText), { timeout: 8000 }); } catch (e) {}
  check('Profile wrong current password shows error', /incorrect/i.test(await page.evaluate(() => document.body.innerText)));

  // staff /users gated
  await page.goto(WEB + 'users', { waitUntil: 'networkidle2', timeout: 60000 });
  try { await page.waitForFunction(() => /admin access required/i.test(document.body.innerText), { timeout: 8000 }); } catch (e) {}
  check('Staff /users gated', /admin access required/i.test(await page.evaluate(() => document.body.innerText)));

  // admin /users lists
  const actx = await browser.createBrowserContext();
  const admin = await actx.newPage();
  await login(admin, 'admin@example.com', 'password123');
  await admin.goto(WEB + 'users', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(2500);
  check('Admin /users lists users', await admin.evaluate(() => document.querySelectorAll('tbody tr').length >= 1));
  await bc(admin, '/users', 'Users');
  await actx.close();

  check('No page errors', errors.length === 0);
  if (errors.length) console.log('ERRORS:', errors.join(' | '));
  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  await browser.close();
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('SCRIPT_ERR', e.message); process.exit(1); });