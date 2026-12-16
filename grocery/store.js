/**
 * The grocery store: one room drawn as an ASCII tile grid, plus lookups for
 * who can walk where, which department a tile is in, and where customers shop.
 */
export const TILE = 16;

export const MAP = [
  '##c##############################c##',
  '#jj.....dddddddddddddddddddd....OOO#',
  '#jj.....DDDDDDDDDDDDDDDDDDDD.....OO#',
  '#..................................#',
  '#..................................#',
  '#p................................B#',
  '#p......S..S..S..S..S..S..S.......B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p..qq..S..S..S..S..S..S..S...bb..B#',
  '#p......S..S..S..S..S..S..S.......B#',
  '#p................................B#',
  '#..................................#',
  '#..................................#',
  '#.......$...$...$...$..............#',
  '#.......C...C...C...C..............#',
  '#..................................#',
  '#.........................rrrr.....#',
  '#.........................rrrr.....#',
  '#.........................rrrr.....#',
  '##c##############EE##############c##',
];

export const LEGEND = {
  '#': 'wall', c: 'wall with security camera', E: 'entrance door',
  '.': 'floor', j: 'janitor closet', r: 'cart corral',
  d: 'deli kitchen', D: 'deli case',
  p: 'produce wall bins', q: 'produce island',
  B: 'bread racks', b: 'bakery display', O: 'ovens',
  S: 'shelves', $: 'register', C: 'checkout belt',
};

export const COLS = MAP[0].length;
export const ROWS = MAP.length;
export const WIDTH = COLS * TILE;
export const HEIGHT = ROWS * TILE;

/** Tile character at (x, y); outside the map is wall. */
export function charAt(x, y) {
  return MAP[y]?.[x] ?? '#';
}

/** Customers walk the shop floor, the corral and the doors, but not the closet. */
export const isCustomerFloor = (x, y) => '.rE'.includes(charAt(x, y));

/** The clerk walks the shop floor, the corral and the closet, but never leaves. */
export const isPlayerFloor = (x, y) => '.rj'.includes(charAt(x, y));

export const isCorral = (x, y) => charAt(x, y) === 'r';

// Aisles: the floor between neighbouring shelves on the rows that have shelves.
const SHELF_ROW = MAP.findIndex((row) => row.includes('S'));
const SHELF_LAST_ROW = MAP.findLastIndex((row) => row.includes('S'));
const SHELF_XS = [...MAP[SHELF_ROW]].flatMap((ch, x) => (ch === 'S' ? [x] : []));
export const AISLE_COUNT = SHELF_XS.length - 1;

/** Name of the area a tile is in, for messages: 'DELI', 'AISLE 3', 'FRONT', ... */
export function zoneAt(x, y) {
  if (charAt(x, y) === 'j') return 'CLOSET';
  if (y < SHELF_ROW) return 'DELI';
  if (y > SHELF_LAST_ROW) return 'FRONT';
  if (x < SHELF_XS[0]) return 'PRODUCE';
  if (x > SHELF_XS.at(-1)) return 'BAKERY';
  const aisle = SHELF_XS.findIndex((sx) => x < sx);
  return aisle > 0 ? `AISLE ${aisle}` : 'SHELVES';
}

const cells = (test) => MAP.flatMap((row, y) => [...row].flatMap((ch, x) => (test(ch, x, y) ? [[x, y]] : [])));
const STOCKED = new Set(['S', 'D', 'p', 'q', 'B', 'b']);
const touches = (x, y, set) => [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => set.has(charAt(x + dx, y + dy)));

/** Floor tiles where a customer can take something off a shelf, bin, rack or counter. */
export const SHOP_SPOTS = cells((ch, x, y) => ch === '.' && touches(x, y, STOCKED));

/** Where a customer stands to pay: just right of each register. */
export const CHECKOUT_SPOTS = cells((ch) => ch === '$').map(([x, y]) => [x + 1, y]);

export const DOORS = cells((ch) => ch === 'E');

/** Where the mop bucket starts. */
export const BUCKET_HOME = cells((ch) => ch === 'j')[0];

/** The clerk's starting position, in pixels (centre). */
export const PLAYER_START = { x: 17 * TILE + TILE / 2, y: 23 * TILE + TILE / 2 };
