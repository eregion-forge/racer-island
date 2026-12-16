/**
 * Procedural 16x16 pixel-art tiles for the store, drawn with fillRect.
 *
 * Each drawer gets a painter `g` scoped to one tile (tilePainter in
 * ../common/pixel-art.js): g.px(x, y, w, h, color), g.rnd(i), g.near(dx, dy).
 * After the tiles, drawStore paints the department signs with font.js.
 */
import { MAP, TILE, AISLE_COUNT, charAt } from './store.js';
import { tilePainter, speckle } from '../common/pixel-art.js';
import { drawText, textWidth } from './font.js';

/** A small fixed palette, in the spirit of 16-bit consoles. */
export const PALETTE = {
  floorA: '#ece4cc', floorB: '#c8c4b4', floorDot: '#b0a890',
  wall: '#6c5c84', wallDark: '#443858', wallLight: '#9484b0', trim: '#2c2438',
  steel: '#a0a8b8', steelDark: '#646c80', steelLight: '#e0e4ec', black: '#181818',
  wood: '#b07838', woodDark: '#784c20', woodLight: '#d8a060',
  glass: '#a8e0f8', glassDark: '#58a8d8', white: '#f8f8f8',
  meat: '#e06070', meatDark: '#a83048', cheese: '#f8d048', salami: '#902828',
  bread: '#c87830', breadLight: '#f0b060', cake: '#f8a8c8', icing: '#fff0f8',
  ovenGlow: '#f88820', belt: '#303038', beltLine: '#585860',
  screen: '#40e080', concrete: '#9c9ca4', concreteDark: '#7c7c84',
  hazard: '#f8c818', mat: '#3c4c3c', red: '#e02828', sign: '#284c9c', signText: '#f8f8f8',
};
const P = PALETTE;

const PRODUCTS = ['#e04040', '#f8a020', '#f8e040', '#40b040', '#3870e0', '#a050d0', '#f8f8f8', '#e070a0'];
const FRUIT = [
  ['#e02828', '#f87070'], ['#f88818', '#f8c060'], ['#f8e030', '#f8f8a0'],
  ['#40a830', '#90e070'], ['#8030a0', '#c070e0'], ['#2c7c24', '#58b048'],
];

// ---- floor & walls -----------------------------------------------------------

function floor(g) {
  // Supermarket lino: a 2x2 checker in every tile.
  g.px(0, 0, 16, 16, P.floorA);
  g.px(0, 0, 8, 8, P.floorB);
  g.px(8, 8, 8, 8, P.floorB);
  speckle(g, P.floorDot, 3, 0);
}

function wall(g) {
  g.px(0, 0, 16, 16, P.wall);
  for (let y = 0; y < 16; y += 4) {
    g.px(0, y, 16, 1, P.wallDark);
    const off = (y / 4) % 2 ? 4 : 12;
    g.px(off, y, 1, 4, P.wallDark);
  }
  g.px(0, 1, 16, 1, P.wallLight);
  // A dark trim where the wall meets the floor.
  if ('.jrE'.includes(g.near(0, 1))) g.px(0, 14, 16, 2, P.trim);
  if ('.jr'.includes(g.near(0, -1))) g.px(0, 0, 16, 2, P.trim);
}

function camera(g) {
  wall(g);
  g.px(5, 4, 6, 5, P.black);
  g.px(6, 5, 4, 3, P.steelDark);
  g.px(7, 6, 2, 2, P.glassDark);
  g.px(7, 9, 2, 3, P.black); // mount
}

function closet(g) {
  g.px(0, 0, 16, 16, P.concrete);
  speckle(g, P.concreteDark, 6, 0);
  if (g.near(1, 0) !== 'j') g.px(15, 0, 1, 16, P.hazard);
  if (g.near(0, 1) !== 'j') g.px(0, 15, 16, 1, P.hazard);
  if (g.near(-1, 0) === 'j' && g.near(0, -1) === 'j') { // drain
    g.px(4, 4, 6, 6, P.concreteDark);
    for (let i = 5; i < 9; i += 2) g.px(i, 5, 1, 4, P.black);
  }
}

