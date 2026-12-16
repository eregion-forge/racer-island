import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, handsLabel, resultsText } from '../hud.js';
import { quietGame } from './helpers.js';

test('time reads as m:ss, rounded up', () => {
  assert.equal(formatTime(300), '5:00');
  assert.equal(formatTime(64.2), '1:05');
  assert.equal(formatTime(0), '0:00');
});

test('hands label names what the clerk pushes', () => {
  assert.equal(handsLabel(null), 'FREE');
  assert.equal(handsLabel('bucket'), 'BUCKET');
  assert.equal(handsLabel('cart'), 'CART');
});

test('results list every stat, the score and the grade', () => {
  const s = quietGame();
  s.score = 999;
  const text = resultsText(s);
  for (const word of ['SPILLS', 'CARTS', 'THIEVES', 'SLIPS', 'BLOCKED', 'ESCAPED', '999', 'GRADE A']) assert.match(text, new RegExp(word));
});
