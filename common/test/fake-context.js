/**
 * A stand-in for a 2D canvas context that records fillRect calls, so drawing
 * code can be tested in Node without a canvas.
 */
export function fakeContext() {
  const rects = [];
  return {
    rects,
    fillStyle: '',
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }); },
  };
}