function corral(g) {
  floor(g);
  // Yellow hatching on the corral's outer edge.
  const edges = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => g.near(dx, dy) !== 'r');
  for (let i = 0; i < 16; i += 4) {
    if (edges[0]) g.px(i, 0, 2, 2, P.hazard);
    if (edges[1]) g.px(14, i, 2, 2, P.hazard);
    if (edges[2]) g.px(i, 14, 2, 2, P.hazard);
    if (edges[3]) g.px(0, i, 2, 2, P.hazard);
  }
}

function door(g) {
  g.px(0, 0, 16, 16, P.mat);
  for (let y = 2; y < 16; y += 3) g.px(1, y, 14, 1, P.trim);
  g.px(0, 0, 16, 3, P.glassDark); // sliding glass in the wall line
  g.px(g.near(-1, 0) === 'E' ? 0 : 1, 0, 15, 1, P.glass);
}

// ---- fixtures ------------------------------------------------------------------

function shelf(g) {
  g.px(0, 0, 16, 16, P.steelDark);
  g.px(7, 0, 2, 16, P.steel); // spine between the two faces
  // Products facing each aisle: stacks of coloured boxes and cans.
  for (const x0 of [1, 9]) {
    for (let y = 1; y < 16; y += 5) {
      const color = PRODUCTS[Math.floor(g.rnd(x0 * 7 + y) * PRODUCTS.length)];
      g.px(x0, y, 6, 4, color);
      g.px(x0, y, 6, 1, P.white);
      g.px(x0 + (g.rnd(y + x0) < 0.5 ? 2 : 4), y + 1, 1, 3, P.black);
    }
  }
  if (g.near(0, -1) !== 'S') g.px(0, 0, 16, 1, P.steelLight);
  if (g.near(0, 1) !== 'S') g.px(0, 15, 16, 1, P.black);
}

function crate(g, inset) {
  g.px(inset, inset, 16 - 2 * inset, 16 - 2 * inset, P.woodDark);
  g.px(inset + 1, inset + 1, 14 - 2 * inset, 14 - 2 * inset, P.wood);
  const [dark, light] = FRUIT[Math.floor(g.rnd(1) * FRUIT.length)];
  for (let i = 0; i < 9; i++) { // a heap of round fruit
    const x = inset + 2 + Math.floor(g.rnd(10 + i) * (10 - 2 * inset));
    const y = inset + 2 + Math.floor(g.rnd(30 + i) * (10 - 2 * inset));
    g.px(x, y, 3, 3, dark);
    g.px(x, y, 1, 1, light);
  }
}

const produceBin = (g) => { floor(g); crate(g, 0); g.px(0, 15, 16, 1, P.woodDark); };
const produceIsland = (g) => { floor(g); crate(g, 1); };

function deliKitchen(g) {
  g.px(0, 0, 16, 16, P.steel);
  g.px(0, 0, 16, 2, P.steelDark);
  // Hanging salami and cheese wheels.
  const salami = g.rnd(1) < 0.5;
  if (salami) for (const x of [3, 8, 12]) { g.px(x, 2, 1, 2, P.black); g.px(x - 1, 4, 3, 7, P.salami); g.px(x, 5, 1, 1, P.white); }
  else { g.px(2, 6, 6, 6, P.cheese); g.px(9, 7, 5, 5, P.cheese); g.px(4, 8, 1, 1, P.woodDark); }
  g.px(0, 13, 16, 3, P.steelLight);
}

function deliCase(g) {
  g.px(0, 0, 16, 16, P.steelDark);
  g.px(0, 1, 16, 9, P.glass);
  g.px(0, 1, 16, 1, P.white);
  for (let i = 0; i < 3; i++) { // cuts of meat behind the glass
    const x = 1 + i * 5;
    g.px(x, 4, 4, 4, g.rnd(i) < 0.5 ? P.meat : P.cheese);
    g.px(x, 4, 4, 1, g.rnd(i) < 0.5 ? P.meatDark : P.woodLight);
  }
  g.px(0, 10, 16, 6, P.steel);
  g.px(0, 15, 16, 1, P.black);
}

function breadRack(g) {
  floor(g);
  g.px(2, 0, 14, 16, P.woodDark);
  for (let y = 1; y < 16; y += 5) {
    g.px(3, y, 13, 4, P.wood);
    const long = g.rnd(y) < 0.4;
    if (long) { g.px(4, y + 1, 11, 2, P.bread); g.px(5, y + 1, 9, 1, P.breadLight); }
    else for (const x of [4, 9]) { g.px(x, y, 4, 3, P.bread); g.px(x + 1, y, 2, 1, P.breadLight); }
  }
}

