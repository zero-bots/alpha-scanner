import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDrop, xNew, xClaim, tgNew, tgClaim, xLen, claimDue } from './drop.mjs';

test('parses /drop and builds the approved captions', () => {
  const { d } = parseDrop(['STRN', '230', '1500', 'fcfs', '2026-12-13', '12:00', '5000']);
  assert.equal(d.t, Date.UTC(2026, 11, 13, 12));
  Object.assign(d, { name: 'Saturn', price: 0.1 });
  assert.match(xNew(d), /📅 Dec 13 · 12:00 UTC\n🎯 Points: 230\n🎁 Amount: 1,500 STRN\n💰[^\n]*\n👥 Slots: 5,000 · FCFS/);
  assert.match(xClaim(d), /🎁 1,500 STRN ≈ \$150 \(ref\)\n💲 DEX price: \$0.1/);
  assert.match(tgNew(d), /📅 13\/12 · 19:00 \(giờ VN\)/);
  assert.match(tgClaim(d), /≈ <b>\$150<\/b> \(tham khảo\)/);
  assert.ok(xLen(xNew(d)) <= 280 && xLen(xClaim(d)) <= 280);
});
test('estimated value: real price with source and time, owner price marked, no price = not listed', () => {
  const { d } = parseDrop(['STRN', '230', '1500', 'fcfs', '2026-12-13', '12:00']);
  Object.assign(d, { name: 'Saturn Network Long Name', price: 0.0042, priceSrc: 'alpha', priceAt: Date.UTC(2026, 11, 13, 0, 50) });
  assert.match(xNew(d), /💰 ≈ \$6.30 est. \(Alpha price \$0.0042, 00:50 UTC\)/);
  assert.match(tgNew(d), /💰 ≈ \$6.30 ước tính \(giá Alpha \$0.0042, 07:50 giờ VN\)/);
  assert.ok(xLen(xNew({ ...d, slots: 123456 })) <= 280);
  const o = parseDrop(['STRN', '230', '1500', 'fcfs', '2026-12-13', '12:00', 'price=0.004']).d;
  assert.match(xNew(o), /≈ \$6.00 est. \(owner est. \$0.004\)/);
  assert.match(xNew({ ...o, price: null }), /Price: not listed yet/);
  assert.equal(parseDrop(['STRN', '1', '2', 'fcfs', '2026-12-13', '12:00', 'price=abc']).error, 'number');
});
test('VN time, missing values and bad input', () => {
  const { d } = parseDrop(['$ABC', '-', '-', 'fixed', '2026-12-13', '19:00', 'VN']);
  assert.equal(d.t, Date.UTC(2026, 11, 13, 12));
  assert.doesNotMatch(xNew(d), /Points|Amount/);
  assert.match(xNew(d), /👥 Fixed/);
  assert.equal(parseDrop(['X', '1', '2', 'lottery', '2026-12-13', '12:00']).error, 'type');
  assert.equal(parseDrop(['X']).error, 'format');
});
test('reminder fires once in the 25-minute window', () => {
  const d = { status: 'posted', t: 1e9 };
  assert.equal(claimDue(d, 1e9 - 26 * 6e4), false);
  assert.equal(claimDue(d, 1e9 - 20 * 6e4), true);
  assert.equal(claimDue({ ...d, claimAt: 1 }, 1e9 - 20 * 6e4), false);
});

import { estLine } from './dropcard.mjs';
test('card value line: amount × price, VI number format, owner mark, hidden without price', () => {
  assert.equal(estLine({ amt: 1500, price: 0.09, lang: 'en' }), '≈ $135 est. (1,500 × $0.09)');
  assert.equal(estLine({ amt: 1500, price: 0.09, lang: 'vi' }), '≈ $135 ước tính (1.500 × $0,09)');
  assert.equal(estLine({ amt: 1500, price: 0.09, lang: 'en', priceSrc: 'owner' }), '≈ $135 owner est. (1,500 × $0.09)');
  assert.equal(estLine({ amt: 1500, price: null, lang: 'en' }), null);
});
