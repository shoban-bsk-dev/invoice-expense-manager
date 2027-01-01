const puppeteer = require('puppeteer-core');
const WEB = 'https://invoice-expense-manager-olive.vercel.app/';
const API = 'https://invoice-expense-manager.onrender.com/api';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failures = 0;
function check(n, c) { console.log((c ? 'PASS' : 'FAIL') + ' - ' + n); if (!c) failures++; }
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/401/.test(m.text())) errs.push(m.text()); });
  const l = await (await fetch(API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'staff@example.com', password: 'password123' }) })).json();
  await p.goto(WEB, { waitUntil: 'networkidle2' });
  await p.evaluate((t, u) => { localStorage.setItem('invoice_expense_token', t); localStorage.setItem('invoice_expense_user', JSON.stringify(u)); }, l.token, l.user);
  await p.goto(WEB + 'reports', { waitUntil: 'networkidle2' }); await sleep(3500);
  const txt = await p.evaluate(() => document.body.innerText);
  check('Reports KPIs (revenue/expense/profit/margin)', /revenue|expense|profit|margin|income/i.test(txt));
  check('Reports charts (trend/category)', /trend|category|bar|donut|chart/i.test(txt));
  check('Reports status breakdown table', /status|paid|pending|overdue|breakdown/i.test(txt));
  const opts = await p.evaluate(() => [...document.querySelectorAll('select')].map(s => s.innerText));
  check('Reports period filter present', opts.length > 0);
  const before = await p.evaluate(() => document.body.innerText.length);
  // switch to "All Time" (different from default This Month) to confirm refetch
  await p.evaluate(() => { const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => /All Time/i.test(o.text))); if (s) { const o = [...s.options].find(o => /All Time/i.test(o.text)); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
  await sleep(3000);
  const after = await p.evaluate(() => document.body.innerText.length);
  check('Reports period switch to All Time changes content', after !== before);
  await p.setViewport({ width: 375, height: 800 }); await sleep(1500);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  check('Reports no 375px overflow', !ov);
  check('Reports no page errors', errs.length === 0);
  if (errs.length) console.log('ERRORS:', errs.join(' | '));
  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  await b.close(); process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('SCRIPT_ERR', e.message); process.exit(1); });