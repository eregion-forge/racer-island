/**
 * The whole simulation: createGame() makes a shift, step() advances it.
 * State is a plain mutable object; everything random comes from state.rng,
 * so a seed replays the same shift.
 */
import { CONFIG } from './config.js';
import { BUCKET_HOME, PLAYER_START } from './store.js';
import { mulberry32, between } from './rng.js';
import { newStats } from './scoring.js';
import { placeItem } from './items.js';
import { spawnCustomer, updateCustomer } from './customers.js';
import { updateEvents, eventDelay } from './events.js';
import { updatePlayer } from './player.js';

const MAX_DT = 0.1; // a stalled tab shouldn't teleport everyone

export function createGame(cfg = CONFIG, seed = Date.now()) {
  const rng = mulberry32(seed);
  const state = {
    cfg, rng,
    time: 0, timeLeft: cfg.shiftSeconds, over: false,
    score: 0, stats: newStats(),
    player: { ...PLAYER_START, facing: { x: 0, y: -1 }, holding: null, mopping: null },
    items: [], spills: [], customers: [],
    nextId: 1, obstacleVersion: 0,
    spawnTimer: 1, eventTimer: eventDelay(cfg, rng),
    messages: [], pops: [],
  };
  placeItem(state, 'bucket', ...BUCKET_HOME);
  return state;
}

function tick(list, dt) {
  for (const m of list) m.ttl -= dt;
  return list.filter((m) => m.ttl > 0);
}

/** Advance the shift by dt seconds. input: see updatePlayer. */
export function step(state, dt, input) {
  if (state.over) return state;
  dt = Math.min(dt, MAX_DT);
  state.time += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    if (state.customers.length < state.cfg.maxCustomers) spawnCustomer(state);
    state.spawnTimer = between(state.rng, state.cfg.spawnSeconds);
  }
  updateEvents(state, dt);
  for (const c of state.customers) updateCustomer(state, c, dt);
  state.customers = state.customers.filter((c) => c.phase !== 'gone');
  updatePlayer(state, dt, input);

  state.messages = tick(state.messages, dt);
  state.pops = tick(state.pops, dt);
  if (state.timeLeft === 0) state.over = true;
  return state;
}
