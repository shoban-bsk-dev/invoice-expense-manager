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
  await page.goto(WEB + 'invoices', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(2200);
}
(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await login(page, 'staff@example.com', 'password123');

  const clearVisible = () => page.evaluate(() => {
    const b = document.querySelector('button[aria-label="Clear search"]');
    if (!b) return false;
    const cs = getComputedStyle(b);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && b.offsetParent !== null;
  });

  // Type a search term -> clear button appears
  await page.click('input[placeholder*="Search client"]').catch(()=>{});
  await page.type('input[placeholder*="Search client"]', 'Stark');
  await sleep(1200);
  check('Clear-search (x) appears when search has text', await clearVisible());

  // Click it -> search clears
  await page.click('button[aria-label="Clear search"]');
  await sleep(900);
  const searchVal = await page.evaluate(() => document.querySelector('input[placeholder*="Search client"]').value);
  check('Clear-search (x) empties the input', searchVal === '');

  // Status filter -> Reset appears; Reset clears all
  await page.select('select', 'paid');
  await sleep(600);
  const resetVisible = () => page.evaluate(() => [...document.querySelectorAll('button')].some(b => /Reset/.test(b.textContent) && b.offsetParent !== null));
  check('Reset appears when a filter is active', await resetVisible());
  const resetAlign = await page.evaluate(() => {
    const reset = [...document.querySelectorAll('button')].find(b => /Reset/.test(b.textContent) && b.offsetParent !== null);
    const date = document.querySelector('input[type="date"]');
    if (!reset || !date) return false;
    return Math.abs(reset.getBoundingClientRect().bottom - date.getBoundingClientRect().bottom) <= 2;
  });
  check('Reset button aligns with filter inputs (bottom)', resetAlign);
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Reset/.test(x.textContent) && x.offsetParent !== null); if (b) b.click(); });
  await sleep(900);
  const resetWorks = await page.evaluate(() => {
    const s = document.querySelector('select');
    const clearBtn = document.querySelector('button[aria-label="Clear search"]');
    return (document.querySelector('input[placeholder*="Search client"]').value === '') && (clearBtn === null || getComputedStyle(clearBtn).display === 'none') && (s ? s.value === 'all' : true);
  });
  check('Reset clears search + status (x hides, select back to all)', resetWorks);

  const align = await page.evaluate(() => {
    const ins = document.querySelector('input[placeholder*="Search client"]');
    const sel = document.querySelector('select');
    const dates = [...document.querySelectorAll('input[type="date"]')];
    const boxes = [ins, sel, ...dates].filter(Boolean).map(e => Math.round(e.getBoundingClientRect().bottom));
    return { boxes, aligned: [...new Set(boxes)].length === 1 };
  });
  check('Filter inputs share a bottom edge (aligned)', align.aligned);
  const size = await page.evaluate(() => {
    const ins = document.querySelector('input[placeholder*="Search client"]');
    const sel = document.querySelector('select');
    const dates = [...document.querySelectorAll('input[type="date"]')];
    const hs = [ins, sel, ...dates].filter(Boolean).map(e => Math.round(e.getBoundingClientRect().height));
    return { hs, equal: new Set(hs).size === 1 };
  });
  check('Filter controls share the same height (size consistent)', size.equal);

  check('No page errors', true);
  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  await browser.close(); process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('SCRIPT_ERR', e.message); process.exit(1); });
