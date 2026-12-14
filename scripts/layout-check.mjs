// Layout regression check (Playwright): node scripts/layout-check.mjs [base-url]
// Fails if a Top card is narrower than 220px, an "Also watch" pill shows fewer than 3 ticker characters,
// the page scrolls sideways, or the search box does not start at the content's left edge (≥1280),
// at 1280/1440/1920/2560 and 390, light and dark, plus Focus mode at 1440 dark and 2560 light.
// Uses the `playwright` package; set PW=<path to playwright> if it is installed globally.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');
const base = process.argv[2] || 'https://alpha.zerobots.network';
const fails = [];
const b = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
for (const [w, th, fo] of [1280, 1440, 1920, 2560, 390].flatMap((w) => ['light', 'dark'].map((th) => [w, th, 0])).concat([[1440, 'dark', 1], [2560, 'light', 1]])) {
  const p = await b.newPage({ viewport: { width: w, height: 1100 } });
  await p.addInitScript(([t, fo]) => { localStorage.setItem('zb.a2', '1'); localStorage.setItem('zb.alpha.theme', t); localStorage.setItem('zb.focus', fo ? 'true' : 'false'); }, [th, fo]);
  await p.goto(base + '/');
  await p.waitForSelector('#t5 > .t5', { timeout: 30000 }).catch(() => fails.push(`${w} ${th}${fo ? ' focus' : ''}: no Top cards`));
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('#t5 > .t5')].map((c) => Math.round(c.getBoundingClientRect().width));
    const cv = document.createElement('canvas').getContext('2d');
    const pills = [...document.querySelectorAll('#awStrip .awp b')].map((e) => { const st = getComputedStyle(e); cv.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; const t = e.textContent.trim(); const w = e.getBoundingClientRect().width; return { t, ok: w + 1 >= Math.min(cv.measureText(t).width, cv.measureText(t.slice(0, 3) + '…').width) }; });
    const q = document.querySelector('#hd .srch').getBoundingClientRect(), c = [...document.querySelector('#mainc').children].find((e) => e.offsetWidth && !e.hidden && getComputedStyle(e).display !== 'none');
    return { cards, pills, hs: document.documentElement.scrollWidth > innerWidth, srch: Math.round(q.left), col: c ? Math.round(c.getBoundingClientRect().left) : null };
  });
  const mobile = w < 700; // phone: one card per row, pills scroll sideways
  if (!mobile) r.cards.forEach((c, i) => c < 220 && fails.push(`${w} ${th}${fo ? ' focus' : ''}: Top card #${i + 1} is ${c}px`));
  r.pills.forEach((x) => !x.ok && fails.push(`${w} ${th}${fo ? ' focus' : ''}: pill ${x.t} shows < 3 characters`));
  if (r.hs) fails.push(`${w} ${th}${fo ? ' focus' : ''}: horizontal scroll`);
  if (w >= 1280 && Math.abs(r.srch - r.col) > 1) fails.push(`${w} ${th}${fo ? ' focus' : ''}: search starts at ${r.srch}px, content at ${r.col}px`);
  console.log(w, th, fo ? 'focus' : '', 'cards', r.cards.join(','), 'pills', r.pills.length);
  await p.close();
}
await b.close();
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('layout ok');
