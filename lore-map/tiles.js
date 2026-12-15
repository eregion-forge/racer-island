/**
 * Procedural 16x16 pixel-art tiles, drawn with fillRect onto a 2D canvas.
 *
 * Every tile drawer receives a painter `g` scoped to one tile:
 *   g.px(x, y, w, h, color)  fill a rect in tile-local pixels (0..15)
 *   g.rnd(i)                 stable pseudo-random number in [0, 1) for this tile
 *   g.near(dx, dy)           character of a neighbouring tile
 *   g.frame                  animation frame (only matters for ANIMATED tiles)
 */
import { MAP, TILE, WATER, charAt } from './map.js';

/** A small fixed palette, in the spirit of 8-bit consoles. */
export const PALETTE = {
  water: '#2c5cdc', wave: '#7cacfc', foam: '#e8f0fc',
  sand: '#f8d898', sandDot: '#d8b068',
  grass: '#48a838', grassDark: '#2c7c24', grassLight: '#78d058',
  leaf: '#207818', leafLight: '#40a830', leafDark: '#0c4c10', trunk: '#7c4818',
  rock: '#a0a0a8', rockLight: '#d8d8e0', rockDark: '#58585c',
  dirt: '#c89050', dirtDark: '#9c6830', dirtLight: '#e0b070',
  asphalt: '#4c4c54', asphaltDot: '#3c3c44', kerb: '#d83020',
  junk: '#8c6c40', junkDark: '#6c5030', scrap: '#909098', scrapLight: '#d0d0d8', rust: '#b05020',
  wood: '#a86c30', woodDark: '#704418',
  wall: '#f0e0c0', wallShade: '#c8b090', roof: '#c83828', roofDark: '#882018',
  window: '#58b8f8', door: '#583010',
  white: '#f8f8f8', black: '#181818', gold: '#f8d030', pink: '#f878b8', mint: '#78e0b0',
  lake: '#3898c8', lakeWave: '#90d8f0',
  palm: '#28a040', palmDark: '#187028', palmTrunk: '#a07040',
  fence: '#a08c68', fencePost: '#5c4c38', tyre: '#242424', tyreTread: '#4c4c4c',
  // Science island: cool, clean, high-tech.
  concrete: '#d8dce4', concreteLine: '#b4bac8', seawall: '#5c6478',
  glass: '#1c3c6c', glassLight: '#58d8f8', steel: '#8890a0', navy: '#141c34', neon: '#3cf0f8',
};
const P = PALETTE;

/** Deterministic hash of (x, y, salt) -> [0, 1). Keeps tile detail stable between redraws. */
function hash(x, y, salt) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function painter(ctx, tx, ty, frame) {
  const ox = tx * TILE;
  const oy = ty * TILE;
  return {
    frame,
    px(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, w, h);
    },
    rnd: (i) => hash(tx, ty, i),
    near: (dx, dy) => charAt(tx + dx, ty + dy),
  };
}

// ---- drawing helpers -------------------------------------------------------

/** Fill horizontal spans: rows[i] = [x0, x1] (inclusive) at y = top + i. */
function spans(g, top, rows, color) {
  rows.forEach(([x0, x1], i) => g.px(x0, top + i, x1 - x0 + 1, 1, color));
}

/** Scatter `count` w x h dots of `color` at stable random spots. */
function speckle(g, color, count, salt, w = 1, h = 1) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(g.rnd(salt + i * 2) * (17 - w));
    const y = Math.floor(g.rnd(salt + i * 2 + 1) * (17 - h));
    g.px(x, y, w, h, color);
  }
}

const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // up, down, left, right

// ---- ground ----------------------------------------------------------------

/** Floating tiles sit on the sea: no foam between them and the water. */
const AFLOAT = new Set(['H', 'K', 'Y']);

function waves(g, base, wave, isShore) {
  g.px(0, 0, 16, 16, base);
  const flip = g.frame % 2;
  for (let i = 0; i < 2; i++) {
    const x = Math.floor(g.rnd(i) * 11) + flip;
    const y = 3 + Math.floor(g.rnd(i + 10) * 10);
    g.px(x, y + flip, 2, 1, wave);
    g.px(x + 2, y + 1 - flip, 2, 1, wave);
  }
  // Foam where the water meets the shore.
  const [up, down, left, right] = DIRS.map(([dx, dy]) => isShore(g.near(dx, dy)));
  for (let k = flip; k < 16; k += 2) {
    if (up) g.px(k, 1, 1, 1, P.foam);
    if (down) g.px(k, 14, 1, 1, P.foam);
    if (left) g.px(1, k, 1, 1, P.foam);
    if (right) g.px(14, k, 1, 1, P.foam);
  }
  if (up) g.px(0, 0, 16, 1, P.foam);
  if (down) g.px(0, 15, 16, 1, P.foam);
  if (left) g.px(0, 0, 1, 16, P.foam);
  if (right) g.px(15, 0, 1, 16, P.foam);
}

