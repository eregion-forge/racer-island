/**
 * Everything that moves, drawn each frame onto a transparent canvas laid over
 * the store: spills, carts, the mop bucket, customers and the clerk, plus
 * markers (thief alarm, blocked bubbles, score pops, mop progress).
 *
 * Sprites are small fillRect drawings around an entity's pixel centre (x, y),
 * stacked by y so whoever is lower on screen is drawn in front.
 */
import { MAP, TILE } from './store.js';
import { heldCenter } from './player.js';
import { PALETTE as P } from './tiles.js';
import { drawOutlinedText, textWidth } from './font.js';

const SHADOW = 'rgba(0, 0, 0, 0.25)';
const SPILL_COLORS = {
  milk: ['#f0f4f8', '#ffffff'], juice: ['#f8a830', '#f8d880'],
  soda: ['#784020', '#b07040'], jam: ['#a02860', '#e070a0'],
};
// [shirt, pants, hair, skin] for each customer look.
const LOOKS = [
  ['#e04848', '#38407c', '#3c2410', '#f0c090'], ['#3878e0', '#585858', '#e0c050', '#f8d0b0'],
  ['#f0a020', '#38407c', '#181818', '#a06840'], ['#a050d0', '#303030', '#884020', '#f0c090'],
  ['#40b060', '#685040', '#c0c0c0', '#e0a878'], ['#f070a8', '#38407c', '#181818', '#784828'],
];
const CLERK = { shirt: '#f8f8f8', apron: '#28a048', apronDark: '#18703c', pants: '#303848', hair: '#583018', skin: '#f0c090' };

const rect = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

// ---- floor-level things ---------------------------------------------------------

function drawSpill(ctx, spill, mopSeconds) {
  const [base, shine] = SPILL_COLORS[spill.kind] ?? SPILL_COLORS.milk;
  const left = 1 - Math.min(1, spill.mopped / mopSeconds); // shrinks while mopped
  const cx = spill.x * TILE + TILE / 2;
  const cy = spill.y * TILE + TILE / 2;
  const w = Math.max(2, Math.round(14 * left));
  const h = Math.max(2, Math.round(9 * left));
  rect(ctx, cx - w / 2, cy - h / 2, w, h, base);
  rect(ctx, cx - w / 2 + 2, cy - h / 2 - 1, w - 5, h + 2, base); // rounded-ish blob
  rect(ctx, cx + w / 2 - 1, cy, 2, 2, base); // a splash
  if (left > 0.4) rect(ctx, cx - w / 2 + 2, cy - h / 2 + 1, 3, 1, shine);
}

/** A shopping cart seen from above, its handle on the side away from `dir`. */
function drawCart(ctx, cx, cy, dir, full) {
  const horizontal = dir.x !== 0;
  const w = horizontal ? 12 : 9;
  const h = horizontal ? 9 : 12;
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - h / 2);
  rect(ctx, x + 1, y + h - 1, w, 2, SHADOW);
  rect(ctx, x, y, w, h, P.steelDark);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, P.steelLight);
  for (let i = 2; i < (horizontal ? w : h) - 1; i += 2) { // wire mesh
    if (horizontal) rect(ctx, x + i, y + 1, 1, h - 2, P.steel);
    else rect(ctx, x + 1, y + i, w - 2, 1, P.steel);
  }
  if (full) {
    rect(ctx, x + 2, y + 2, 3, 3, '#e04040');
    rect(ctx, x + w - 5, y + 3, 3, 4, '#f8e040');
    rect(ctx, x + 3, y + h - 5, 4, 2, '#40b040');
  }
  // Handle on the pusher's side.
  if (horizontal) rect(ctx, dir.x > 0 ? x - 2 : x + w, y, 2, h, P.red);
  else rect(ctx, x, dir.y > 0 ? y - 2 : y + h, w, 2, P.red);
}

