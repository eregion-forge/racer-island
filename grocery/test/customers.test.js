import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnCustomer, createCustomer, updateCustomer, makeThief, tileOf } from '../customers.js';
import { placeItem } from '../items.js';
import { DOORS } from '../store.js';
import { CONFIG } from '../config.js';
import { quietGame, run } from './helpers.js';

const key = ([x, y]) => `${x},${y}`;

/** Update c until it reaches its first goal (or time runs out). */
function untilArrived(s, c, seconds, each = () => {}) {
  for (let t = 0; t < seconds && c.phase !== 'browsing'; t += 1 / 60) {
    updateCustomer(s, c, 1 / 60);
    each();
  }
}

test('a customer spawns at a door with a cart and a shopping list', () => {
  const s = quietGame();
  const c = spawnCustomer(s);
  assert.ok(DOORS.map(key).includes(key(tileOf(c))));
  assert.ok(c.hasCart);
  assert.ok(c.goals.length + 1 >= 2 && c.goals.length + 1 <= 4);
  assert.equal(s.customers.length, 1);
});

test('a customer shops, pays and leaves without costing points', () => {
  const s = quietGame();
  const c = spawnCustomer(s);
  const phases = new Set();
  run(400, (dt) => { updateCustomer(s, c, dt); phases.add(c.phase); });
  assert.equal(c.phase, 'gone');
  for (const p of ['shopping', 'browsing', 'checkout', 'paying', 'leaving']) assert.ok(phases.has(p), p);
  assert.equal(s.score, 0);
});

test('a customer slips once on a spill in their path', () => {
  const s = quietGame();
  const c = createCustomer(s, [9, 16], [[9, 8]]);
  s.spills.push({ id: 99, x: 9, y: 12, kind: 'milk', mopped: 0 });
  run(20, (dt) => updateCustomer(s, c, dt));
  assert.equal(s.stats.slip, 1);
  assert.equal(s.score, CONFIG.points.slip);
});

test('one cart in a two-wide aisle does not block it', () => {
  const s = quietGame();
  placeItem(s, 'cart', 9, 12);
  const c = createCustomer(s, [9, 16], [[9, 8]]);
  untilArrived(s, c, 20);
  assert.equal(s.stats.blocked, 0);
  assert.equal(c.phase, 'browsing');
  assert.equal(key(tileOf(c)), '9,8');
});

test('two carts across an aisle block it: penalty once, and the customer goes around', () => {
  const s = quietGame();
  placeItem(s, 'cart', 9, 12);
  placeItem(s, 'cart', 10, 12);
  const c = createCustomer(s, [9, 16], [[9, 8]]);
  const visited = new Set();
  untilArrived(s, c, 40, () => visited.add(key(tileOf(c))));
  assert.equal(c.phase, 'browsing');
  assert.equal(s.stats.blocked, 1);
  assert.equal(s.score, CONFIG.points.blocked);
  assert.ok(!visited.has('9,12') && !visited.has('10,12'));
  assert.ok(visited.has('9,8'), 'got there the long way');
});

test('a customer who cannot reach a goal gives up on it', () => {
  const s = quietGame();
  placeItem(s, 'cart', 9, 8); // on the goal itself
  const c = createCustomer(s, [9, 16], [[9, 8], [12, 16]]);
  run(CONFIG.giveUpSeconds + 1, (dt) => updateCustomer(s, c, dt));
  assert.equal(key(c.goal), '12,16');
});

test('a thief heads straight out and costs points on escape', () => {
  const s = quietGame();
  const c = createCustomer(s, [17, 23], [[9, 8], [12, 8]]);
  makeThief(s, c);
  assert.equal(c.phase, 'leaving');
  run(30, (dt) => updateCustomer(s, c, dt));
  assert.equal(c.phase, 'gone');
  assert.equal(s.stats.thiefEscaped, 1);
  assert.equal(s.score, CONFIG.points.thiefEscaped);
});

test('a customer can be given a new goal between tiles and still gets there', () => {
  const s = quietGame();
  const c = createCustomer(s, [17, 18], [[9, 8]]);
  run(0.2, (dt) => updateCustomer(s, c, dt));
  assert.equal(c.atCenter, false, 'caught mid-step');
  makeThief(s, c);
  run(30, (dt) => updateCustomer(s, c, dt));
  assert.equal(c.phase, 'gone');
  assert.equal(s.stats.thiefEscaped, 1);
});
