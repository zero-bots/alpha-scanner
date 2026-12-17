import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLog, sumFlows, shares, spans, run, wallets, makeRpc, TRANSFER } from './cexflow.mjs';

const pad = (a) => '0x' + a.slice(2).padStart(64, '0');
const hex = (n) => '0x' + BigInt(n).toString(16).padStart(64, '0');
const TK = '0x00000000000000000000000000000000000000aa', CEX = '0x1111111111111111111111111111111111111111', CEX2 = '0x2222222222222222222222222222222222222222', USER = '0x3333333333333333333333333333333333333333';
const W = new Map([[CEX, 'Binance'], [CEX2, 'OKX']]);
const log = (from, to, v, token = TK) => ({ address: token.toUpperCase().replace('0X', '0x'), topics: [TRANSFER, pad(from), pad(to)], data: hex(v) });

test('parseLog reads ERC-20 transfers and skips other logs', () => {
  assert.deepEqual(parseLog(log(USER, CEX, 5)), { token: TK, from: USER, to: CEX, value: 5n });
  assert.equal(parseLog({ address: TK, topics: [TRANSFER, pad(USER), pad(CEX), hex(1)], data: '0x' }), null); // ERC-721
  assert.equal(parseLog({ address: TK, topics: ['0xdead', pad(USER), pad(CEX)], data: hex(1) }), null);
});

test('sumFlows counts deposits into exchange wallets, not moves between exchanges', () => {
  const f = sumFlows([log(USER, CEX, 100), log(USER, CEX2, 50), log(CEX, CEX2, 999), log(USER, USER, 7), log(USER, CEX, 1)], W);
  assert.deepEqual(f, { [TK]: { n: 3, ex: { Binance: '101', OKX: '50' } } });
});

test('shares: percent of total supply summed over buckets', () => {
  const b = [{ flows: { [TK]: { n: 1, ex: { Binance: '1000' } } } }, { flows: { [TK]: { n: 2, ex: { Binance: '500', OKX: '500' } } } }];
  const s = shares(b, { [TK]: '100000' }, { [TK]: { symbol: 'AAA' } });
  assert.deepEqual(s[TK], { sym: 'AAA', pct: 2, n: 3, ex: { Binance: 1.5, OKX: 0.5 } });
  assert.deepEqual(shares(b, {}), {}); // no supply → no number
});

test('spans never exceed the RPC block range', () => {
  assert.deepEqual(spans(1, 20000, 8000), [[1, 8000], [8001, 16000], [16001, 20000]]);
});

test('wallet list: every exchange has addresses and a source note', () => {
  const m = wallets();
  assert.ok(m.size > 100);
  for (const a of m.keys()) assert.match(a, /^0x[0-9a-f]{40}$/);
  assert.ok(new Set(m.values()).has('Binance'));
});

test('run: reads only new blocks after the last bucket and drops buckets older than 24 h', async () => {
  const calls = [];
  const rpc = async (m, p) => {
    calls.push(m);
    if (m === 'eth_blockNumber') return '0x' + (20000).toString(16);
    if (m === 'eth_getLogs') return [log(USER, CEX, 10)];
    if (m === 'eth_call') return hex(1000);
    throw new Error(m);
  };
  const now = 1_000_000, prev = { buckets: [{ b0: 1, b1: 10000, t1: now - 3600, flows: {} }, { b0: 0, b1: 0, t1: now - 90000, flows: {} }] };
  const r = await run({ prev, tokens: [{ chainId: 56, contract: TK, symbol: 'AAA' }, { chainId: 1, contract: TK }], rpc, W, now });
  assert.equal(r.buckets.length, 2); // old one dropped, one new bucket for blocks 10001-20000
  assert.equal(r.buckets[1].b0, 10001);
  assert.equal(calls.filter((m) => m === 'eth_getLogs').length, 2); // 2 spans × 1 address group
  assert.equal(r.tokens[TK].pct, 2); // 2 logs × 10 of 1000
  assert.equal(r.scanned, 1);
});

test('run: a block span that every RPC node has pruned is skipped, the run still finishes', async () => {
  const rpc = async (m) => {
    if (m === 'eth_blockNumber') return '0x' + (20000).toString(16);
    if (m === 'eth_getLogs') throw new Error('pruned history unavailable');
    if (m === 'eth_call') return hex(1000);
    throw new Error(m);
  };
  const now = 1_000_000, prev = { buckets: [{ b0: 1, b1: 10000, t1: now - 3600, flows: {} }] };
  const r = await run({ prev, tokens: [{ chainId: 56, contract: TK, symbol: 'AAA' }], rpc, W, now });
  assert.equal(r.skipped, 2);
  assert.equal(r.toBlock, 20000);
});

test('makeRpc retries "pruned history" past the usual 4 tries', async () => {
  let n = 0;
  const f = async () => ({ json: async () => (++n < 6 ? { error: { message: 'pruned history unavailable' } } : { result: '0x1' }) });
  const orig = globalThis.setTimeout; globalThis.setTimeout = (fn) => orig(fn, 0);
  try { assert.equal(await makeRpc(f, ['a', 'b'])('eth_getLogs', []), '0x1'); } finally { globalThis.setTimeout = orig; }
  assert.equal(n, 6);
});
