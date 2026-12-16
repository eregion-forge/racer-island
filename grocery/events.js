/**
 * Random trouble: a customer spills something, abandons their cart in an
 * aisle, or starts stealing. How often, and which kind, come from config.
 */
import { charAt, zoneAt } from './store.js';
import { tileOf, makeThief } from './customers.js';
import { itemAt, placeItem, spillAt } from './items.js';
import { say } from './scoring.js';
import { pick } from './rng.js';

/** Seconds until the next event: 60 / rate on average, +/- 50%. */
export function eventDelay(cfg, rng) {
  if (!(cfg.eventsPerMinute > 0)) return Infinity;
  return (60 / cfg.eventsPerMinute) * (0.5 + rng());
}

/** A weighted random event kind, or null if every weight is zero. */
export function pickEvent(weights, rng) {
  const kinds = Object.entries(weights).filter(([, w]) => w > 0);
  const total = kinds.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [kind, w] of kinds) {
    roll -= w;
    if (roll < 0) return kind;
  }
  return kinds.at(-1)?.[0] ?? null;
}

const SPILLS = ['milk', 'juice', 'soda', 'jam'];

const shopper = (c) => (c.phase === 'shopping' || c.phase === 'browsing') && !c.thief && !c.caught && c.slipTimer <= 0;
const onFreeFloor = (state, c) => {
  const [x, y] = tileOf(c);
  return charAt(x, y) === '.' && !itemAt(state, x, y) && !spillAt(state, x, y);
};

const EVENTS = {
  spill: {
    who: (state, c) => shopper(c) && onFreeFloor(state, c),
    apply(state, c) {
      const [x, y] = tileOf(c);
      const spill = { id: state.nextId++, x, y, kind: pick(state.rng, SPILLS), mopped: 0 };
      state.spills.push(spill);
      c.slippedOn.add(spill.id); // the spiller steps around their own mess
      say(state, `CLEAN-UP IN ${zoneAt(x, y)}!`);
    },
  },
  cart: {
    who: (state, c) => shopper(c) && c.hasCart && onFreeFloor(state, c) && zoneAt(...tileOf(c)).startsWith('AISLE'),
    apply(state, c) {
      const [x, y] = tileOf(c);
      placeItem(state, 'cart', x, y);
      c.hasCart = false;
      say(state, `CART LEFT IN ${zoneAt(x, y)}!`);
    },
  },
  thief: {
    who: (state, c) => shopper(c),
    apply(state, c) {
      makeThief(state, c);
      say(state, 'CAMERA: THIEF! STOP THEM!');
    },
  },
};

/** Make `kind` happen to a random suitable customer. Returns them, or null if nobody fits. */
export function triggerEvent(state, kind) {
  const event = EVENTS[kind];
  const candidates = state.customers.filter((c) => event.who(state, c));
  if (!candidates.length) return null;
  const c = pick(state.rng, candidates);
  event.apply(state, c);
  return c;
}

/** Count down to the next event and fire it. `trigger` is replaceable for tests. */
export function updateEvents(state, dt, trigger = triggerEvent) {
  state.eventTimer -= dt;
  if (state.eventTimer > 0) return;
  const kind = pickEvent(state.cfg.eventWeights, state.rng);
  if (kind) trigger(state, kind);
  state.eventTimer = eventDelay(state.cfg, state.rng);
}
