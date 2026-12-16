/**
 * Pure helpers for procedural pixel art drawn with fillRect onto a 2D canvas.
 * No DOM or three.js, so they run (and are tested) in Node.
 */

/** Deterministic hash of (x, y, salt) -> [0, 1). Keeps tile detail stable between redraws. */
export function hash(x, y, salt) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * A painter `g` scoped to tile (tx, ty):
 *   g.px(x, y, w, h, color)  fill a rect in tile-local pixels
 *   g.rnd(i)                 stable pseudo-random number in [0, 1) for this tile
 *   g.near(dx, dy)           near(tx + dx, ty + dy): e.g. a neighbouring tile's character
 *   g.frame                  animation frame
 */
export function tilePainter(ctx, tx, ty, { tile, frame = 0, near = () => undefined }) {
  const ox = tx * tile;
  const oy = ty * tile;
  return {
    frame,
    px(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, w, h);
    },
    rnd: (i) => hash(tx, ty, i),
    near: (dx, dy) => near(tx + dx, ty + dy),
  };
}

/** Fill horizontal spans: rows[i] = [x0, x1] (inclusive) at y = top + i. */
export function spans(g, top, rows, color) {
  rows.forEach(([x0, x1], i) => g.px(x0, top + i, x1 - x0 + 1, 1, color));
}

/** Scatter `count` w x h dots of `color` at stable random spots in a 16x16 tile. */
export function speckle(g, color, count, salt, w = 1, h = 1) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(g.rnd(salt + i * 2) * (17 - w));
    const y = Math.floor(g.rnd(salt + i * 2 + 1) * (17 - h));
    g.px(x, y, w, h, color);
  }
}
