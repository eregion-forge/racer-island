/**
 * The clerk. Moves with WASD and pushes at most one thing at a time: a cart
 * or the mop bucket, held a little ahead in the facing direction.
 *
 *   walk into a parked cart  grab it (hands free only)
 *   push a cart into corral  return it
 *   E                        pick up the item ahead / set down what you push
 *   hold Space               mop a nearby spill (needs the bucket)
 *   Space                    confront a nearby thief (needs free hands)
 *
 * Positions are pixel centres. Collision uses axis-aligned boxes against the
 * tile grid: walls, fixtures, doors and parked items all block.
 */
import { TILE, isPlayerFloor, isCorral } from './store.js';
import { itemAt, placeItem, removeItem } from './items.js';
import { award, say } from './scoring.js';

export const HALF = 5; // half-size of the clerk's and the held item's boxes
export const HOLD = 13; // distance from the clerk's centre to the held item's centre
const PROBE = HALF + 6; // how far ahead the clerk can reach for an item

const tileAt = (px) => Math.floor(px / TILE);
const center = (t) => t * TILE + TILE / 2;

/** Is the box of half-size HALF at (cx, cy) clear of walls, fixtures and parked items? */
function boxFree(state, cx, cy) {
  for (let ty = tileAt(cy - HALF); ty <= tileAt(cy + HALF - 0.001); ty++) {
    for (let tx = tileAt(cx - HALF); tx <= tileAt(cx + HALF - 0.001); tx++) {
      if (!isPlayerFloor(tx, ty) || itemAt(state, tx, ty)) return false;
    }
  }
  return true;
}

/** Pixel centre of the held item for a clerk at (x, y) facing f. */
export const heldCenter = (x, y, f) => ({ x: x + f.x * HOLD, y: y + f.y * HOLD });

function fits(state, x, y, facing, holding) {
  if (!boxFree(state, x, y)) return false;
  if (!holding) return true;
  const h = heldCenter(x, y, facing);
  return boxFree(state, h.x, h.y);
}

function move(state, p, dt, { dx, dy }) {
  if (!dx && !dy) return;
  const facing = dx ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  if (fits(state, p.x, p.y, facing, p.holding)) p.facing = facing; // can't turn into a wall
  const speed = p.holding ? state.cfg.pushSpeed[p.holding] : state.cfg.playerSpeed;
  const len = Math.hypot(dx, dy);
  const nx = p.x + (dx / len) * speed * dt;
  if (fits(state, nx, p.y, p.facing, p.holding)) p.x = nx;
  const ny = p.y + (dy / len) * speed * dt;
  if (fits(state, p.x, ny, p.facing, p.holding)) p.y = ny;
}

/** The parked item just ahead of the clerk, if any. */
function itemAhead(state, p) {
  return itemAt(state, tileAt(p.x + p.facing.x * PROBE), tileAt(p.y + p.facing.y * PROBE));
}

/** Take hold of `item`, lining the clerk up behind it. Fails if there's no room. */
function grab(state, p, item) {
  const x = center(item.x) - p.facing.x * HOLD;
  const y = center(item.y) - p.facing.y * HOLD;
  removeItem(state, item);
  if (!boxFree(state, x, y)) {
    state.items.push(item); // put it back untouched
    return false;
  }
  Object.assign(p, { x, y, holding: item.kind });
  return true;
}

/** Set down what the clerk is pushing, snapped to the tile under it. */
function setDown(state, p) {
  const h = heldCenter(p.x, p.y, p.facing);
  const tx = tileAt(h.x);
  const ty = tileAt(h.y);
  const x = center(tx) - p.facing.x * HOLD;
  const y = center(ty) - p.facing.y * HOLD;
  if (!isPlayerFloor(tx, ty) || itemAt(state, tx, ty) || !boxFree(state, x, y)) {
    say(state, 'NO ROOM HERE', 1.5);
    return;
  }
  placeItem(state, p.holding, tx, ty);
  Object.assign(p, { x, y, holding: null });
}

const near = (state, p, x, y) => Math.hypot(x - p.x, y - p.y) <= state.cfg.reach;

function useSpace(state, p, dt, input) {
  p.mopping = null;
  const thief = state.customers.find((c) => c.thief && near(state, p, c.x, c.y));
  if (thief && input.actionPressed) {
    if (p.holding) return say(state, 'HANDS FULL!', 1.5);
    thief.thief = false;
    thief.caught = true;
    award(state, 'thiefCaught', thief);
    return say(state, 'GOTCHA! THIEF STOPPED.');
  }
  const spill = state.spills.find((s) => near(state, p, center(s.x), center(s.y)));
  if (!spill || !input.action) return;
  if (p.holding !== 'bucket') {
    if (input.actionPressed) say(state, 'GET THE MOP BUCKET!', 1.5);
    return;
  }
  p.mopping = spill;
  spill.mopped += dt;
  if (spill.mopped >= state.cfg.mopSeconds) {
    state.spills = state.spills.filter((s) => s !== spill);
    p.mopping = null;
    award(state, 'spillCleaned', { x: center(spill.x), y: center(spill.y) });
  }
}

/** Advance the clerk by dt seconds. input: { dx, dy, action, actionPressed, grabPressed }. */
export function updatePlayer(state, dt, input) {
  const p = state.player;
  p.moving = Boolean(input.dx || input.dy);
  move(state, p, dt, input);

  if (!p.holding && (input.dx || input.dy)) {
    const item = itemAhead(state, p);
    if (item?.kind === 'cart') grab(state, p, item);
  }

  if (p.holding === 'cart') {
    const h = heldCenter(p.x, p.y, p.facing);
    if (isCorral(tileAt(h.x), tileAt(h.y))) {
      p.holding = null;
      award(state, 'cartReturned', h);
    }
  }

  if (input.grabPressed) {
    if (p.holding) setDown(state, p);
    else {
      const item = itemAhead(state, p);
      if (item) grab(state, p, item);
    }
  }

  useSpace(state, p, dt, input);
}
