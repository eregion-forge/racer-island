import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../game.js';
import { CONFIG } from '../config.js';
import { quietGame, input, run } from './helpers.js';

test('a new shift', () => {
  const s = quietGame();
  assert.equal(s.score, 0);
  assert.equal(s.timeLeft, CONFIG.shiftSeconds);
  assert.equal(s.over, false);
});

test('the shift ends when the clock runs out, and then nothing moves', () => {
  const s = quietGame({ shiftSeconds: 2 });
  run(2.5, (dt) => step(s, dt, input()));
  assert.ok(s.over);
  assert.equal(s.timeLeft, 0);
  const { x } = s.player;
  step(s, 0.5, input({ dx: 1 }));
  assert.equal(s.player.x, x);
});

test('a whole shift with default settings runs, with customers coming and going', () => {
  const s = createGame(CONFIG, 1234);
  let most = 0;
  run(CONFIG.shiftSeconds, (dt) => { step(s, dt, input()); most = Math.max(most, s.customers.length); });
  assert.ok(s.over);
  assert.ok(most > 3 && most <= CONFIG.maxCustomers, `${most}`);
  assert.ok(s.stats.served > 5, `served ${s.stats.served}`);
  assert.ok(s.score <= 0, 'an idle clerk only collects penalties');
  assert.ok(s.stats.slip + s.stats.blocked + s.stats.thiefEscaped > 0);
});

test('the same seed gives the same shift', () => {
  const a = createGame(CONFIG, 9);
  const b = createGame(CONFIG, 9);
  run(60, (dt) => { step(a, dt, input()); step(b, dt, input()); });
  assert.equal(a.score, b.score);
  assert.equal(a.customers.length, b.customers.length);
});
