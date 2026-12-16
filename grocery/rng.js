/** Small seeded random-number helpers, so the simulation is repeatable in tests. */

/** mulberry32: a fast seeded PRNG. Returns () => number in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random element of a non-empty array. */
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];

/** A random number in [min, max). */
export const between = (rng, [min, max]) => min + rng() * (max - min);
