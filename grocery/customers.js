/**
 * Customers: walk in pushing a cart, visit the spots on their shopping list,
 * pay at a checkout and walk out. Thieves skip the checkout.
 *
 * Phases: shopping -> browsing -> ... -> checkout -> paying -> leaving -> gone.
 * Customers move tile to tile along a breadth-first path. `path` is the plan;
 * `stepTo` is the tile being stepped onto right now. Re-planning (new goal or
 * moved obstacles) starts from that tile, so a step once begun is finished.
 * They walk through each other and the clerk.
 *
 * Penalties scored here: slipping on a spill, a route blocked by parked items
 * (once per customer per goal), and a thief getting out.
 */
import { TILE, DOORS, SHOP_SPOTS, CHECKOUT_SPOTS, isCustomerFloor, zoneAt } from './store.js';
import { findPath } from './path.js';
import { customerCanEnter, itemAt, spillAt } from './items.js';
import { award, say } from './scoring.js';
import { pick, between } from './rng.js';

const center = (t) => t * TILE + TILE / 2;
const key = ([x, y]) => `${x},${y}`;
export const LOOKS = 6; // number of outfit colourways in sprites.js

export const tileOf = (c) => [Math.floor(c.x / TILE), Math.floor(c.y / TILE)];

/** Put a customer on `tile` with a list of goal tiles to visit in order. */
export function createCustomer(state, tile, goals) {
  const c = {
    id: state.nextId++,
    x: center(tile[0]), y: center(tile[1]),
    dir: { x: 0, y: -1 },
    goal: goals[0], goals: goals.slice(1),
    phase: 'shopping', timer: 0,
    path: null, planVersion: -1, wait: 0, atCenter: true, stepTo: null,
    hasCart: true, thief: false, caught: false,
    slipTimer: 0, slippedOn: new Set(), blockedGoal: null, bubble: 0,
    look: Math.floor(state.rng() * LOOKS),
  };
  state.customers.push(c);
  return c;
}

/** A new customer at a door with a random shopping list. */
export function spawnCustomer(state) {
  const [min, max] = state.cfg.itemsPerCustomer;
  const count = min + Math.floor(state.rng() * (max - min + 1));
  const goals = Array.from({ length: count }, () => pick(state.rng, SHOP_SPOTS));
  return createCustomer(state, pick(state.rng, DOORS), goals);
}

/** Turn a shopper into a thief: they head straight for the doors. */
export function makeThief(state, c) {
  c.thief = true;
  c.goals = [];
  c.phase = 'leaving';
  c.timer = 0;
  setGoal(c, nearestDoor(c));
}

function nearestDoor(c) {
  const [x, y] = tileOf(c);
  return DOORS.reduce((a, b) => (Math.abs(b[0] - x) + Math.abs(b[1] - y) < Math.abs(a[0] - x) + Math.abs(a[1] - y) ? b : a));
}

function setGoal(c, goal) {
  c.goal = goal;
  c.path = null;
  c.planVersion = -1;
  c.wait = 0;
}

function nextGoal(state, c) {
  if (c.goals.length) {
    c.phase = 'shopping';
    setGoal(c, c.goals.shift());
  } else {
    c.phase = 'checkout';
    setGoal(c, pick(state.rng, CHECKOUT_SPOTS));
  }
}

/**
 * Plan a route to c.goal around parked items. If the items force a long
 * detour, or there is no route at all, the customer is blocked: a penalty,
 * but only once for the same goal.
 */
export function planRoute(state, c) {
  const start = c.atCenter ? tileOf(c) : c.stepTo;
  const free = findPath(start, c.goal, isCustomerFloor);
  const real = findPath(start, c.goal, customerCanEnter(state));
  const blocked = real === null || (free && real.length - free.length > state.cfg.detourTolerance);
  if (blocked && c.blockedGoal !== key(c.goal)) {
    c.blockedGoal = key(c.goal);
    c.bubble = 1.5;
    award(state, 'blocked', c);
    const where = free?.find((t) => itemAt(state, ...t)) ?? c.goal;
    say(state, `${zoneAt(...where)} IS BLOCKED!`);
  }
  c.path = real;
  c.planVersion = state.obstacleVersion;
}

function arrive(state, c) {
  switch (c.phase) {
    case 'shopping':
      c.phase = 'browsing';
      c.timer = between(state.rng, state.cfg.browseSeconds);
      break;
    case 'checkout':
      c.phase = 'paying';
      c.timer = state.cfg.paySeconds;
      break;
    case 'leaving':
      c.phase = 'gone';
      if (c.thief) {
        award(state, 'thiefEscaped', c);
        say(state, 'A THIEF GOT AWAY!');
      } else if (!c.caught) {
        state.stats.served += 1;
      }
      break;
  }
}

function giveUp(state, c) {
  c.wait = 0;
  if (c.phase === 'shopping') nextGoal(state, c);
  else if (c.phase === 'checkout') setGoal(c, pick(state.rng, CHECKOUT_SPOTS));
  else c.planVersion = -1; // leaving: keep trying the doors
}

function enterTile(state, c) {
  const spill = spillAt(state, ...tileOf(c));
  if (spill && !c.slippedOn.has(spill.id)) {
    c.slippedOn.add(spill.id);
    c.slipTimer = state.cfg.slipSeconds;
    award(state, 'slip', c);
    say(state, `SLIP IN ${zoneAt(spill.x, spill.y)}!`);
  }
}

/** Advance one customer by dt seconds. */
export function updateCustomer(state, c, dt) {
  c.bubble = Math.max(0, c.bubble - dt);
  if (c.phase === 'gone') return;
  if (c.slipTimer > 0) {
    c.slipTimer -= dt;
    return;
  }
  if (c.phase === 'browsing' || c.phase === 'paying') {
    c.timer -= dt;
    if (c.timer > 0) return;
    if (c.phase === 'browsing') nextGoal(state, c);
    else { c.phase = 'leaving'; setGoal(c, pick(state.rng, DOORS)); }
    return;
  }

  if (c.planVersion !== state.obstacleVersion) planRoute(state, c);
  if (c.atCenter) {
    if (c.path === null) {
      c.wait += dt;
      if (c.wait > state.cfg.giveUpSeconds) giveUp(state, c);
      return;
    }
    if (c.path.length === 0) {
      arrive(state, c);
      return;
    }
    c.stepTo = c.path.shift();
    c.atCenter = false;
  }

  // Walk towards the tile being stepped onto; a step, once begun, is finished.
  const tx = center(c.stepTo[0]);
  const ty = center(c.stepTo[1]);
  const dx = tx - c.x;
  const dy = ty - c.y;
  const dist = Math.hypot(dx, dy);
  const stepLen = state.cfg.customerSpeed * dt;
  if (dist > 0) c.dir = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  if (stepLen >= dist) {
    c.x = tx;
    c.y = ty;
    c.atCenter = true;
    enterTile(state, c);
  } else {
    c.x += (dx / dist) * stepLen;
    c.y += (dy / dist) * stepLen;
  }
}
