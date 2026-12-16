/**
 * Breadth-first search on a 4-connected tile grid.
 *
 * findPath([sx, sy], [gx, gy], passable) returns the tiles to step through,
 * from the one after the start up to and including the goal: [] when already
 * there, null when the goal can't be reached. passable(x, y) is not asked
 * about the start, so a walker standing on a blocked tile can still leave it.
 */
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const LIMIT = 10000; // more tiles than any map here; guards against unbounded grids

export function findPath(start, goal, passable) {
  const key = (x, y) => `${x},${y}`;
  const goalKey = key(...goal);
  const came = new Map([[key(...start), null]]);
  const queue = [start];
  for (let i = 0; i < queue.length && i < LIMIT; i++) {
    const [x, y] = queue[i];
    if (key(x, y) === goalKey) {
      const path = [];
      for (let k = goalKey, at = [x, y]; came.get(k); k = key(...at)) {
        path.unshift(at);
        at = came.get(k);
      }
      return path;
    }
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      const k = key(nx, ny);
      if (came.has(k) || !passable(nx, ny)) continue;
      came.set(k, [x, y]);
      queue.push([nx, ny]);
    }
  }
  return null;
}
