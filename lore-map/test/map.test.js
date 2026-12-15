import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAP, COLS, ROWS, TILE, WIDTH, HEIGHT, LEGEND, charAt, isLand } from '../map.js';

test('grid is rectangular', () => {
  assert.equal(MAP.length, ROWS);
  MAP.forEach((row, y) => assert.equal(row.length, COLS, `row ${y} has ${row.length} cols`));
});

test('pixel size matches tile grid', () => {
  assert.equal(WIDTH, COLS * TILE);
  assert.equal(HEIGHT, ROWS * TILE);
});

test('every character is in the legend', () => {
  MAP.forEach((row, y) => [...row].forEach((ch, x) =>
    assert.ok(ch in LEGEND, `unknown tile '${ch}' at ${x},${y}`)));
});

test('the world is an island: the border is all water', () => {
  for (let x = 0; x < COLS; x++) {
    assert.equal(charAt(x, 0), '~');
    assert.equal(charAt(x, ROWS - 1), '~');
  }
  for (let y = 0; y < ROWS; y++) {
    assert.equal(charAt(0, y), '~');
    assert.equal(charAt(COLS - 1, y), '~');
  }
});

test('charAt treats out-of-bounds as water', () => {
  assert.equal(charAt(-1, 0), '~');
  assert.equal(charAt(0, ROWS), '~');
});

test('isLand distinguishes water (sea and lake) from land, bridges count as land', () => {
  assert.equal(isLand('~'), false);
  assert.equal(isLand('w'), false);
  assert.equal(isLand('.'), true);
  assert.equal(isLand('H'), true);
});
