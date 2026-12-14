// Compare share links: short ?c= by default, full view only when asked, and never an HTML-escaped ampersand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('const cmpC='), html.indexOf('// address bar = ?c= only'));
const mk = (st) => new Function('CMP', 'byId', 'cmpMode', 'cmpWQ', 'S', `let {CPER,CSCL,CEXP,CINC}=S;${src};return cmpLink`)(
  ['a', 'b'], (id) => ({ a: { symbol: 'COAI' }, b: { symbol: 'RAVE' } })[id], () => 'cd', () => '&w=COAI:20251001-20251101', st);

test('default link is only ?c=', () => {
  assert.equal(mk({ CPER: 'all', CSCL: 'lin', CEXP: 'all', CINC: false })(), 'alpha.zerobots.network/compare?c=COAI,RAVE');
});

test('"Include current view" adds the view with plain ampersands', () => {
  const l = mk({ CPER: '1y', CSCL: 'log', CEXP: 'chart', CINC: true })();
  assert.equal(l, 'alpha.zerobots.network/compare?c=COAI,RAVE&p=1y&m=candles&s=log&v=chart&w=COAI:20251001-20251101');
  assert.ok(!l.includes('&amp;'));
});

test('no HTML-escaped ampersand anywhere outside the esc() helper', () => {
  const hits = html.split('\n').filter((l) => l.includes('&amp;') && !l.startsWith('const esc='));
  assert.deepEqual(hits, []);
});

test('old long links are still read (p, m, s, v, w)', () => {
  for (const k of ["q.get('p')", "q.get('m')", "q.get('s')", "q.get('v')", "q.get('w')"]) assert.ok(html.includes(k), k);
});
