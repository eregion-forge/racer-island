import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updatePlayer } from '../player.js';
import { itemAt, placeItem } from '../items.js';
import { createCustomer, makeThief } from '../customers.js';
import { CONFIG } from '../config.js';
import { quietGame, center, input, run } from './helpers.js';

function at(s, tx, ty, facing = { x: 0, y: -1 }) {
  Object.assign(s.player, { x: center(tx), y: center(ty), facing });
  return s.player;
}

test('WASD moves the clerk at walking speed', () => {
  const s = quietGame();
  const p = at(s, 17, 22);
  const x0 = p.x;
  run(0.5, (dt) => updatePlayer(s, dt, input({ dx: 1 })));
  assert.ok(Math.abs(p.x - x0 - CONFIG.playerSpeed * 0.5) < 2);
  assert.deepEqual(p.facing, { x: 1, y: 0 });
});

test('shelves stop the clerk, and so do the doors', () => {
  const s = quietGame();
  const p = at(s, 7, 10);
  run(1, (dt) => updatePlayer(s, dt, input({ dx: 1 })));
  assert.ok(p.x <= 8 * 16 - 5 && p.x > 8 * 16 - 7, `${p.x}`);
  at(s, 17, 25);
  run(1, (dt) => updatePlayer(s, dt, input({ dy: 1 })));
  assert.ok(p.y <= 26 * 16 - 5);
});

test('walking into a cart grabs it; pushing it into the corral returns it', () => {
  const s = quietGame();
  const p = at(s, 23, 24, { x: 1, y: 0 });
  placeItem(s, 'cart', 24, 24);
  run(0.1, (dt) => updatePlayer(s, dt, input({ dx: 1 })));
  assert.equal(p.holding, 'cart');
  assert.equal(itemAt(s, 24, 24), undefined);
  run(2, (dt) => updatePlayer(s, dt, input({ dx: 1 })));
  assert.equal(p.holding, null);
  assert.equal(s.stats.cartReturned, 1);
  assert.equal(s.score, CONFIG.points.cartReturned);
});

test('E picks up the mop bucket ahead and sets it down again', () => {
  const s = quietGame();
  const p = at(s, 2, 1, { x: -1, y: 0 });
  updatePlayer(s, 1 / 60, input({ grabPressed: true }));
  assert.equal(p.holding, 'bucket');
  assert.equal(itemAt(s, 1, 1), undefined);
  run(0.5, (dt) => updatePlayer(s, dt, input({ dx: 1 })));
  updatePlayer(s, 1 / 60, input({ grabPressed: true }));
  assert.equal(p.holding, null);
  const parked = s.items.find((i) => i.kind === 'bucket');
  assert.ok(parked && parked.x > 1, 'parked where it was pushed to');
});

test('a clerk pushing the bucket cannot grab a cart', () => {
  const s = quietGame();
  const p = at(s, 17, 22, { x: 1, y: 0 });
  p.holding = 'bucket';
  s.items = s.items.filter((i) => i.kind !== 'bucket');
  placeItem(s, 'cart', 19, 22);
  run(1, (dt) => updatePlayer(s, dt, input({ dx: 1 })));
  assert.equal(p.holding, 'bucket');
  assert.ok(itemAt(s, 19, 22));
});

test('mopping needs the bucket, and takes mopSeconds of holding Space', () => {
  const s = quietGame();
  const p = at(s, 17, 22);
  s.spills.push({ id: 7, x: 17, y: 22, kind: 'milk', mopped: 0 });
  run(CONFIG.mopSeconds + 0.5, (dt) => updatePlayer(s, dt, input({ action: true })));
  updatePlayer(s, 1 / 60, input({ action: true, actionPressed: true }));
  assert.equal(s.spills.length, 1);
  assert.match(s.messages.at(-1).text, /BUCKET/);

  p.holding = 'bucket';
  run(CONFIG.mopSeconds / 2, (dt) => updatePlayer(s, dt, input({ action: true })));
  assert.equal(s.spills.length, 1);
  run(CONFIG.mopSeconds, (dt) => updatePlayer(s, dt, input({ action: true })));
  assert.equal(s.spills.length, 0);
  assert.equal(s.score, CONFIG.points.spillCleaned);
});

test('confronting a thief needs free hands', () => {
  const s = quietGame();
  const p = at(s, 17, 22);
  const thief = createCustomer(s, [17, 21], [[9, 6]]);
  makeThief(s, thief);
  p.holding = 'bucket';
  updatePlayer(s, 1 / 60, input({ action: true, actionPressed: true }));
  assert.ok(thief.thief);
  assert.match(s.messages.at(-1).text, /HANDS FULL/);
  p.holding = null;
  updatePlayer(s, 1 / 60, input({ action: true, actionPressed: true }));
  assert.ok(!thief.thief && thief.caught);
  assert.equal(s.score, CONFIG.points.thiefCaught);
});
