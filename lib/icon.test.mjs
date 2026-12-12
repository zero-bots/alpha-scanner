import test from 'node:test';
import assert from 'node:assert/strict';
import { iconSrc, sniff } from './icon.mjs';

test('iconSrc only allows https Binance logo host', () => {
  assert.ok(iconSrc('https://bin.bnbstatic.com/images/a.png'));
  assert.equal(iconSrc('http://bin.bnbstatic.com/a.png'), null);
  assert.equal(iconSrc('https://evil.com/a.png'), null);
  assert.equal(iconSrc('https://bin.bnbstatic.com.evil.com/a.png'), null);
  assert.equal(iconSrc('nonsense'), null);
});

test('sniff recognises images and rejects svg/html', () => {
  assert.equal(sniff(Buffer.from('89504e470d0a1a0a0000000d', 'hex')), 'image/png');
  assert.equal(sniff(Buffer.from('RIFF0000WEBPVP8 ')), 'image/webp');
  assert.equal(sniff(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')), null);
});
