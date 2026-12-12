// Clicks every chart control on coin pages and checks the candles really change.
// Run: node tests/chart-buttons.e2e.cjs [baseUrl]   (default http://127.0.0.1:5178, api proxied to live)
const PW = process.env.PW || 'C:/Users/khanhuet/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright';
const { chromium, webkit, devices } = require(PW);
const BASE = process.argv[2] || 'http://127.0.0.1:5178', LIVE = 'https://alpha.zerobots.network';
const COINS = ['IDOL', 'STAR', '雪球'];
(async () => {
  let fails = 0;
  const runs = [['chromium-390', chromium, { viewport: { width: 390, height: 844 } }, { channel: 'msedge' }],
    ['chromium-1440', chromium, { viewport: { width: 1440, height: 900 } }, { channel: 'msedge' }],
    ['webkit-iphone', webkit, { ...devices['iPhone 13'] }, {}]];
  for (const [name, type, ctxo, lo] of runs.filter(r => !process.env.ONLY || r[0] === process.env.ONLY)) {
    const b = await type.launch(lo); const ctx = await b.newContext({ ...ctxo, serviceWorkers: 'block' });
    await ctx.addInitScript(() => localStorage.setItem('zb.a2', '1'));
    if (BASE !== LIVE) {
      await ctx.route(u => u.href.startsWith(BASE + '/api/'), async r => { try { r.fulfill({ response: await ctx.request.fetch(r.request().url().replace(BASE, LIVE), { timeout: 60000 }) }) } catch (e) { r.abort() } });
      await ctx.route(u => u.href.startsWith(BASE + '/t/'), r => r.fulfill({ path: 'index.html', contentType: 'text/html' }));
    }
    for (const sym of COINS) {
      const p = await ctx.newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
      await p.goto(BASE + '/t/' + encodeURIComponent(sym)); await p.waitForFunction(() => window.CH !== undefined && typeof CH !== 'undefined' && CH && CH.k && CH.k.length, null, { timeout: 60000 }).catch(() => {});
      const st = () => p.evaluate(() => ({ iv: CH && CH.iv, n: CH && CH.k ? CH.k.length : 0, t0: CH && CH.k && CH.k[1] ? CH.k[1][0] - CH.k[0][0] : 0, on: [...document.querySelectorAll('#dp .iv button.on')].map(b => b.dataset.iv).join() }));
      const bad = []; let prev = await st();
      if (!prev.n) bad.push('no candles at start');
      for (const iv of ['1h', '4h', '1w', 'all', '1d']) {
        const bt = p.locator(`#dp .iv button[data-iv="${iv}"]`);
        if (!(await bt.count())) { bad.push(iv + ' missing'); continue }
        const req = p.waitForRequest(r => r.url().includes('klines') && r.url().includes('interval=' + (iv === 'all' ? '1d' : iv)), { timeout: 15000 }).catch(() => null);
        await bt.tap ? await bt.click() : await bt.click();
        const r = await req; await p.waitForFunction(iv => CH && CH.iv === iv && (CH.k || CH.err), iv, { timeout: 20000 }).catch(() => {});
        const s = await st();
        if (s.iv !== iv || s.on !== iv) bad.push(`${iv}: state ${s.iv}/${s.on}`);
        if (!r && !s.n) bad.push(`${iv}: no klines request`); // a prefetched interval may come from the page cache
        if (!s.n) bad.push(`${iv}: no candles`);
        if (iv !== 'all' && prev.iv !== 'all' && s.t0 === prev.t0 && s.n === prev.n) bad.push(`${iv}: candles unchanged`);
        prev = s;
      }
      for (const [sel, key, get] of [['[data-ma]', 'MA', () => MAT], ['[data-bb]', 'BOLL', () => BBON], ['[data-log]', 'LOG', () => LOGON]]) {
        const bt = p.locator('#dp ' + sel); if (!(await bt.count())) { bad.push(key + ' missing'); continue }
        const a = await p.evaluate(get); await bt.click(); const c = await p.evaluate(get);
        if (a === c) bad.push(key + ' did not toggle'); await bt.click(); if (key === 'MA') await bt.click();
      }
      const fs = p.locator('#dp [data-fs]');
      if (await fs.count()) { await fs.click(); await p.waitForTimeout(500); const inFs = await p.evaluate(() => !!document.querySelector('body>#ccw'));
        if (!inFs) bad.push('fullscreen did not open');
        else { const b1 = p.locator('body>#ccw .iv button[data-iv="4h"]'); await b1.click(); await p.waitForFunction(() => CH.iv === '4h' && CH.k, null, { timeout: 20000 }).catch(() => bad.push('4h in fullscreen did not load')); await p.keyboard.press('Escape'); await p.waitForTimeout(400) } }
      const shot = p.locator('#dp [data-shot]');
      if (await shot.count()) { const dl = p.waitForEvent('download', { timeout: 8000 }).catch(() => null); await shot.click(); if (!(await dl)) bad.push('save image: no download') }
      if (er.length) bad.push('errors: ' + er.slice(0, 2).join(' | '));
      console.log(bad.length ? 'FAIL' : 'ok  ', name, sym, bad.join('; ')); fails += bad.length ? 1 : 0; await p.close();
    }
    await b.close();
  }
  process.exit(fails ? 1 : 0);
})();
