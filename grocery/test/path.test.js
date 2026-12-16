import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPath } from '../path.js';

const grid = (rows) => (x, y) => rows[y]?.[x] === '.';

test('finds a shortest 4-connected path, excluding the start', () => {
  const open = grid(['...', '.#.', '...']);
  const path = findPath([0, 0], [2, 2], open);
  assert.equal(path.length, 4);
  assert.deepEqual(path.at(-1), [2, 2]);
  for (const [x, y] of path) assert.ok(open(x, y));
});

test('start equal to goal gives an empty path', () => {
  assert.deepEqual(findPath([1, 1], [1, 1], () => true), []);
});

test('unreachable goal gives null', () => {
  assert.equal(findPath([0, 0], [2, 0], grid(['.#.'])), null);
});

test('the start tile need not be passable', () => {
  assert.deepEqual(findPath([0, 0], [1, 0], grid(['#.'])), [[1, 0]]);
});