function bakeryDisplay(g) {
  floor(g);
  g.px(1, 1, 14, 14, P.steelDark);
  g.px(2, 2, 12, 12, P.glass);
  if (g.rnd(1) < 0.5) { // a cake
    g.px(4, 4, 8, 8, P.cake);
    g.px(5, 5, 6, 6, P.icing);
    g.px(7, 7, 2, 2, P.red);
  } else { // croissants
    for (const [x, y] of [[3, 4], [8, 4], [5, 9]]) { g.px(x, y, 5, 3, P.breadLight); g.px(x + 1, y + 1, 3, 1, P.bread); }
  }
}

function oven(g) {
  g.px(0, 0, 16, 16, P.steelDark);
  g.px(1, 1, 14, 14, P.steel);
  g.px(3, 4, 10, 6, P.black);
  g.px(4, 5, 8, 4, P.ovenGlow);
  g.px(3, 12, 10, 1, P.steelLight); // handle
}

function register(g) {
  floor(g);
  g.px(2, 0, 12, 16, P.trim);
  g.px(3, 2, 10, 8, P.steelDark);
  g.px(4, 3, 8, 4, P.screen);
  g.px(4, 8, 8, 1, P.black);
  g.px(3, 11, 10, 4, P.steel); // cash drawer
}

function belt(g) {
  floor(g);
  g.px(2, 0, 12, 16, P.steelDark);
  g.px(4, 0, 8, 16, P.belt);
  for (let y = 1; y < 16; y += 4) g.px(4, y, 8, 1, P.beltLine);
  g.px(2, 15, 12, 1, P.black);
}

/** Tile character -> drawer. Must cover every key in store.js LEGEND. */
export const DRAWERS = {
  '#': wall, c: camera, E: door, '.': floor, j: closet, r: corral,
  d: deliKitchen, D: deliCase, p: produceBin, q: produceIsland,
  B: breadRack, b: bakeryDisplay, O: oven, S: shelf, $: register, C: belt,
};

// ---- signs ----------------------------------------------------------------------

function sign(ctx, text, cx, y) {
  const w = textWidth(text) + 4;
  const x = Math.round(cx - w / 2);
  ctx.fillStyle = P.black;
  ctx.fillRect(x - 1, y - 1, w + 2, 9);
  ctx.fillStyle = P.sign;
  ctx.fillRect(x, y, w, 7);
  drawText(ctx, text, x + 2, y + 1, P.signText);
}

/** Pixel centre of the run of `ch` tiles in row `y`. */
function runCenter(ch, y) {
  return ((MAP[y].indexOf(ch) + MAP[y].lastIndexOf(ch) + 1) / 2) * TILE;
}

function drawSigns(ctx) {
  sign(ctx, 'DELI', runCenter('d', 1), 1 * TILE + 3);
  sign(ctx, 'PRODUCE', runCenter('q', 7), 7 * TILE + 4);
  sign(ctx, 'BAKERY', runCenter('b', 7), 7 * TILE + 4);
  sign(ctx, 'CARTS', runCenter('r', 23), 24 * TILE + 4);
  // Aisle numbers hang over the top of each aisle.
  const shelfRow = MAP.findIndex((row) => row.includes('S'));
  const xs = [...MAP[shelfRow]].flatMap((ch, x) => (ch === 'S' ? [x] : []));
  for (let n = 1; n <= AISLE_COUNT; n++) sign(ctx, String(n), ((xs[n - 1] + xs[n] + 1) / 2) * TILE, (shelfRow - 1) * TILE + 4);
  // Checkout lane numbers on the registers.
  let lane = 0;
  MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '$') drawText(ctx, String(++lane), x * TILE + 7, y * TILE - 6, P.trim); }));
}

/** Paint the whole store (tiles, then signs) onto a 2D context sized WIDTH x HEIGHT. */
export function drawStore(ctx) {
  MAP.forEach((row, ty) => [...row].forEach((ch, tx) => {
    DRAWERS[ch](tilePainter(ctx, tx, ty, { tile: TILE, near: charAt }));
  }));
  drawSigns(ctx);
}
