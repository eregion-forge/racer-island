/**
 * Conversions between screen pointer positions, tile coordinates and
 * three.js world coordinates.
 *
 * World units are logical pixels: x grows right, y grows up, and the map's
 * top-left corner sits at the world origin (so map rows have negative y).
 */

/**
 * Convert a pointer position to a tile coordinate.
 * @param {number} clientX
 * @param {number} clientY
 * @param {{left:number, top:number, width:number, height:number}} bounds  on-screen rect of the canvas
 * @param {{width:number, height:number, tile:number}} size  logical canvas size and tile size
 * @returns {{x:number, y:number} | null}  null when the pointer is outside the canvas
 */
export function pointerToTile(clientX, clientY, bounds, size) {
  const px = ((clientX - bounds.left) / bounds.width) * size.width;
  const py = ((clientY - bounds.top) / bounds.height) * size.height;
  if (px < 0 || py < 0 || px >= size.width || py >= size.height) return null;
  return { x: Math.floor(px / size.tile), y: Math.floor(py / size.tile) };
}

/** Tile rect -> world-space center and size. */
export function rectToWorld({ x, y, w, h }, tile) {
  return {
    cx: (x + w / 2) * tile,
    cy: -(y + h / 2) * tile,
    w: w * tile,
    h: h * tile,
  };
}

/**
 * Where a POI's marker arrow points, in tile units (fractional allowed).
 * Defaults to the top-center of its rect; a POI may override with `marker`.
 */
export function markerAnchor(poi) {
  const { x, y, w } = poi.rect;
  return poi.marker ?? { x: x + w / 2, y };
}