function water(g) {
  waves(g, P.water, P.wave, (c) => !WATER.has(c) && !AFLOAT.has(c));
}

function lake(g) {
  waves(g, P.lake, P.lakeWave, (c) => c !== 'w');
}

function sand(g) {
  g.px(0, 0, 16, 16, P.sand);
  speckle(g, P.sandDot, 5, 0);
}

function grass(g) {
  g.px(0, 0, 16, 16, P.grass);
  speckle(g, P.grassDark, 4, 0, 1, 2);
  speckle(g, P.grassLight, 2, 20);
}

function flowers(g) {
  grass(g);
  for (let i = 0; i < 4; i++) {
    const x = 2 + Math.floor(g.rnd(40 + i) * 12);
    const y = 2 + Math.floor(g.rnd(50 + i) * 12);
    const petal = g.rnd(60 + i) < 0.5 ? P.kerb : P.white;
    g.px(x, y - 1, 1, 1, petal);
    g.px(x - 1, y, 3, 1, petal);
    g.px(x, y + 1, 1, 1, petal);
    g.px(x, y, 1, 1, P.gold);
  }
}

function palm(g) {
  sand(g);
  g.px(6, 14, 6, 1, P.sandDot); // shadow
  g.px(8, 9, 2, 6, P.palmTrunk); // curved trunk
  g.px(7, 6, 2, 4, P.palmTrunk);
  for (const y of [8, 10, 12]) g.px(8, y, 2, 1, P.trunk);
  g.px(2, 4, 5, 1, P.palm); g.px(1, 5, 2, 2, P.palm);  // fronds
  g.px(9, 4, 5, 1, P.palm); g.px(13, 5, 2, 2, P.palm);
  g.px(5, 2, 6, 2, P.palm); g.px(6, 1, 4, 1, P.palmDark);
  g.px(4, 5, 2, 2, P.palmDark); g.px(10, 5, 2, 2, P.palmDark);
  g.px(7, 5, 1, 1, P.trunk); g.px(9, 5, 1, 1, P.trunk); // coconuts
}

function umbrella(g) {
  sand(g);
  g.px(2, 9, 4, 6, P.window); // towel
  g.px(2, 11, 4, 1, P.white);
  g.px(9, 7, 1, 7, P.trunk); // pole
  g.px(7, 13, 6, 1, P.sandDot);
  spans(g, 2, [[7, 11], [5, 13], [4, 14], [4, 14]], P.kerb);
  g.px(6, 3, 2, 3, P.white);
  g.px(11, 3, 2, 3, P.white);
}

function dock(g) {
  water(g);
  g.px(0, 4, 16, 8, P.wood);
  for (let x = 2; x < 16; x += 3) g.px(x, 4, 1, 8, P.woodDark);
  g.px(0, 3, 2, 2, P.fencePost); g.px(8, 3, 2, 2, P.fencePost);
  g.px(0, 11, 2, 2, P.fencePost); g.px(8, 11, 2, 2, P.fencePost);
}

function boat(g) {
  water(g);
  const b = g.frame % 2; // bob on the swell
  spans(g, 5 + b, [[4, 11], [3, 12], [3, 12], [4, 11], [5, 10]], P.woodDark);
  spans(g, 6 + b, [[5, 10], [4, 11], [5, 10]], P.wood);
  g.px(7, 6 + b, 2, 3, P.woodDark); // seat
  g.px(0, 2, 4, 1, P.fence); // mooring line to the dock
  g.px(3, 3, 1, 3, P.fence);
}

