import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventDelay, pickEvent, triggerEvent, updateEvents } from '../events.js';
import { createCustomer, updateCustomer } from '../customers.js';
import { itemAt } from '../items.js';
import { mulberry32 } from '../rng.js';
import { CONFIG } from '../config.js';
import { quietGame, run } from './helpers.js';

test('event delay follows the configured rate; zero means never', () => {
  const rng = mulberry32(3);
  assert.equal(eventDelay({ eventsPerMinute: 0 }, rng), Infinity);
  for (let i = 0; i < 50; i++) {
    const d = eventDelay({ eventsPerMinute: 6 }, rng);
    assert.ok(d >= 5 && d <= 15, d);
  }
});

test('event kinds are weighted; zero weight never happens', () => {
  const rng = mulberry32(3);
  for (let i = 0; i < 50; i++) assert.equal(pickEvent({ spill: 0, cart: 0, thief: 2 }, rng), 'thief');
  assert.equal(pickEvent({ spill: 0, cart: 0, thief: 0 }, rng), null);
});

test('events fire at about the configured rate', () => {
  const s = quietGame({ eventsPerMinute: 30 });
  let fired = 0;
  run(120, (dt) => updateEvents(s, dt, () => { fired++; }));
  assert.ok(fired > 45 && fired < 75, `${fired}`);
});

test('spill: a puddle under a customer, who does not slip on their own spill', () => {
  const s = quietGame();
  const c = createCustomer(s, [9, 14], [[9, 6]]);
  assert.equal(triggerEvent(s, 'spill'), c);
  assert.deepEqual([s.spills[0].x, s.spills[0].y], [9, 14]);
  run(10, (dt) => updateCustomer(s, c, dt));
  assert.equal(s.stats.slip, 0);
  assert.match(s.messages.at(-1).text, /AISLE 1/);
});

test('cart: only abandoned in an aisle, where it then blocks the tile', () => {
  const s = quietGame();
  createCustomer(s, [17, 23], [[9, 6]]);
  assert.equal(triggerEvent(s, 'cart'), null);
  const c = createCustomer(s, [12, 10], [[9, 6]]);
  assert.equal(triggerEvent(s, 'cart'), c);
  assert.equal(itemAt(s, 12, 10).kind, 'cart');
  assert.equal(c.hasCart, false);
});

test('thief: flagged by the camera and heading for the door', () => {
  const s = quietGame();
  const c = createCustomer(s, [12, 10], [[9, 6]]);
  assert.equal(triggerEvent(s, 'thief'), c);
  assert.ok(c.thief);
  assert.equal(c.phase, 'leaving');
  assert.match(s.messages.at(-1).text, /THIEF/);
});

test('no customers, no event', () => {
  const s = quietGame();
  for (const kind of Object.keys(CONFIG.eventWeights)) assert.equal(triggerEvent(s, kind), null);
});
