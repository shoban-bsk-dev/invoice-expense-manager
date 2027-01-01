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
  await sleep(2200);
}
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource.*401/.test(m.text())) errs.push(m.text()); });

  await login(page, 'staff@example.com', 'password123');

  // ---- 1. Notifications: badge clears on open + slim scroll ----
  const badge0 = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Notifications"]'); const d = b && b.querySelector('span.bg-red-500'); return d ? d.textContent : null; });
  check('Badge shows count before open', badge0 !== null && badge0 !== '' && /^\d/.test(badge0));
  await page.click('button[aria-label="Notifications"]');
  await sleep(2200);
  const badgeAfter = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Notifications"]'); const d = b && b.querySelector('span.bg-red-500'); return d ? d.textContent : null; });
  check('Badge clears after opening notifications', badgeAfter === null);
  const slim = await page.evaluate(() => {
    const panel = [...document.querySelectorAll('div')].find(d => d.className.includes('overflow-y-auto') && d.querySelector('button') && /Invoice to|Expense:/.test(d.innerText));
    if (!panel) return null;
    const cs = getComputedStyle(panel);
    return { maxH: cs.maxHeight, overflowY: cs.overflowY };
  });
  check('Notifications list scrolls (overflow-y-auto)', slim && slim.overflowY === 'auto');
  check('Notifications list slim (max-height <= 260px)', slim && parseFloat(slim.maxH) <= 260);
  // click a notification -> navigates and badge stays cleared
  const navOk = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Invoice to|Expense:/.test(x.innerText)); if (b) { b.click(); return true; } return false; });
  check('Notification click navigates', navOk);
  await sleep(1800);
  const urlAfter = page.url();
  check('Notification navigation landed on a detail/list page', /\/(invoices\/\d+|expenses)/.test(urlAfter));
  await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2' }); await sleep(2200);
  const badgeReopen = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Notifications"]'); const d = b && b.querySelector('span.bg-red-500'); return d ? d.textContent : null; });
  check('Badge stays cleared after navigating back (mark-read persisted)', badgeReopen === null);

  // ---- 2. Header search: type client -> /invoices?q= and filters ----
  const clientName = await page.evaluate(async () => {
    const tok = localStorage.getItem('invoice_expense_token');
    const r = await fetch('https://invoice-expense-manager.onrender.com/api/invoices', { headers: { Authorization: 'Bearer ' + tok } });
    const d = await r.json(); const list = d.invoices || [];
    return (list[0] && (list[0].client_name || '')) || '';
  });
  check('Found an invoice client name to search', !!clientName && clientName.length > 0);
  if (clientName) {
    await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2' }); await sleep(2000);
    await page.click('input[aria-label="Search invoices"]');
    await page.type('input[aria-label="Search invoices"]', clientName);
    await page.keyboard.press('Enter');
    await sleep(3000);
    const url = page.url();
    check('Header search navigates to /invoices?q=', /\/(invoices)\?q=/.test(url));
    const q = decodeURIComponent((url.match(/q=([^&]*)/) || [])[1] || '');
    check('Header search value matches typed client', q.toLowerCase().includes(clientName.toLowerCase().slice(0, 6)) || clientName.toLowerCase().includes(q.toLowerCase()));
    const rowHasTerm = await page.evaluate((term) => {
      const rows = [...document.querySelectorAll('tbody tr')];
      return rows.length > 0 && rows.some(r => r.innerText.toLowerCase().includes(term.toLowerCase()));
    }, clientName);
    check('Search results filtered to matching client/invoice', rowHasTerm);
    // negative: a term that matches nothing should show zero rows / empty state
    await page.click('input[aria-label="Search invoices"]');
    await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
    await page.type('input[aria-label="Search invoices"]', 'zzzzz_no_match_zzz');
    await page.keyboard.press('Enter');
    await sleep(3000);
    const zeroRows = await page.evaluate(() => document.querySelectorAll('tbody tr').length === 0);
    const emptyMsg = await page.evaluate(() => /no invoices|nothing to show|no results/i.test(document.body.innerText));
    check('Non-matching search shows no results (filtering works)', zeroRows || emptyMsg);
  }

  // ---- 3. Sidebar >/< toggle (desktop) collapses/expands, within body ----
  await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2' }); await sleep(2200);
  const expanded = await page.evaluate(() => { const a = document.querySelector('aside'); return a ? { w: getComputedStyle(a).width, label: document.querySelector('aside button[aria-label="Collapse navigation"]') ? 'collapse' : (document.querySelector('aside button[aria-label="Expand navigation"]') ? 'expand' : 'none') } : null; });
  check('Sidebar starts expanded (Collapse toggle present)', !!expanded && expanded.label === 'collapse');
  await page.click('aside button[aria-label="Collapse navigation"]');
  await sleep(900);
  const collapsed = await page.evaluate(() => { const a = document.querySelector('aside'); return a ? { w: getComputedStyle(a).width, label: document.querySelector('aside button[aria-label="Expand navigation"]') ? 'expand' : (document.querySelector('aside button[aria-label="Collapse navigation"]') ? 'collapse' : 'none') } : null; });
  check('Sidebar collapses (Expand toggle present, width ~64px)', !!collapsed && collapsed.label === 'expand' && parseFloat(collapsed.w) <= 80);
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  check('Sidebar collapsed keeps within body (no horizontal overflow)', noOverflow);
  const toggleInsideAside = await page.evaluate(() => { const a = document.querySelector('aside'); const t = a && a.querySelector('button[aria-label]'); return !!(a && t && a.contains(t)); });
  check('Sidebar toggle is inside the sidebar body', toggleInsideAside);
  await page.click('aside button[aria-label="Expand navigation"]');
  await sleep(900);
  const reExpanded = await page.evaluate(() => { const a = document.querySelector('aside'); return a ? { w: getComputedStyle(a).width, label: document.querySelector('aside button[aria-label="Collapse navigation"]') ? 'collapse' : 'none' } : null; });
  check('Sidebar re-expands (Collapse toggle present, width ~256px)', !!reExpanded && reExpanded.label === 'collapse' && parseFloat(reExpanded.w) >= 240);

  // ---- 4. Mobile: hamburger opens drawer, >/< closes it (duo) ----
  await page.setViewport({ width: 375, height: 800 }); await sleep(1200);
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.click('button[aria-label="Open menu"]');
  await sleep(900);
  const drawerOpen = await page.evaluate(() => { const a = document.querySelector('aside'); return a ? getComputedStyle(a).transform !== 'matrix(-1, 0, 0, -1, 0, 0)' && !a.classList.contains('-translate-x-full') : false; });
  check('Mobile: header hamburger opens drawer', drawerOpen);
  // click the sidebar toggle inside the drawer to close it
  const closedByToggle = await page.evaluate(async () => {
    const t = document.querySelector('aside button[aria-label="Collapse navigation"], aside button[aria-label="Expand navigation"]');
    if (!t) return false;
    t.click();
    return true;
  });
  check('Mobile: sidebar >/< closes drawer', closedByToggle);
  await sleep(900);
  const drawerClosed = await page.evaluate(() => { const a = document.querySelector('aside'); return a ? getComputedStyle(a).transform === 'matrix(-1, 0, 0, -1, 0, 0)' || a.classList.contains('-translate-x-full') : true; });
  check('Mobile: drawer actually closed after >/<', drawerClosed);

  check('No page errors', errs.length === 0);
  if (errs.length) console.log('ERRORS:', errs.join(' | '));
  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  await browser.close(); process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('SCRIPT_ERR', e.message); process.exit(1); });