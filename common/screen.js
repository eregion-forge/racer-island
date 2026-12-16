/**
 * Lay out `screenEl` at the logical resolution width x height and keep it
 * scaled to fit the window (see #screen in retro.css).
 */
export function fitToWindow(screenEl, width, height) {
  screenEl.style.width = `${width}px`;
  screenEl.style.height = `${height}px`;
  const fit = () => {
    const scale = Math.min(innerWidth / width, innerHeight / height);
    screenEl.style.setProperty('--scale', scale);
  };
  addEventListener('resize', fit);
  fit();
}
