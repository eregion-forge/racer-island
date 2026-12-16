import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP, LEGEND, COLS, ROWS, TILE, WIDTH, HEIGHT, charAt, isCustomerFloor, isPlayerFloor,
  zoneAt, SHOP_SPOTS, CHECKOUT_SPOTS, DOORS, isCorral, BUCKET_HOME, PLAYER_START, AISLE_COUNT,
} from '../store.js';
import { findPath } from '../path.js';

const tilesOf = (ch) => MAP.flatMap((row, y) => [...row].flatMap((c, x) => (c === ch ? [[x, y]] : [])));

test('map is a rectangle of legend characters', () => {
  assert.equal(ROWS, MAP.length);
  for (const row of MAP) {
    assert.equal(row.length, COLS);
    for (const ch of row) assert.ok(ch in LEGEND, `unknown tile ${ch}`);
  }
  assert.equal(WIDTH, COLS * TILE);
  assert.equal(HEIGHT, ROWS * TILE);
});

test('outside the map is wall', () => {
  assert.equal(charAt(-1, 0), '#');
  assert.equal(charAt(0, ROWS), '#');
});

test('the store is one room enclosed by walls, doors and cameras', () => {
  for (let x = 0; x < COLS; x++) {
    assert.ok('#c'.includes(charAt(x, 0)));
    assert.ok('#cE'.includes(charAt(x, ROWS - 1)));
  }
  for (let y = 0; y < ROWS; y++) {
    assert.ok('#c'.includes(charAt(0, y)) && '#c'.includes(charAt(COLS - 1, y)));
  }
  assert.ok(tilesOf('c').length >= 2, 'security cameras');
});

test('departments: deli north, produce west, bakery east, checkout and entrance south', () => {
  const mid = (cells, i) => cells.reduce((s, c) => s + c[i], 0) / cells.length;
  const deli = tilesOf('D');
  const produce = [...tilesOf('p'), ...tilesOf('q')];
  const bakery = [...tilesOf('B'), ...tilesOf('b')];
  const checkout = tilesOf('$');
  assert.ok(mid(deli, 1) < ROWS * 0.2);
  assert.ok(mid(produce, 0) < COLS * 0.2);
  assert.ok(mid(bakery, 0) > COLS * 0.8);
  assert.ok(mid(checkout, 1) > ROWS * 0.7);
  for (const [, y] of DOORS) assert.equal(y, ROWS - 1);
  for (const cell of deli) assert.equal(zoneAt(cell[0], cell[1] + 1), 'DELI');
});

test('there are aisles between shelves, each exactly two tiles wide', () => {
  assert.equal(AISLE_COUNT, 6);
  const shelfRow = MAP[10];
  const aisles = shelfRow.slice(shelfRow.indexOf('S'), shelfRow.lastIndexOf('S') + 1).split('S').slice(1, -1);
  assert.equal(aisles.length, AISLE_COUNT);
  for (const gap of aisles) assert.equal(gap, '..');
  assert.equal(zoneAt(9, 10), 'AISLE 1');
  assert.equal(zoneAt(25, 10), 'AISLE 6');
  assert.equal(zoneAt(2, 10), 'PRODUCE');
  assert.equal(zoneAt(32, 10), 'BAKERY');
  assert.equal(zoneAt(17, 23), 'FRONT');
});

test('who may walk where', () => {
  assert.ok(isCustomerFloor(17, 26), 'customers use the doors');
  assert.ok(!isPlayerFloor(17, 26), 'the clerk stays inside');
  assert.ok(isPlayerFloor(...BUCKET_HOME), 'the bucket lives in the closet');
  assert.ok(!isCustomerFloor(...BUCKET_HOME), 'customers stay out of the closet');
  assert.ok(!isCustomerFloor(8, 10) && !isPlayerFloor(8, 10), 'shelves block');
  assert.ok(isCorral(27, 24) && !isCorral(17, 24));
  assert.ok(isPlayerFloor(Math.floor(PLAYER_START.x / TILE), Math.floor(PLAYER_START.y / TILE)));
});

test('every shop spot and checkout is next to its fixture and reachable from the doors', () => {
  assert.ok(SHOP_SPOTS.length > 50);
  assert.equal(CHECKOUT_SPOTS.length, tilesOf('$').length);
  for (const [x, y] of [...SHOP_SPOTS, ...CHECKOUT_SPOTS]) {
    assert.ok(isCustomerFloor(x, y));
    assert.notEqual(findPath(DOORS[0], [x, y], isCustomerFloor), null, `${x},${y}`);
  }
  for (const [x, y] of CHECKOUT_SPOTS) assert.equal(charAt(x - 1, y), '$');
});
