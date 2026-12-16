import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hash, tilePainter, spans, speckle } from '../pixel-art.js';
import { fakeContext } from './fake-context.js';

test('hash is deterministic and in [0, 1)', () => {
  for (let i = 0; i < 50; i++) {
    const v = hash(i, i * 3, i % 7);
    assert.equal(v, hash(i, i * 3, i % 7));
    assert.ok(v >= 0 && v < 1);
  }
  assert.notEqual(hash(1, 2, 3), hash(2, 1, 3));
});

test('tilePainter offsets drawing to its tile', () => {
  const ctx = fakeContext();
  const g = tilePainter(ctx, 2, 3, { tile: 16, frame: 5 });
  g.px(1, 2, 3, 4, '#fff');
  assert.deepEqual(ctx.rects, [{ x: 33, y: 50, w: 3, h: 4, color: '#fff' }]);
  assert.equal(g.frame, 5);
});

test('tilePainter rnd is stable per tile and near asks the given lookup', () => {
  const ctx = fakeContext();
  const near = (x, y) => `${x},${y}`;
  const a = tilePainter(ctx, 4, 5, { tile: 16, near });
  const b = tilePainter(ctx, 4, 5, { tile: 16, near });
  assert.equal(a.rnd(9), b.rnd(9));
  assert.equal(a.near(1, -1), '5,4');
});

test('spans fills one row per entry', () => {
  const ctx = fakeContext();
  spans(tilePainter(ctx, 0, 0, { tile: 16 }), 2, [[1, 3], [0, 4]], 'red');
  assert.deepEqual(ctx.rects, [
    { x: 1, y: 2, w: 3, h: 1, color: 'red' },
    { x: 0, y: 3, w: 5, h: 1, color: 'red' },
  ]);
});

test('speckle stays inside the tile', () => {
  const ctx = fakeContext();
  speckle(tilePainter(ctx, 0, 0, { tile: 16 }), 'x', 40, 0, 2, 3);
  assert.equal(ctx.rects.length, 40);
  for (const r of ctx.rects) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 16 && r.y + r.h <= 16);
});
