/**
 * The island, as a grid of one-character tiles.
 *
 * Edit the ASCII below to reshape the world; every row must be COLS wide and
 * use only characters from LEGEND (the tests enforce both).
 */

export const TILE = 16; // tile size in pixels

/** Tile character -> description. Drawing lives in tiles.js. */
export const LEGEND = {
  // nature
  '~': 'sea',
  'w': 'lake',
  ',': 'sand',
  '.': 'grass',
  'T': 'tree',
  '^': 'rock',
  'f': 'flowers',
  'V': 'scenic overlook',
  '=': 'dirt road',
  '#': 'race track',
  'S': 'start/finish line',
  'g': 'grandstand',
  // beach
  'P': 'palm tree',
  'U': 'beach umbrella',
  'K': 'dock',
  'Y': 'moored boat',
  // junk yard (fenced: its outer edge gets a broken fence automatically)
  ':': 'junk yard ground',
  'j': 'scrap heap',
  'o': 'tyre stacks',
  'c': 'stacked car wrecks',
  'b': 'oil drums',
  // town and village
  'h': 'house',
  'G': 'grocery',
  'R': 'garage',
  'B': 'bank',
  'I': 'ice cream shop',
  // science island (modern)
  'H': 'bridge',
  'p': 'plaza',
  'O': 'observatory',
  'L': 'laboratory building',
  'D': 'antenna mast',
  'Z': 'solar panels',
  'Q': 'helipad',
};

/** Tiles that are open water. Docks, boats and bridges float on water but are not water. */
export const WATER = new Set(['~', 'w']);

// prettier-ignore
export const MAP = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~,,,,,,,,,,,,,,,,,,,,,,,,,,~~~',
  '~~~~~,,:::::::TT^V^TT...gggggggg..~~',
  '~~~~,P,:cc:oj:T.ff..T=.####S#####.,~',
  '~~~~,,Ujj:b::oTf..f.T=.#..T.....#.,~',
  '~~~~~,,:oj:co:TTT.TTT==#T..f..T.#T,~',
  '~~~~~,,b::::bc.......=.#........#.,~',
  '~~~~,,P...=..........=.###...####.,~',
  '~~~~,U,.T.=.......T..=...#..T#^..,~~',
  '~~~~P,,...=....T.....=.T^#T..#.T.,~~',
  '~~~~,,,..G=..R.......=...#...####.,~',
  '~KKK,,,===============.###.wwww^#.,~',
  '~~Y~,,,..B.=.I..T....=.#T.wwwww.#T,~',
  '~~~~,,P....=.........=.#^..www.T#.,~',
  '~~~~,U,.T..=..T......=.#.f^.f.^.#,~~',
  '~~~~~,,..T.=T........=.#####....#.,~',
  '~~~~~,,....=...h.h.h.=.....#^T.T#.,~',
  '~~~~U,,....===========.....#..f.#.,~',
  '~~~~,P,....=...h.h.h.=.....######.,~',
  '~~~~~,,....=.T.......=............~~',
  '~~~~~~,,,,,=,,,,,,,,,,,,,,,,,,,,,~~~',
  '~~~~~~~~~~~H~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~ppppppppppp~~~~~~~~~~~~~~~~~~~~~',
  '~~~~pOppLLLpZZp~~~~~~~~~~~~~~~~~~~~~',
  '~~~~ppQpLDLpZZp~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~ppppppppp~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
];

export const COLS = MAP[0].length;
export const ROWS = MAP.length;
export const WIDTH = COLS * TILE;
export const HEIGHT = ROWS * TILE;

/** Tile character at (x, y); anything off the map is open water. */
export function charAt(x, y) {
  return MAP[y]?.[x] ?? '~';
}

/** True for anything you could stand on (bridges and docks included). */
export function isLand(ch) {
  return !WATER.has(ch);
}
