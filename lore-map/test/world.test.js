// Tests for the island's layout: the features the world is required to have.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAP, COLS, ROWS, charAt } from '../map.js';
import { POIS } from '../pois.js';

const poi = (id) => POIS.find((p) => p.id === id);
const tilesIn = ({ x, y, w, h }) => {
  const out = [];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push({ x: i, y: j, ch: charAt(i, j) });
  return out;
};
const all = () => MAP.flatMap((row, y) => [...row].map((ch, x) => ({ x, y, ch })));
const isTrack = (ch) => ch === '#' || ch === 'S';
const N4 = [[0, -1], [0, 1], [-1, 0], [1, 0]];

test('race track is one closed loop: every track tile has exactly two track neighbours', () => {
  const track = all().filter((t) => isTrack(t.ch));
  for (const t of track) {
    const n = N4.filter(([dx, dy]) => isTrack(charAt(t.x + dx, t.y + dy))).length;
    assert.equal(n, 2, `track tile ${t.x},${t.y} has ${n} neighbours`);
  }
  // Walk the loop from one tile; it must visit every track tile.
  const key = (t) => `${t.x},${t.y}`;
  const seen = new Set([key(track[0])]);
  const stack = [track[0]];
  while (stack.length) {
    const t = stack.pop();
    for (const [dx, dy] of N4) {
      const u = { x: t.x + dx, y: t.y + dy };
      if (isTrack(charAt(u.x, u.y)) && !seen.has(key(u))) { seen.add(key(u)); stack.push(u); }
    }
  }
  assert.equal(seen.size, track.length);
});

test('race track twists: it turns at least 12 times', () => {
  const turns = all().filter((t) => {
    if (!isTrack(t.ch)) return false;
    const [up, down, left, right] = N4.map(([dx, dy]) => isTrack(charAt(t.x + dx, t.y + dy)));
    return (up || down) && (left || right);
  });
  assert.ok(turns.length >= 12, `only ${turns.length} turns`);
});

test('race track sits on the eastern side of the island', () => {
  for (const t of all().filter((t) => isTrack(t.ch))) assert.ok(t.x >= COLS * 0.6, `track at ${t.x},${t.y}`);
});

test('a lake, trees and rocks lie inside the race track', () => {
  const inside = tilesIn(poi('race-track').rect).map((t) => t.ch);
  assert.ok(inside.filter((c) => c === 'w').length >= 6, 'lake');
  assert.ok(inside.filter((c) => c === 'T').length >= 4, 'trees');
  assert.ok(inside.filter((c) => c === '^').length >= 2, 'rocks');
});

test('junk yard has tyre stacks, car stacks, scrap heaps and barrels', () => {
  const inside = new Set(tilesIn(poi('junk-yard').rect).map((t) => t.ch));
  for (const ch of ['o', 'c', 'j', 'b']) assert.ok(inside.has(ch), `missing '${ch}'`);
});

test('the laboratory is one place spread over several buildings', () => {
  assert.equal(POIS.filter((p) => /lab/i.test(p.id)).length, 1);
  assert.equal(poi('laboratory').name, 'Laboratory');
  const labs = tilesIn(poi('laboratory').rect).filter((t) => t.ch === 'L');
  assert.ok(labs.length >= 3, `${labs.length} lab buildings`);
});

test('the science island is modern: no rustic ground, plaza and tech instead', () => {
  const island = all().filter((t) => t.y > poi('observatory').rect.y - 2 && charAt(t.x, t.y) !== '~' && t.ch !== 'H');
  const rustic = island.filter((t) => [',', '.', '=', 'T'].includes(t.ch));
  assert.deepEqual(rustic, []);
  const kinds = new Set(island.map((t) => t.ch));
  for (const ch of ['p', 'Z', 'D']) assert.ok(kinds.has(ch), `missing '${ch}'`);
});

test('west coast has a wide beach with a dock out into the sea', () => {
  const mid = Math.floor(ROWS / 2);
  let sand = 0;
  for (let y = mid - 4; y <= mid + 4; y++) {
    const row = MAP[y];
    const firstLand = [...row].findIndex((c) => c !== '~' && c !== 'K' && c !== 'Y');
    let x = firstLand;
    while ([',', 'P', 'U'].includes(row[x])) x++;
    sand = Math.max(sand, x - firstLand);
  }
  assert.ok(sand >= 3, `beach only ${sand} wide`);
  const dock = all().filter((t) => t.ch === 'K');
  assert.ok(dock.length >= 2, 'dock');
  assert.ok(dock.every((t) => t.x < COLS / 4), 'dock on the west');
});

test('shops are inland, not on the beach', () => {
  for (const id of ['grocery', 'garage', 'bank', 'ice-cream']) {
    const { x, y } = poi(id).rect;
    for (const [dx, dy] of N4) assert.notEqual(charAt(x + dx, y + dy), ',', `${id} touches the beach`);
  }
});
