/**
 * Points of interest: the clickable places on the island.
 *
 * rect is in tiles: { x, y, w, h } with (x, y) the top-left tile.
 * When rects overlap, the smallest one wins a click (see picking.js).
 * marker (optional) overrides where the bobbing arrow points; see coords.js.
 * visit is the place's own page: a sibling sketch directory, ../<id>/.
 *   The Visit button is enabled only once that page actually exists.
 * lore is intentionally empty until the island's stories are written.
 */
export const POIS = [
  {
    id: 'junk-yard',
    name: 'Junk Yard',
    rect: { x: 7, y: 2, w: 7, h: 5 },
    visit: '../junk-yard/',
    lore: '',
  },
  {
    id: 'park',
    name: 'Park',
    rect: { x: 14, y: 2, w: 7, h: 4 },
    marker: { x: 15.5, y: 3 },
    visit: '../park/',
    lore: '',
  },
  {
    id: 'overlook',
    name: 'Scenic Overlook',
    rect: { x: 17, y: 2, w: 1, h: 1 },
    visit: '../overlook/',
    lore: '',
  },
  {
    id: 'grocery',
    name: 'Grocery',
    rect: { x: 9, y: 10, w: 1, h: 1 },
    visit: '../grocery/',
    lore: '',
  },
  {
    id: 'garage',
    name: 'Garage',
    rect: { x: 13, y: 10, w: 1, h: 1 },
    visit: '../garage/',
    lore: '',
  },
  {
    id: 'bank',
    name: 'Bank',
    rect: { x: 9, y: 12, w: 1, h: 1 },
    visit: '../bank/',
    lore: '',
  },
  {
    id: 'ice-cream',
    name: 'Ice Cream Shop',
    rect: { x: 13, y: 12, w: 1, h: 1 },
    visit: '../ice-cream/',
    lore: '',
  },
  {
    id: 'race-track',
    name: 'Race Track',
    rect: { x: 23, y: 2, w: 10, h: 17 },
    visit: '../race-track/',
    lore: '',
  },
  {
    id: 'village',
    name: 'Village',
    rect: { x: 15, y: 16, w: 5, h: 3 },
    visit: '../village/',
    lore: '',
  },
  {
    id: 'observatory',
    name: 'Observatory',
    rect: { x: 5, y: 23, w: 1, h: 1 },
    visit: '../observatory/',
    lore: '',
  },
  {
    id: 'laboratory',
    name: 'Laboratory',
    rect: { x: 8, y: 23, w: 3, h: 2 },
    visit: '../laboratory/',
    lore: '',
  },
];
