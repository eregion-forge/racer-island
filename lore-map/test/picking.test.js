import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poiAt } from '../picking.js';

const big = { id: 'park', rect: { x: 0, y: 0, w: 5, h: 5 } };
const small = { id: 'overlook', rect: { x: 2, y: 2, w: 1, h: 1 } };
const pois = [big, small];

test('returns the POI containing the tile', () => {
  assert.equal(poiAt(pois, { x: 0, y: 0 }), big);
});

test('returns null when no POI contains the tile', () => {
  assert.equal(poiAt(pois, { x: 9, y: 9 }), null);
  assert.equal(poiAt(pois, { x: 5, y: 0 }), null); // right edge is exclusive
});

test('returns null for a null tile', () => {
  assert.equal(poiAt(pois, null), null);
});

test('the smallest POI wins when they overlap', () => {
  assert.equal(poiAt(pois, { x: 2, y: 2 }), small);
});
