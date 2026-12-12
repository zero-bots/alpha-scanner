import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, symbols } from '../api/news.js';

test('announcement titles are classified and symbols extracted', () => {
  assert.equal(classify('Introducing Avantis (AVNT) on Binance HODLer Airdrops!'), 'hodler');
  assert.equal(classify('Binance Futures Will Launch USDⓈ-Margined MYXUSDT Perpetual Contract'), 'futures');
  assert.equal(classify('Binance Will List Monad (MON) with Seed Tag Applied'), 'spot');
  assert.equal(classify('Binance Exchange Adds New bStocks Trading Pairs on Binance Spot/Convert'), null);
  assert.deepEqual(symbols('Binance Futures Will Launch 1000PEPEUSDT and COAIUSDT Perpetual Contracts'), ['PEPE', 'COAI']);
  assert.deepEqual(symbols('Binance Will List Monad (MON)'), ['MON']);
});
