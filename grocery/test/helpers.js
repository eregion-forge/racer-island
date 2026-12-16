/** Shared test setup: a quiet store (no random spawns or events) and input builders. */
import { createGame } from '../game.js';
import { CONFIG } from '../config.js';
import { TILE } from '../store.js';

export function quietGame(overrides = {}) {
  return createGame({ ...CONFIG, eventsPerMinute: 0, spawnSeconds: [1e9, 1e9], ...overrides }, 1);
}

export const center = (t) => t * TILE + TILE / 2;

export const input = (o = {}) => ({ dx: 0, dy: 0, action: false, actionPressed: false, grabPressed: false, ...o });

/** Call fn(dt) for `seconds` of simulated time at 60 fps. */
export function run(seconds, fn) {
  for (let t = 0; t < seconds; t += 1 / 60) fn(1 / 60);
}
