import test from 'node:test';
import assert from 'node:assert';
import { addrKey, llama } from '../api/risk.js';

test('addrKey strips chain prefix and lowercases EVM addresses only', () => {
  assert.equal(addrKey('bsc:0xD82544BF0DFE8385EF8FA34D67E6E4940CC63E16'), '0xd82544bf0dfe8385ef8fa34d67e6e4940cc63e16');
  assert.equal(addrKey('0xd82544bf0dfe8385ef8fa34d67e6e4940cc63e16'), '0xd82544bf0dfe8385ef8fa34d67e6e4940cc63e16');
  assert.equal(addrKey('solana:So11AbC'), 'So11AbC');
});

test('llama matches by contract, never by symbol', async () => {
  const f = async (u) => ({ ok: true, json: async () => (u.includes('/protocols')
    ? [{ name: 'X', slug: 'x', symbol: 'AAA', address: 'bsc:0x' + 'a'.repeat(40), tvl: 5 }]
    : { total24h: 1, total30d: 30, totalAllTime: 99 }) });
  const r = await llama('0x' + 'A'.repeat(40), f);
  assert.equal(r.slug, 'x'); assert.equal(r.fees.d30, 30);
  assert.equal(await llama('0x' + 'b'.repeat(40), f), null);
});
