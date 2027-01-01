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

  // ---- 3. Floating sidebar toggle (desktop) ----
   const readSidebar = () => page.evaluate(() => {
     const t = document.querySelector('button[aria-label="Collapse navigation"], button[aria-label="Expand navigation"]');
     const aside = document.querySelector('aside');
     const body = document.querySelector('.pt-16');
     const rect = aside ? aside.getBoundingClientRect() : null;
     const offCanvas = rect ? rect.left < -10 : null;
     return {
       label: t ? t.getAttribute('aria-label') : null,
       toggleInAside: !!(t && aside && aside.contains(t)),
       left: t ? parseFloat(getComputedStyle(t).left) : null,
       rotated: t ? t.querySelector('svg').classList.contains('rotate-180') : null,
       offCanvas,
       bodyMl: body ? parseFloat(getComputedStyle(body).marginLeft) : null,
       width: rect ? rect.width : null,
     };
   });
  await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2' }); await sleep(2400);
  const openS = await readSidebar();
  check('Floating toggle present, open (Collapse label)', openS.label === 'Collapse navigation');
  check('Toggle is floating (outside sidebar), not inside it', openS.toggleInAside === false);
  check('Toggle hangs at sidebar edge when open (left ~256px)', Math.abs(openS.left - 256) < 3);
  check('Toggle shows < when open (not rotated)', openS.rotated === false);
  check('Sidebar open (not off-canvas) and body shifted (ml ~256px)', openS.offCanvas === false && Math.abs(openS.bodyMl - 256) < 3);
  await page.click('button[aria-label="Collapse navigation"]');
  await sleep(1000);
  const closedS = await readSidebar();
  check('Click toggles closed: Expand label, > (rotated), left ~64', closedS.label === 'Expand navigation' && closedS.rotated === true && Math.abs(closedS.left - 64) < 3);
  check('Sidebar closed (icons-only rail) and body shifted (ml ~64)', closedS.offCanvas === false && Math.abs(closedS.bodyMl - 64) < 3);
  check('Toggle still visible when closed (at left-64)', Math.abs(closedS.left - 64) < 3);
  await page.click('button[aria-label="Expand navigation"]');
  await sleep(1000);
  const reOpen = await readSidebar();
  check('Click re-opens: Collapse label, sidebar visible, body shifted', reOpen.label === 'Collapse navigation' && reOpen.offCanvas === false && Math.abs(reOpen.bodyMl - 256) < 3);
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  check('No horizontal overflow (open/closed)', noOverflow);
  const noDim = await page.evaluate(() => {
    const bad = [...document.querySelectorAll('body *')].some((e) => {
      const cs = getComputedStyle(e);
      if (cs.position !== 'fixed') return false;
      const dark = cs.backgroundColor === 'rgb(0 0 0 / 0.5)' || cs.backgroundColor === 'rgba(0, 0, 0, 0.5)';
      const blur = cs.backdropFilter && cs.backdropFilter !== 'none';
      return dark || blur;
    });
    return !bad;
  });
  check('No dim/blur overlay on body (no fixed dark/blur layer)', noDim);
  const xHiddenDesktop = await page.evaluate(() => { const x = document.querySelector('button[aria-label="Close navigation"]'); if (!x) return true; const cs = getComputedStyle(x); return cs.display === 'none' || cs.visibility === 'hidden' || x.offsetParent === null; });
  check('Desktop: in-panel close X hidden (floating toggle only)', xHiddenDesktop);

  // ---- 4. Mobile (<lg): floating toggle opens/closes overlay, no dim ----
  await page.setViewport({ width: 375, height: 800 });
  await page.goto(WEB + 'dashboard', { waitUntil: 'networkidle2' }); await sleep(2400);
  let mob = await readSidebar();
  check('Mobile starts closed (Expand label, off-canvas)', mob.label === 'Expand navigation' && mob.offCanvas === true);
  await page.click('button[aria-label="Expand navigation"]');
  await sleep(1000);
  mob = await readSidebar();
  check('Mobile: toggle opens sidebar (Collapse label, visible)', mob.label === 'Collapse navigation' && mob.offCanvas === false);
  const noDimMobile = await page.evaluate(() => {
    const bad = [...document.querySelectorAll('body *')].some((e) => {
      const cs = getComputedStyle(e);
      if (cs.position !== 'fixed') return false;
      const dark = cs.backgroundColor === 'rgb(0 0 0 / 0.5)' || cs.backgroundColor === 'rgba(0, 0, 0, 0.5)';
      const blur = cs.backdropFilter && cs.backdropFilter !== 'none';
      return dark || blur;
    });
    return !bad;
  });
  check('Mobile: no dim/blur overlay when sidebar open', noDimMobile);
  const noOverflowMob = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  check('Mobile: no horizontal overflow', noOverflowMob);
  await page.click('button[aria-label="Collapse navigation"]');
  await sleep(1000);
  mob = await readSidebar();
  check('Mobile: toggle closes sidebar (Expand label, off-canvas)', mob.label === 'Expand navigation' && mob.offCanvas === true);
  await page.click('button[aria-label="Expand navigation"]');
  await sleep(900);
  const xVisibleMobile = await page.evaluate(() => { const x = document.querySelector('button[aria-label="Close navigation"]'); if (!x) return false; const cs = getComputedStyle(x); return cs.display !== 'none' && cs.visibility !== 'hidden' && x.offsetParent !== null; });
  check('Mobile: in-panel close X visible', xVisibleMobile);
  await page.click('button[aria-label="Close navigation"]');
  await sleep(900);
  mob = await readSidebar();
  check('Mobile: in-panel X closes sidebar', mob.label === 'Expand navigation' && mob.offCanvas === true);

  check('No page errors', errs.length === 0);
  if (errs.length) console.log('ERRORS:', errs.join(' | '));
  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  await browser.close(); process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('SCRIPT_ERR', e.message); process.exit(1); });