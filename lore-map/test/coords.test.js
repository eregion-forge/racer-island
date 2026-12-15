import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pointerToTile, rectToWorld } from '../coords.js';

// Screen of 512x384 logical px, displayed at 2x and offset by (10, 20).
const bounds = { left: 10, top: 20, width: 1024, height: 768 };
const size = { width: 512, height: 384, tile: 16 };

test('pointerToTile maps the top-left pixel to tile 0,0', () => {
  assert.deepEqual(pointerToTile(10, 20, bounds, size), { x: 0, y: 0 });
});

test('pointerToTile accounts for display scale', () => {
  // logical (40, 70) -> tile (2, 4)
  assert.deepEqual(pointerToTile(10 + 80, 20 + 140, bounds, size), { x: 2, y: 4 });
});

test('pointerToTile returns null outside the screen', () => {
  assert.equal(pointerToTile(5, 30, bounds, size), null);
  assert.equal(pointerToTile(10 + 1024, 30, bounds, size), null);
});

test('rectToWorld gives center and size in world px, y up', () => {
  assert.deepEqual(rectToWorld({ x: 1, y: 2, w: 3, h: 1 }, 16), { cx: 40, cy: -40, w: 48, h: 16 });
});

import { markerAnchor } from '../coords.js';

test('markerAnchor defaults to the top-center of the rect, in tiles', () => {
  assert.deepEqual(markerAnchor({ rect: { x: 2, y: 3, w: 3, h: 2 } }), { x: 3.5, y: 3 });
});

test('markerAnchor honours an explicit marker', () => {
  assert.deepEqual(markerAnchor({ rect: { x: 2, y: 3, w: 3, h: 2 }, marker: { x: 1, y: 1 } }), { x: 1, y: 1 });
});
