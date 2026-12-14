// Layout regression check (Playwright): node scripts/layout-check.mjs [base-url]
// Fails if a Top card is narrower than 220px, an "Also watch" pill shows fewer than 3 ticker characters,
// the page scrolls sideways, or the search box does not start at the content's left edge (≥1280),
// at 1280/1440/1920/2560 and 390, light and dark, plus Focus mode at 1440 dark and 2560 light;
// also that the Filters modal and the Compare share popup show no scrollbars at 1440×900 and 2560×1440.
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
// sidebar presets and ?fut=1 keep the market section at the content-column width, with the market heading and the preset as a chip;
// Compare has its own heading. Checked at 1440 and 2560.
for (const [w, url, nav] of [1440, 2560].flatMap((w) => [[w, '/?fut=1', 'dist'], [w, '/', 'dist'], [w, '/', 'early'], [w, '/?fut=1', null]])) {
  const p = await b.newPage({ viewport: { width: w, height: 1100 } });
  await p.addInitScript(() => { localStorage.setItem('zb.a2', '1'); localStorage.setItem('zb.focus', 'false'); });
  await p.goto(base + url);
  await p.waitForSelector('#t5 > .t5', { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const r = await p.evaluate((nav) => {
    if (nav) navGo(nav);
    const ids = DATA.tokens.slice(0, 3).map((t) => t.alphaId); ids.forEach((id) => toggleCmp(id)); cmpShow(false);
    const vis = (e) => e && e.offsetParent !== null, box = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; };
    const sec = vis(document.querySelector('#rank')) ? document.querySelector('#rank') : document.querySelector('#mkt');
    const h = sec.querySelector('.sechd h2'), ch = document.querySelector('#cmps .sechd h2');
    return { sec: sec.id, w: box(sec), col: box(document.querySelector('#top5')), cmp: box(document.querySelector('#cmps')), head: h && vis(h) ? h.textContent.trim() : '', mkHead: document.querySelector('#mkH').textContent.trim(), chip: [...document.querySelectorAll('#rkPre [data-rkx]')].map((x) => x.dataset.rkx).join(','), cmpHead: ch && vis(ch) ? ch.textContent.trim() : '', hs: document.documentElement.scrollWidth > innerWidth };
  }, nav);
  const tag = `${w} ${url}${nav ? ' ' + nav : ''}`;
  if (r.w.join() !== r.col.join()) fails.push(`${tag}: market section ${r.w} vs content column ${r.col}`);
  if (r.cmp.join() !== r.col.join()) fails.push(`${tag}: Compare ${r.cmp} vs content column ${r.col}`);
  if (!r.head || r.head !== r.mkHead) fails.push(`${tag}: market heading "${r.head}"`);
  if (nav && !r.chip.includes('nav')) fails.push(`${tag}: no preset chip`);
  if (!r.cmpHead) fails.push(`${tag}: Compare has no heading`);
  if (r.hs) fails.push(`${tag}: horizontal scroll`);
  console.log(tag, r.sec, r.w.join('-'), r.chip, r.cmpHead);
  await p.close();
}
// Filters modal (market table) and the Compare share popup: no scrollbars inside them at 1440×900 and 2560×1440
for (const [w, h, fut] of [[1440, 900, 1], [1440, 900, 0], [2560, 1440, 1], [2560, 1440, 0]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.addInitScript(() => { localStorage.setItem('zb.a2', '1'); localStorage.setItem('zb.focus', 'false'); });
  await p.goto(base + (fut ? '/?fut=1' : '/'));
  await p.waitForFunction(() => typeof DATA !== 'undefined' && DATA && DATA.tokens.length && MK.length, null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(1000);
  const tag = `${w}x${h} ${fut ? 'futures' : 'all'}`;
  const m = await p.evaluate((fut) => {
    MKS.fut = !!fut; mkDraw(); document.querySelector(`#mkFgs [data-fg="${MKFX()}"]`).click();
    const e = document.querySelector('#mkP'), ok = !e.hidden && e.classList.contains('mkm');
    return { ok, vs: e.scrollHeight > e.clientHeight + 1, hs: e.scrollWidth > e.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth };
  }, fut);
  if (!m.ok) fails.push(`${tag}: Filters did not open as a modal`);
  if (m.vs || m.hs) fails.push(`${tag}: Filters modal has a scrollbar (v ${m.vs}, h ${m.hs})`);
  if (m.page) fails.push(`${tag}: horizontal scroll with Filters open`);
  await p.keyboard.press('Escape');
  if (fut) {
    await p.evaluate(() => { DATA.tokens.slice(0, 4).forEach((t) => toggleCmp(t.alphaId)); cmpShow(false); });
    await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelector('#cx').click());
    await p.waitForTimeout(2500);
    const s = await p.evaluate(() => { const d = document.querySelector('#shp'), db = d.querySelector('.db'); return { open: d.open, vs: db.scrollHeight > db.clientHeight + 1, hs: db.scrollWidth > db.clientWidth + 1, rows: new Set([...d.querySelectorAll('.shpk .btn')].map((x) => x.offsetTop)).size, brush: !document.querySelector('#shpBrW').hidden }; });
    if (!s.open) fails.push(`${tag}: share popup did not open`);
    if (s.vs || s.hs) fails.push(`${tag}: share popup has a scrollbar (v ${s.vs}, h ${s.hs})`);
    if (s.rows !== 1) fails.push(`${tag}: share popup buttons on ${s.rows} rows`);
    if (!s.brush) fails.push(`${tag}: share popup has no range brush`);
    console.log(tag, 'filters', JSON.stringify(m), 'share', JSON.stringify(s));
  } else console.log(tag, 'filters', JSON.stringify(m));
  await p.close();
}
await b.close();
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('layout ok');