function drawBucket(ctx, cx, cy) {
  const x = Math.round(cx - 5);
  const y = Math.round(cy - 4);
  rect(ctx, x + 1, y + 8, 10, 2, SHADOW);
  rect(ctx, x, y, 10, 9, '#c89800');
  rect(ctx, x + 1, y + 1, 8, 7, P.hazard);
  rect(ctx, x + 2, y + 2, 5, 4, '#6c8ca0'); // dirty water
  rect(ctx, x + 3, y + 3, 2, 1, '#a8c8d8');
  rect(ctx, x + 7, y + 1, 2, 4, P.steelDark); // wringer
  for (let i = 0; i < 7; i++) rect(ctx, x + 8 + Math.floor(i / 2), y - 1 - i, 1, 1, P.woodDark); // mop handle
}

// ---- people ---------------------------------------------------------------------

/** A little person, feet at about y + 6. Facing up shows the back of the head. */
function drawPerson(ctx, x, y, dir, step, { shirt, pants, hair, skin, apron }) {
  x = Math.round(x);
  y = Math.round(y);
  rect(ctx, x - 4, y + 5, 8, 2, SHADOW);
  rect(ctx, x - 3, y + 2, 2, 4 - step, pants);
  rect(ctx, x + 1, y + 2, 2, 3 + step, pants);
  rect(ctx, x - 4, y - 3, 8, 6, shirt);
  rect(ctx, x - 5, y - 2, 1, 4, skin); // arms
  rect(ctx, x + 4, y - 2, 1, 4, skin);
  if (apron) {
    if (dir.y < 0) rect(ctx, x - 1, y - 1, 2, 1, apron.main); // ties at the back
    else {
      rect(ctx, x - 3, y - 2, 6, 7, apron.main);
      rect(ctx, x - 3, y - 3, 1, 1, apron.main);
      rect(ctx, x + 2, y - 3, 1, 1, apron.main);
      rect(ctx, x + 1, y - 1, 2, 1, P.white); // name tag
      rect(ctx, x - 2, y + 2, 4, 1, apron.dark);
    }
  }
  rect(ctx, x - 3, y - 9, 6, 6, skin);
  rect(ctx, x - 3, y - 10, 6, dir.y < 0 ? 6 : 2, hair);
  if (dir.y >= 0) {
    if (dir.x <= 0) rect(ctx, x - 2, y - 6, 1, 1, P.black);
    if (dir.x >= 0) rect(ctx, x + 1, y - 6, 1, 1, P.black);
  }
  if (dir.x) rect(ctx, dir.x > 0 ? x - 3 : x + 2, y - 9, 1, 3, hair);
}

function drawFallen(ctx, x, y, look, now) {
  const [shirt, pants, hair, skin] = look;
  x = Math.round(x);
  y = Math.round(y);
  rect(ctx, x - 7, y + 2, 14, 3, SHADOW);
  rect(ctx, x - 6, y - 2, 4, 4, skin);
  rect(ctx, x - 6, y - 2, 2, 4, hair);
  rect(ctx, x - 2, y - 2, 5, 4, shirt);
  rect(ctx, x + 3, y - 1, 4, 3, pants);
  for (let i = 0; i < 3; i++) { // circling stars
    const a = now / 150 + (i * Math.PI * 2) / 3;
    rect(ctx, x + Math.cos(a) * 6, y - 7 + Math.sin(a) * 2, 1, 1, P.hazard);
  }
}

const walking = (now) => (Math.floor(now / 180) % 2);

function customerDrawables(c, now) {
  const look = LOOKS[c.look % LOOKS.length];
  const moving = !c.atCenter && c.slipTimer <= 0;
  const out = [];
  if (c.slipTimer > 0) {
    out.push({ y: c.y, draw: (ctx) => drawFallen(ctx, c.x, c.y, look, now) });
    return out;
  }
  if (c.hasCart) {
    const cx = c.x + c.dir.x * 11;
    const cy = c.y + c.dir.y * 11;
    out.push({ y: cy, draw: (ctx) => drawCart(ctx, cx, cy, c.dir, true) });
  }
  out.push({
    y: c.y,
    draw: (ctx) => {
      const [shirt, pants, hair, skin] = look;
      drawPerson(ctx, c.x, c.y, c.dir, moving ? walking(now) : 0, { shirt, pants, hair, skin });
      if (c.thief) rect(ctx, c.x + (c.dir.x < 0 ? -6 : 3), c.y - 1, 4, 3, '#f8e040'); // the loot
    },
  });
  return out;
}

