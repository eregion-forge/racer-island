import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawScene } from '../sprites.js';
import { createGame, step } from '../game.js';
import { triggerEvent } from '../events.js';
import { CONFIG } from '../config.js';
import { fakeContext } from '../../common/test/fake-context.js';
import { input, run } from './helpers.js';

test('drawScene draws a busy store without throwing', () => {
  const s = createGame({ ...CONFIG, eventsPerMinute: 0 }, 5);
  run(40, (dt) => step(s, dt, input()));
  for (const kind of ['spill', 'cart', 'thief']) triggerEvent(s, kind);
  s.player.holding = 'bucket';
  const ctx = Object.assign(fakeContext(), { clearRect() {} });
  for (const now of [0, 300, 600]) drawScene(ctx, s, now);
  assert.ok(ctx.rects.length > 100);
});
