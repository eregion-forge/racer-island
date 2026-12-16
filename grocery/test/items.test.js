import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemAt, placeItem, removeItem, customerCanEnter } from '../items.js';
import { BUCKET_HOME } from '../store.js';
import { quietGame } from './helpers.js';

test('the shift starts with the bucket parked in the closet', () => {
  const s = quietGame();
  assert.equal(itemAt(s, ...BUCKET_HOME).kind, 'bucket');
});

test('parked items block customers and bump the obstacle version', () => {
  const s = quietGame();
  const enter = customerCanEnter(s);
  assert.ok(enter(9, 10));
  const v = s.obstacleVersion;
  const cart = placeItem(s, 'cart', 9, 10);
  assert.equal(itemAt(s, 9, 10), cart);
  assert.ok(!enter(9, 10));
  assert.ok(s.obstacleVersion > v);
  removeItem(s, cart);
  assert.equal(itemAt(s, 9, 10), undefined);
  assert.ok(enter(9, 10));
});
