const puppeteer = require('puppeteer-core');
const WEB = 'https://invoice-expense-manager-olive.vercel.app/';
const API = 'https://invoice-expense-manager.onrender.com/api';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failures = 0;
function check(name, cond) { console.log((cond ? 'PASS' : 'FAIL') + ' - ' + name); if (!cond) failures++; }

async function login(page, email, pass) {
  const r = await (await fetch(API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json();
  await page.goto(WEB, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.evaluate((t, u) => { localStorage.setItem('invoice_expense_token', t); localStorage.setItem('invoice_expense_user', JSON.stringify(u)); }, r.token, r.user);
  await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(2500);
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });

  // ---- Staff: logo, per-user name/initials, notifications, profile, new expense/invoice theme ----
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await login(page, 'staff@example.com', 'password123');

  check('Header shows InvExp logo', await page.evaluate(() => document.body.innerText.includes('InvExp')));
  try { await page.waitForFunction(() => { const b = document.querySelector('button[aria-label="Notifications"]'); return b && /\d/.test(b.textContent); }, { timeout: 15000 }); } catch (e) { console.log('WARN: badge never populated'); }
  const staffUI = await page.evaluate(() => {
    const avatar = [...document.querySelectorAll('span')].find(s => s.className.includes('rounded-full') && s.className.includes('bg-blue-600') && /^[A-Z]{1,3}$/.test(s.textContent.trim()));
    const userBtn = [...document.querySelectorAll('button')].find(b => b.querySelector('span.bg-blue-600'));
    return {
      initials: avatar ? avatar.textContent.trim() : null,
      userBtnText: userBtn ? userBtn.innerText.replace(/\s+/g, ' ').trim() : null,
    };
  });
  check('Staff avatar initials = ST', staffUI.initials === 'ST');
  check('Staff header shows name Staff', /Staff/.test(staffUI.userBtnText || ''));

  // notifications badge + dropdown
  const badge = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Notifications"]'); return b ? (b.textContent.trim() || null) : null; });
  check('Notification badge shows count (2)', badge === '2');
  await page.click('button[aria-label="Notifications"]');
  await sleep(1200);
  const notif = await page.evaluate(() => {
    const d = [...document.querySelectorAll('div')].find(x => x.className.includes('max-w-[90vw]') && x.className.includes('bg-white'));
    return { hasTitle: document.body.innerText.includes('Notifications'), items: document.querySelectorAll('button.w-full.text-left').length, text: document.body.innerText.includes('Invoice to') || document.body.innerText.includes('Expense:') };
  });
  check('Notification dropdown opens with items', notif.hasTitle && notif.items >= 1 && notif.text);
  // click first notification item -> navigate
  const firstItem = await page.evaluateHandle(() => [...document.querySelectorAll('button')].find(b => /Invoice to|Expense:/.test(b.innerText)));
  if (firstItem && !(await firstItem.evaluate(el => !el).catch(() => true))) {
    await firstItem.asElement().click();
    await sleep(2000);
    const url = page.url();
    check('Clicking notification navigates', /\/(invoices\/\d+|expenses)/.test(url));
  } else check('Clicking notification navigates', false);
  await page.keyboard.press('Escape').catch(()=>{});
  await sleep(500);

  // profile no user id
  await page.goto(WEB + 'profile', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1500);
  const prof = await page.evaluate(() => document.body.innerText);
  check('Profile no longer shows User ID', !/User ID/i.test(prof));
  check('Profile shows email + role', prof.includes('staff@example.com') && /staff/i.test(prof));

  // new expense theme (no duplicate header block)
  await page.goto(WEB + 'expenses/new', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1500);
  const ef = await page.evaluate(() => ({
    text: document.body.innerText,
    breadcrumb: (document.querySelector('nav[aria-label="Breadcrumb"]')||{}).innerText,
  }));
  check('New Expense: no duplicate subtitle', !/Create a new expense/i.test(ef.text));
  check('New Expense: has form controls', /Save Expense/i.test(ef.text) && /Category/i.test(ef.text) && /Amount/i.test(ef.text));
  check('New Expense: breadcrumb present', /New Expense/.test(ef.breadcrumb || ''));

  // new invoice theme
  await page.goto(WEB + 'invoices/new', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1500);
  const inf = await page.evaluate(() => ({ text: document.body.innerText }));
  check('New Invoice: no duplicate subtitle', !/Create a new invoice/i.test(inf.text));
  check('New Invoice: has form', /Create Invoice/i.test(inf.text) && /Client Name/i.test(inf.text));

  // mobile overflow on new expense
  await page.setViewport({ width: 375, height: 800 });
  await page.goto(WEB + 'expenses/new', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(1200);
  const ov = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  check('New Expense: no horizontal overflow at 375px', !ov);

  check('Staff session no page errors', errors.length === 0);
  if (errors.length) console.log('ERRORS:', errors.join(' | '));
  await ctx.close();

  // ---- Admin: different avatar/name ----
  const actx = await browser.createBrowserContext();
  const apage = await actx.newPage();
  await login(apage, 'admin@example.com', 'password123');
  const adminUI = await apage.evaluate(() => {
    const avatar = [...document.querySelectorAll('span')].find(s => s.className.includes('rounded-full') && s.className.includes('bg-blue-600') && /^[A-Z]{1,3}$/.test(s.textContent.trim()));
    const userBtn = [...document.querySelectorAll('button')].find(b => b.querySelector('span.bg-blue-600'));
    return { initials: avatar ? avatar.textContent.trim() : null, userBtnText: userBtn ? userBtn.innerText.replace(/\s+/g, ' ').trim() : null };
  });
  check('Admin avatar initials = AD', adminUI.initials === 'AD');
  check('Admin header shows name Admin', /Admin/.test(adminUI.userBtnText || ''));
  check('Admin vs Staff differ', adminUI.initials !== staffUI.initials);
  await actx.close();

  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  await browser.close();
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('SCRIPT_ERR', e.message); process.exit(1); });