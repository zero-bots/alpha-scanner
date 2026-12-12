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

test('sniff recognises images and rejects html', () => {
  assert.equal(sniff(Buffer.from('89504e470d0a1a0a0000000d', 'hex')), 'image/png');
  assert.equal(sniff(Buffer.from('RIFF0000WEBPVP8 ')), 'image/webp');
  assert.equal(sniff(Buffer.from('<!doctype html><svg>')), null);
});

test('sniff accepts plain svg, rejects scripted svg and html', () => {
  const s = (x) => sniff(Buffer.from(x));
  assert.equal(s('<svg width="32" height="32"><circle r="4"/></svg>'), 'image/svg+xml');
  assert.equal(s('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'image/svg+xml');
  assert.equal(s('<svg><script>alert(1)</script></svg>'), null);
  assert.equal(s('<svg onload="x()"></svg>'), null);
  assert.equal(s('<svg><image href="https://evil/x.png"/></svg>'), null);
  assert.equal(s('<html><body>hi</body></html>'), null);
});