function playerDrawables(p, now) {
  const out = [];
  const step = p.moving ? walking(now) : 0;
  const look = { ...CLERK, apron: { main: CLERK.apron, dark: CLERK.apronDark } };
  out.push({ y: p.y, draw: (ctx) => drawPerson(ctx, p.x, p.y, p.facing, step, look) });
  if (p.holding) {
    const h = heldCenter(p.x, p.y, p.facing);
    out.push({
      y: h.y,
      draw: (ctx) => (p.holding === 'cart' ? drawCart(ctx, h.x, h.y, p.facing, false) : drawBucket(ctx, h.x, h.y)),
    });
  }
  return out;
}

// ---- markers --------------------------------------------------------------------

function drawMop(ctx, spill, now) {
  const wiggle = Math.floor(now / 120) % 2 ? 2 : -2;
  const x = spill.x * TILE + TILE / 2 + wiggle;
  const y = spill.y * TILE + TILE / 2;
  rect(ctx, x - 3, y - 1, 7, 3, '#d8d0c0');
  rect(ctx, x, y - 8, 1, 7, P.woodDark);
}

function drawMarkers(ctx, state, now) {
  const blink = Math.floor(now / 250) % 2 === 0;
  for (const c of state.customers) {
    if (c.thief && blink) drawOutlinedText(ctx, '!', c.x - 1, c.y - 18, P.red);
    else if (c.bubble > 0) drawOutlinedText(ctx, '!?', c.x - 3, c.y - 18, P.hazard);
  }
  // Security cameras: steady green, flashing red while a thief is in the store.
  const alarm = state.customers.some((c) => c.thief);
  MAP.forEach((row, ty) => [...row].forEach((ch, tx) => {
    if (ch !== 'c') return;
    rect(ctx, tx * TILE + 7, ty * TILE + 6, 2, 2, alarm ? (blink ? P.red : P.black) : '#30a040');
  }));
  const p = state.player;
  if (p.mopping) {
    drawMop(ctx, p.mopping, now);
    const done = Math.min(1, p.mopping.mopped / state.cfg.mopSeconds);
    rect(ctx, p.x - 7, p.y - 16, 14, 3, P.black);
    rect(ctx, p.x - 6, p.y - 15, Math.round(12 * done), 1, '#58f858');
  }
  for (const pop of state.pops) {
    const rise = Math.round((1 - pop.ttl) * 10);
    drawOutlinedText(ctx, pop.text, pop.x - textWidth(pop.text) / 2, pop.y - 18 - rise, pop.good ? '#58f858' : '#f84848');
  }
}

/** Draw every moving thing for the current state. `now` (ms) drives the animation. */
export function drawScene(ctx, state, now) {
  ctx.clearRect(0, 0, ctx.canvas?.width ?? 0, ctx.canvas?.height ?? 0);
  for (const spill of state.spills) drawSpill(ctx, spill, state.cfg.mopSeconds);
  const drawables = [
    ...state.items.map((item) => {
      const x = item.x * TILE + TILE / 2;
      const y = item.y * TILE + TILE / 2;
      return { y, draw: (c) => (item.kind === 'cart' ? drawCart(c, x, y, { x: 0, y: 1 }, false) : drawBucket(c, x, y)) };
    }),
    ...state.customers.flatMap((c) => customerDrawables(c, now)),
    ...playerDrawables(state.player, now),
  ];
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw(ctx);
  drawMarkers(ctx, state, now);
}
