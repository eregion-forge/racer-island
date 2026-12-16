import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, pick, between } from '../rng.js';

test('seeded generator is repeatable and in [0, 1)', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test('pick and between stay in range', () => {
  const rng = mulberry32(1);
  for (let i = 0; i < 100; i++) {
    assert.ok(['a', 'b'].includes(pick(rng, ['a', 'b'])));
    const v = between(rng, [2, 5]);
    assert.ok(v >= 2 && v < 5);
  }
});