function tree(g) {
  grass(g);
  g.px(5, 14, 7, 1, P.grassDark);
  spans(g, 1, [[5, 10], [3, 12], [2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [3, 12], [5, 10]], P.leaf);
  spans(g, 9, [[3, 12], [5, 10]], P.leafDark);
  spans(g, 3, [[4, 6], [3, 5]], P.leafLight);
  g.px(9, 4, 2, 1, P.leafLight);
  g.px(7, 11, 2, 4, P.trunk);
}

function rock(g) {
  grass(g);
  g.px(4, 12, 10, 1, P.grassDark);
  spans(g, 4, [[6, 9], [4, 11], [3, 12], [2, 13], [2, 13], [2, 13], [3, 12], [4, 11]], P.rock);
  spans(g, 10, [[3, 12], [4, 11]], P.rockDark);
  spans(g, 5, [[5, 7], [4, 6]], P.rockLight);
}

function overlook(g) {
  rock(g);
  g.px(3, 5, 10, 6, P.wood);
  g.px(3, 7, 10, 1, P.woodDark);
  g.px(3, 9, 10, 1, P.woodDark);
  g.px(3, 4, 10, 1, P.white); // railing
  g.px(3, 4, 1, 3, P.white);
  g.px(12, 4, 1, 3, P.white);
  g.px(6, 6, 4, 1, P.black); // coin-op viewer
  g.px(7, 7, 2, 2, P.black);
}

function road(g) {
  g.px(0, 0, 16, 16, P.dirt);
  speckle(g, P.dirtDark, 6, 0);
  speckle(g, P.dirtLight, 3, 30);
}

// ---- race track --------------------------------------------------------------

const isTrack = (c) => c === '#' || c === 'S';

function track(g) {
  g.px(0, 0, 16, 16, P.asphalt);
  speckle(g, P.asphaltDot, 8, 0);
  // Red/white kerbs on every edge that leaves the track.
  const [up, down, left, right] = DIRS.map(([dx, dy]) => !isTrack(g.near(dx, dy)));
  for (let k = 0; k < 4; k++) {
    const c = k % 2 ? P.white : P.kerb;
    if (up) g.px(k * 4, 0, 4, 2, c);
    if (down) g.px(k * 4, 14, 4, 2, c);
    if (left) g.px(0, k * 4, 2, 4, c);
    if (right) g.px(14, k * 4, 2, 4, c);
  }
}

function startLine(g) {
  track(g);
  for (let y = 2; y < 14; y += 2) {
    for (let x = 6; x < 10; x += 2) {
      g.px(x, y, 2, 2, ((x + y) / 2) % 2 ? P.black : P.white);
    }
  }
}

function grandstand(g) {
  const crowd = [P.kerb, P.gold, P.window, P.white, P.pink, P.mint];
  g.px(0, 0, 16, 16, P.scrap);
  g.px(0, 0, 16, 3, P.kerb);
  g.px(0, 3, 16, 1, P.white);
  for (const y of [5, 8, 11]) {
    g.px(0, y + 2, 16, 1, P.rockDark);
    for (let x = 1; x < 15; x += 2) {
      if (g.rnd(x * 7 + y) < 0.75) g.px(x, y, 1, 2, crowd[Math.floor(g.rnd(x * 13 + y) * crowd.length)]);
    }
  }
  g.px(0, 14, 16, 2, P.rockDark);
}

// ---- junk yard -----------------------------------------------------------------

const JUNK = new Set([':', 'j', 'o', 'c', 'b']);

function junkGround(g) {
  g.px(0, 0, 16, 16, P.junk);
  speckle(g, P.junkDark, 8, 0);
  speckle(g, P.scrap, 3, 40);
}

/**
 * A weathered wooden fence along every edge of the lot, with gaps, missing
 * posts and fallen boards. Left open where a road meets the lot (the gate).
 */
function brokenFence(g) {
  const open = (c) => !JUNK.has(c) && c !== '=';
  const [up, down, left, right] = DIRS.map(([dx, dy]) => open(g.near(dx, dy)));
  for (let k = 0; k < 4; k++) {
    const a = k * 4;
    const sides = [[up, 0], [down, 1], [left, 2], [right, 3]];
    for (const [on, side] of sides) {
      if (!on) continue;
      const broken = g.rnd(100 + side * 10 + k) < 0.3;
      const postGone = g.rnd(140 + side * 10 + k) < 0.15;
      if (side < 2) { // horizontal run
        const y = side === 0 ? 0 : 12;
        if (!broken) { g.px(a, y + 1, 4, 1, P.fence); g.px(a, y + 3, 4, 1, P.fence); }
        else if (g.rnd(180 + side * 10 + k) < 0.6) g.px(a + 1, side === 0 ? 5 : 10, 3, 1, P.fence); // fallen board
        if (!postGone) g.px(a, y, 1, 4, P.fencePost);
      } else { // vertical run
        const x = side === 2 ? 0 : 13;
        if (!broken) { g.px(x + 1, a, 1, 4, P.fence); }
        else if (g.rnd(180 + side * 10 + k) < 0.6) g.px(side === 2 ? 4 : 10, a + 1, 1, 3, P.fence);
        if (!postGone) g.px(x, a, 3, 2, P.fencePost);
      }
    }
  }
}

/** Wrap a pile drawer: ground first, pile on top, fence over everything. */
const junkTile = (pile) => (g) => {
  junkGround(g);
  pile(g);
  brokenFence(g);
};

function scrapHeap(g) {
  spans(g, 5, [[6, 9], [4, 11], [3, 12], [2, 13], [1, 14], [1, 14], [1, 14], [2, 13]], P.scrap);
  for (let i = 0; i < 8; i++) {
    const x = 3 + Math.floor(g.rnd(70 + i) * 10);
    const y = 7 + Math.floor(g.rnd(80 + i) * 5);
    g.px(x, y, 2, 1, g.rnd(90 + i) < 0.5 ? P.rust : P.rockDark);
  }
  g.px(6, 6, 3, 1, P.scrapLight);
  g.px(9, 9, 3, 1, P.scrapLight);
}

function tyreStacks(g) {
  for (const [i, x] of [1, 6, 10].entries()) {
    const height = 3 + Math.floor(g.rnd(200 + i) * 4);
    g.px(x, 15, 5, 1, P.junkDark); // shadow
    for (let t = 0; t < height; t++) {
      const y = 13 - t * 2;
      g.px(x, y, 5, 2, P.tyre);
      g.px(x + 1, y, 3, 1, P.tyreTread);
      g.px(x, y, 1, 1, P.junk); // rounded shoulders separate each tyre
      g.px(x + 4, y, 1, 1, P.junk);
    }
  }
}

function carStack(g) {
  const colors = [P.kerb, P.water, P.gold, P.grassDark, P.scrap, P.pink];
  const count = 3 + Math.floor(g.rnd(300) * 2);
  g.px(1, 15, 14, 1, P.junkDark); // shadow
  for (let i = 0; i < count; i++) {
    const x = 1 + Math.floor(g.rnd(310 + i) * 3);
    const y = 12 - i * 3;
    const body = colors[Math.floor(g.rnd(320 + i) * colors.length)];
    g.px(x, y, 12, 1, P.black); // crushed roofline
    g.px(x, y + 1, 12, 2, body);
    g.px(x + 2, y + 1, 3, 1, '#3c4c5c'); // windows
    g.px(x + 7, y + 1, 3, 1, '#3c4c5c');
    g.px(x + 1 + Math.floor(g.rnd(330 + i) * 9), y + 2, 2, 1, P.rust);
  }
}

function oilDrums(g) {
  const colors = [P.rust, '#3c5c9c', '#d8a828', '#4c7c3c'];
  const standing = [[2, 7], [6, 8], [10, 6], [4, 2]];
  standing.forEach(([x, y], i) => {
    const c = colors[Math.floor(g.rnd(400 + i) * colors.length)];
    g.px(x, y, 3, 5, c);
    g.px(x, y, 3, 1, P.scrapLight);
    g.px(x, y + 2, 3, 1, P.junkDark);
    g.px(x + 1, y + 5, 3, 1, P.junkDark); // shadow
  });
  g.px(8, 12, 5, 3, colors[0]); // one tipped over...
  g.px(9, 12, 1, 3, P.junkDark);
  g.px(11, 12, 1, 3, P.junkDark);
  g.px(13, 13, 2, 2, P.black); // ...and leaking
}

// ---- buildings -------------------------------------------------------------------

function window2(g, x, y) {
  g.px(x, y, 2, 2, P.window);
  g.px(x, y, 1, 1, P.white);
}

/** Grass plot, drop shadow, flat roof and front wall: the base of every shop. */
function shop(g, roof, roofEdge, wall) {
  grass(g);
  g.px(3, 15, 12, 1, P.grassDark);
  g.px(14, 4, 1, 12, P.grassDark);
  g.px(1, 2, 13, 5, roof);
  g.px(1, 6, 13, 1, roofEdge);
  g.px(2, 7, 11, 7, wall);
  g.px(2, 14, 11, 1, P.wallShade);
}

function house(g) {
  grass(g);
  g.px(3, 15, 11, 1, P.grassDark);
  spans(g, 1, [[7, 8], [6, 9], [5, 10], [4, 11], [3, 12], [2, 13], [1, 14]], P.roof);
  g.px(1, 7, 14, 1, P.roofDark);
  g.px(3, 8, 10, 6, P.wall);
  g.px(3, 14, 10, 1, P.wallShade);
  g.px(7, 10, 2, 4, P.door);
  window2(g, 4, 9);
  window2(g, 10, 9);
}

function grocery(g) {
  shop(g, '#d8d8d0', '#909088', P.wall);
  g.px(4, 3, 7, 2, P.grassDark); // sign
  for (let x = 2; x < 13; x++) g.px(x, 7, 1, 2, x % 2 ? P.grass : P.white); // awning
  g.px(3, 10, 4, 3, P.window);
  g.px(9, 10, 2, 4, P.door);
  g.px(3, 13, 2, 1, P.kerb); // produce crates
  g.px(5, 13, 2, 1, P.gold);
}

function garage(g) {
  shop(g, '#8c8c94', '#5c5c64', '#b0b0b8');
  for (let y = 3; y < 5; y++) {
    for (let x = 5; x < 10; x++) g.px(x, y, 1, 1, (x + y) % 2 ? P.black : P.white); // chequered flag
  }
  g.px(3, 8, 9, 6, '#d8d8e0'); // roll-up door
  for (let y = 9; y < 14; y += 2) g.px(3, y, 9, 1, '#9090a0');
}

function bank(g) {
  grass(g);
  g.px(3, 15, 12, 1, P.grassDark);
  spans(g, 1, [[7, 8], [5, 10], [3, 12], [1, 14]], '#e8e8f0');
  g.px(1, 5, 14, 1, '#a0a0b0');
  g.px(7, 2, 2, 2, P.gold); // coin
  g.px(2, 6, 12, 8, '#5c5c70');
  for (const x of [2, 5, 9, 12]) g.px(x, 6, 2, 8, P.white); // columns
  g.px(1, 14, 14, 1, '#a0a0b0'); // steps
}

function iceCream(g) {
  shop(g, P.pink, '#c04880', '#fff0e0');
  for (let x = 2; x < 14; x += 3) g.px(x, 2, 1, 4, P.white); // striped roof
  spans(g, 0, [[6, 9], [5, 10], [5, 10]], P.mint); // giant scoop...
  spans(g, 3, [[6, 9], [7, 8]], '#e0a050'); // ...on a cone
  window2(g, 4, 9);
  g.px(9, 10, 2, 4, P.door);
}

// ---- science island (modern, high-tech) ---------------------------------------

/** Clean concrete with a paving grid; a lit seawall wherever it meets the sea. */
function plaza(g) {
  g.px(0, 0, 16, 16, P.concrete);
  g.px(0, 7, 16, 1, P.concreteLine);
  g.px(7, 0, 1, 16, P.concreteLine);
  const [up, down, left, right] = DIRS.map(([dx, dy]) => g.near(dx, dy) === '~');
  for (let k = 3; k < 16; k += 8) {
    if (up) { g.px(0, 0, 16, 2, P.seawall); g.px(k, 0, 2, 1, P.neon); }
    if (down) { g.px(0, 14, 16, 2, P.seawall); g.px(k, 15, 2, 1, P.neon); }
    if (left) { g.px(0, 0, 2, 16, P.seawall); g.px(0, k, 1, 2, P.neon); }
    if (right) { g.px(14, 0, 2, 16, P.seawall); g.px(15, k, 1, 2, P.neon); }
  }
}

function bridge(g) {
  water(g);
  g.px(3, 0, 10, 16, P.concrete);
  g.px(2, 0, 1, 16, P.white);
  g.px(13, 0, 1, 16, P.white);
  for (let y = 1; y < 16; y += 4) g.px(7, y, 2, 2, P.white); // lane dashes
  // Chasing guide lights.
  for (let y = (g.frame % 2) * 4; y < 16; y += 8) {
    g.px(2, y, 1, 2, P.neon);
    g.px(13, y, 1, 2, P.neon);
  }
}

function observatory(g) {
  plaza(g);
  g.px(3, 15, 11, 1, P.concreteLine);
  g.px(3, 10, 10, 5, P.white); // base
  g.px(3, 11, 10, 2, P.glass); // glass band
  for (let x = 4; x < 13; x += 2) g.px(x, 11, 1, 1, P.glassLight);
  g.px(7, 13, 2, 2, P.neon); // lit doorway
  spans(g, 2, [[6, 9], [4, 11], [3, 12], [3, 12], [2, 13], [2, 13], [2, 13], [2, 13]], '#f0f4fc');
  g.px(5, 4, 1, 6, P.concreteLine); // dome panels
  g.px(10, 4, 1, 6, P.concreteLine);
  g.px(7, 2, 2, 8, P.navy); // open slit
  g.px(7, 4, 2, 1, P.neon); // telescope glint
}

/** Glass-walled block; some are towers, some low wings. */
function laboratory(g) {
  plaza(g);
  const top = g.rnd(500) < 0.5 ? 1 : 4;
  g.px(3, 15, 12, 1, P.concreteLine); // shadow
  g.px(2, top, 12, 15 - top, P.glass);
  for (let y = top + 3; y < 13; y += 2) {
    for (let x = 3; x < 13; x += 2) g.px(x, y, 1, 1, g.rnd(510 + x * 16 + y) < 0.7 ? P.glassLight : P.navy);
  }
  g.px(1, top, 14, 2, P.white); // roof slab
  g.px(1, top + 2, 14, 1, P.steel);
  g.px(2, 14, 12, 1, P.steel);
  g.px(7, 12, 2, 2, P.neon); // entrance
}

function antenna(g) {
  plaza(g);
  g.px(5, 14, 6, 1, P.concreteLine);
  g.px(7, 3, 2, 12, P.steel); // lattice mast
  for (let y = 4; y < 14; y += 3) g.px(6, y, 4, 1, P.steel);
  spans(g, 5, [[10, 13], [11, 13], [12, 13]], P.white); // dish
  g.px(9, 6, 1, 1, P.steel);
  g.px(7, 1, 2, 2, g.frame % 2 ? '#ff3030' : '#601818'); // blinking beacon
}

function solarPanels(g) {
  plaza(g);
  for (const y of [1, 6, 11]) {
    g.px(1, y, 14, 4, '#1c2c5c');
    g.px(1, y, 14, 1, '#7cacf8');
    for (let x = 4; x < 15; x += 3) g.px(x, y + 1, 1, 3, '#5c8cd8');
  }
}

function helipad(g) {
  plaza(g);
  spans(g, 1, [[5, 10], [3, 12], [2, 13], [2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [2, 13], [3, 12], [5, 10]], '#3c4458');
  g.px(5, 4, 2, 8, P.white);
  g.px(9, 4, 2, 8, P.white);
  g.px(7, 7, 2, 2, P.white);
  for (const [x, y] of [[7, 1], [7, 14], [1, 7], [14, 7]]) g.px(x, y, 2, 1, P.neon);
}

/** Tile character -> drawer. Must cover every key in map.js LEGEND. */
export const DRAWERS = {
  '~': water, w: lake, ',': sand, '.': grass, T: tree, '^': rock, f: flowers, V: overlook,
  '=': road, '#': track, S: startLine, g: grandstand,
  P: palm, U: umbrella, K: dock, Y: boat,
  ':': junkTile(() => {}), j: junkTile(scrapHeap), o: junkTile(tyreStacks), c: junkTile(carStack), b: junkTile(oilDrums),
  h: house, G: grocery, R: garage, B: bank, I: iceCream,
  H: bridge, p: plaza, O: observatory, L: laboratory, D: antenna, Z: solarPanels, Q: helipad,
};

/** Tiles redrawn every animation frame. */
const ANIMATED = new Set(['~', 'w', 'H', 'K', 'Y', 'D']);

function drawTiles(ctx, frame, only) {
  MAP.forEach((row, ty) => [...row].forEach((ch, tx) => {
    if (!only || only.has(ch)) DRAWERS[ch](painter(ctx, tx, ty, frame));
  }));
}

/** Draw the whole map onto a 2D context sized WIDTH x HEIGHT. */
export function drawMap(ctx, frame = 0) {
  drawTiles(ctx, frame);
}

/** Redraw only the animated tiles (water, floating things, beacons) for the given frame. */
export function drawAnimatedTiles(ctx, frame) {
  drawTiles(ctx, frame, ANIMATED);
}
