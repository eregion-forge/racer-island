import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DRAWERS, drawStore } from '../tiles.js';
import { LEGEND, WIDTH, HEIGHT } from '../store.js';
import { fakeContext } from '../../common/test/fake-context.js';

test('every legend character has a drawer', () => {
  for (const ch of Object.keys(LEGEND)) assert.equal(typeof DRAWERS[ch], 'function', ch);
});

test('drawStore paints only inside the store, the same way every time', () => {
  const a = fakeContext();
  const b = fakeContext();
  drawStore(a);
  drawStore(b);
  assert.ok(a.rects.length > 1000);
  for (const r of a.rects) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= WIDTH && r.y + r.h <= HEIGHT, JSON.stringify(r));
  assert.deepEqual(a.rects, b.rects);
});
