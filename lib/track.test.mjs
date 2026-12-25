import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {}; vm.runInNewContext(readFileSync(new URL('../track.js', import.meta.url), 'utf8') + ';this.trackRecord=trackRecord', ctx);

test('trackRecord: 7-day results, hit rate, pending entries', () => {
  const t = ctx.trackRecord({ A: [['2026-01-01', 1, 1, 1], ['2026-01-08', 1, 2, 0]], B: [['2026-01-01', 1, 4, 1], ['2026-01-08', 1, 3, 0]], C: [['2026-01-05', 1, 1, 1]] });
  assert.equal(t.r7.n, 2); assert.equal(t.r7.hit, 1); assert.equal(t.r7.rate, 50); assert.equal(t.r7.pend, 1);
  assert.equal(t.r7.due, '2026-01-12'); assert.equal(Math.round(t.r7.avg), 38); assert.equal(t.r30.n, 0); assert.equal(t.first, '2026-01-01');
});

const fx = {}; vm.runInNewContext(readFileSync(new URL('../fmt.js', import.meta.url), 'utf8') + ';this.sig2=sig2;this.xLen=xLen;this.xFit=xFit;this.ctag=ctag', fx);
test('sig2: ratios as percent keep 2 significant digits (Vol / MC was 0% for big coins)', () => {
  assert.equal(fx.sig2(0.0254), '0.025'); assert.equal(fx.sig2(0.312), '0.31'); assert.equal(fx.sig2(12.4), '12'); assert.equal(fx.sig2(138), '140');
  assert.equal(fx.sig2(9.96), '10'); assert.equal(fx.sig2(0), '0'); assert.equal(fx.sig2(null), null); assert.equal(fx.sig2(-0.0471), '-0.047');
  assert.equal(fx.sig2(0.00012767328609861897 * 100), '0.013'); // BTW live: $1.6M Alpha volume / $12.5B MC
});

test('xLen counts like X: link 23, emoji and Vietnamese marks 2', () => {
  assert.equal(fx.xLen('abc'), 3);
  assert.equal(fx.xLen('alpharadar.org/compare?c=A,B&p=30d'), 23);
  assert.equal(fx.xLen('see https://x.com/a/b?c=1'), 4 + 23);
  assert.equal(fx.xLen('👇'), 2);
  assert.equal(fx.xLen('ế'), 2);
});
test('xFit drops cashtags from the end and says how many more', () => {
  const syms = Array.from({ length: 40 }, (_, i) => 'COIN' + String(i).padStart(2, '0'));
  const link = 'alpharadar.org/compare?c=' + syms.join(',');
  const s = fx.xFit(k => `Comparing ${syms.slice(0, k).map(fx.ctag).join(' ')}${k < syms.length ? ` +${syms.length - k} more` : ''} on Alpha Radar 👇\n${link}`, syms.length);
  assert.ok(fx.xLen(s) <= 280, String(fx.xLen(s)));
  assert.match(s, /\+\d+ more/);
  assert.ok(s.endsWith(link));
  const short = fx.xFit(k => `Comparing ${['A', 'B'].slice(0, k).map(fx.ctag).join(' ')} 👇`, 2);
  assert.equal(short, 'Comparing $A $B 👇');
  assert.equal(fx.ctag('老子'), '老子'); assert.equal(fx.ctag('1INCH'), '1INCH');
});
test('/compare deep link is served by the app (Vercel rewrite)', () => {
  const j = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.ok(j.rewrites.some(r => r.source === '/compare' && r.destination === '/'));
  assert.ok(j.rewrites.some(r => r.source === '/tge' && r.destination === '/'));
});
