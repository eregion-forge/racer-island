/**
 * three.js objects drawn over the map: bobbing POI markers and the blinking
 * selection frame. World units are logical pixels (see coords.js).
 */
import * as THREE from 'three';
import { markerAnchor, rectToWorld } from './coords.js';

/** Wrap a canvas as a crisp, unfiltered texture. */
export function pixelTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A down-pointing arrow: # outline, o fill, . transparent. 8 wide so it sits on whole pixels.
const ARROW = [
  '#######.',
  '#ooooo#.',
  '.#ooo#..',
  '..#o#...',
  '...#....',
  '........',
];

function arrowCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = ARROW[0].length;
  canvas.height = ARROW.length;
  const ctx = canvas.getContext('2d');
  ARROW.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    ctx.fillStyle = ch === '#' ? '#181818' : '#f8d030';
    ctx.fillRect(x, y, 1, 1);
  }));
  return canvas;
}

/** One bobbing arrow above each POI. Call update(nowMs) every frame. */
export function createMarkers(scene, pois, tile) {
  const material = new THREE.MeshBasicMaterial({ map: pixelTexture(arrowCanvas()), transparent: true });
  const geometry = new THREE.PlaneGeometry(ARROW[0].length, ARROW.length);
  const items = pois.map((poi, i) => {
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    const a = markerAnchor(poi);
    return { mesh, x: Math.round(a.x * tile), y: Math.round(-a.y * tile), phase: i * 0.9 };
  });
  return {
    update(now) {
      for (const m of items) {
        // Whole-pixel bobbing keeps the motion chunky.
        const bob = Math.round(Math.sin(now / 250 + m.phase) * 1.5);
        m.mesh.position.set(m.x, m.y + ARROW.length / 2 + 1 + bob, 2);
      }
    },
  };
}

/** A blinking white frame around the hovered POI. show(rect | null), update(nowMs). */
export function createSelection(scene, tile, thickness = 2) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bars = [0, 1, 2, 3].map(() => {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    group.add(bar);
    return bar;
  });
  group.visible = false;
  scene.add(group);
  let shown = false;

  const place = (bar, x, y, w, h) => {
    bar.position.set(x, y, 1);
    bar.scale.set(w, h, 1);
  };

  return {
    show(rect) {
      shown = Boolean(rect);
      if (!rect) return;
      const t = thickness;
      const { cx, cy, w, h } = rectToWorld(rect, tile);
      place(bars[0], cx, cy + h / 2 + t / 2, w + 2 * t, t); // top
      place(bars[1], cx, cy - h / 2 - t / 2, w + 2 * t, t); // bottom
      place(bars[2], cx - w / 2 - t / 2, cy, t, h); // left
      place(bars[3], cx + w / 2 + t / 2, cy, t, h); // right
    },
    update(now) {
      group.visible = shown && now % 600 < 450;
    },
  };
}
