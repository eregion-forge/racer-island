import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POIS } from '../pois.js';
import { COLS, ROWS, charAt } from '../map.js';

const cells = ({ x, y, w, h }) => {
  const out = [];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push([i, j]);
  return out;
};

test('ids are unique', () => {
  const ids = POIS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every POI has a name and a string lore field', () => {
  for (const p of POIS) {
    assert.ok(p.name, `${p.id} has no name`);
    assert.equal(typeof p.lore, 'string');
  }
});

test('every POI rect is inside the map and clear of the sea', () => {
  for (const p of POIS) {
    const { x, y, w, h } = p.rect;
    assert.ok(x >= 0 && y >= 0 && x + w <= COLS && y + h <= ROWS, `${p.id} out of bounds`);
    for (const [i, j] of cells(p.rect)) assert.notEqual(charAt(i, j), '~', `${p.id} has sea at ${i},${j}`);
  }
});

test('each shop sits on its building tile', () => {
  const expected = { grocery: 'G', garage: 'R', bank: 'B', 'ice-cream': 'I', observatory: 'O' };
  for (const [id, ch] of Object.entries(expected)) {
    const p = POIS.find((q) => q.id === id);
    assert.equal(charAt(p.rect.x, p.rect.y), ch, id);
  }
});

import { markerAnchor } from '../coords.js';

test('no two markers share a spot', () => {
  const spots = POIS.map((p) => JSON.stringify(markerAnchor(p)));
  assert.equal(new Set(spots).size, spots.length);
});

test('every POI links to a page in its own sketch directory, ../<id>/', () => {
  for (const p of POIS) assert.equal(p.visit, `../${p.id}/`, p.id);
});
