import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { matchCG, cgRows } from './cgmc.mjs';

const list = [
  { id: 'bitway', symbol: 'btw', name: 'Bitway', platforms: { 'binance-smart-chain': '0xABC' } },
  { id: 'other-btw', symbol: 'btw', name: 'Banana Tape Wall', platforms: { solana: 'Sol111' } },
  { id: 'eth-only', symbol: 'x', name: 'X', platforms: { ethereum: '0xdef' } },
  { id: 'byname', symbol: 'nm', name: 'Named', platforms: {} },
  { id: 'dup1', symbol: 'dd', name: 'Dup', platforms: {} }, { id: 'dup2', symbol: 'dd', name: 'Dup', platforms: {} },
];

test('matchCG: contract on the right chain first, then a unique symbol + name; otherwise no match', () => {
  const m = matchCG([
    { alphaId: 'A1', symbol: 'BTW', name: 'Bitway', chain: 'BSC', contract: '0xabc' },     // contract, case-insensitive
    { alphaId: 'A2', symbol: 'X', name: 'Something', chain: 'BSC', contract: '0xdef' },   // same address but on Ethereum only → no match
    { alphaId: 'A3', symbol: 'NM', name: 'named', chain: 'BSC', contract: '0x999' },      // symbol + name fallback
    { alphaId: 'A4', symbol: 'DD', name: 'Dup', chain: 'BSC', contract: null },           // two candidates → no match
  ], list);
  assert.deepEqual(m, { A1: 'bitway', A3: 'byname' });
});

test('cgRows: no market cap on CoinGecko = left out (the page hides it)', () => {
  const r = cgRows({ A1: 'bitway', A3: 'byname' }, [{ id: 'bitway', market_cap: 2.9e9, circulating_supply: 718e6 }, { id: 'byname', market_cap: 0 }]);
  assert.deepEqual(r, { A1: { id: 'bitway', mc: 2.9e9, circ: 718e6 } });
});

test('mcGap: warn above 2×, nothing when a value is missing', () => {
  const fx = {}; vm.runInNewContext(readFileSync(new URL('../fmt.js', import.meta.url), 'utf8') + ';this.mcGap=mcGap', fx);
  assert.ok(fx.mcGap(12.5e9, 2.9e9) > 2); assert.ok(fx.mcGap(1.46e9, 1.36e9) < 2); assert.equal(fx.mcGap(1e9, null), null); assert.equal(fx.mcGap(0, 5), null);
});
