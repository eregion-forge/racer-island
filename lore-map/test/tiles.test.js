import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DRAWERS, drawMap, drawAnimatedTiles } from '../tiles.js';
import { LEGEND, TILE, WIDTH, HEIGHT } from '../map.js';

/** A stand-in 2D context that records fillRect calls. */
function fakeContext() {
  const rects = [];
  return { rects, fillStyle: '', fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }); } };
}

test('every legend character has a drawer', () => {
  for (const ch of Object.keys(LEGEND)) assert.equal(typeof DRAWERS[ch], 'function', ch);
});

test('drawMap paints only inside the map, one tile at a time', () => {
  const ctx = fakeContext();
  drawMap(ctx);
  assert.ok(ctx.rects.length > 0);
  for (const r of ctx.rects) {
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= WIDTH && r.y + r.h <= HEIGHT, JSON.stringify(r));
    // A rect must not cross a tile boundary.
    assert.equal(Math.floor(r.x / TILE), Math.floor((r.x + r.w - 1) / TILE), JSON.stringify(r));
    assert.equal(Math.floor(r.y / TILE), Math.floor((r.y + r.h - 1) / TILE), JSON.stringify(r));
  }
});

test('drawing is deterministic for a given frame', () => {
  const a = fakeContext(); drawMap(a, 3);
  const b = fakeContext(); drawMap(b, 3);
  assert.deepEqual(a.rects, b.rects);
});

test('animation frames differ, and only redraw a subset of tiles', () => {
  const f0 = fakeContext(); drawAnimatedTiles(f0, 0);
  const f1 = fakeContext(); drawAnimatedTiles(f1, 1);
  const full = fakeContext(); drawMap(full, 0);
  assert.notDeepEqual(f0.rects, f1.rects);
  assert.ok(f0.rects.length < full.rects.length);
});
