/**
 * Find the point of interest under a tile.
 * When several POIs contain the tile, the smallest (by area) wins, so a
 * landmark inside a larger area stays clickable.
 * @param {Array<{rect:{x:number,y:number,w:number,h:number}}>} pois
 * @param {{x:number, y:number} | null} tile  null (e.g. pointer off-screen) finds nothing
 * @returns the matching POI, or null
 */
export function poiAt(pois, tile) {
  if (!tile) return null;
  const area = (p) => p.rect.w * p.rect.h;
  let best = null;
  for (const p of pois) {
    const { x, y, w, h } = p.rect;
    const inside = tile.x >= x && tile.x < x + w && tile.y >= y && tile.y < y + h;
    if (inside && (!best || area(p) < area(best))) best = p;
  }
  return best;
}
