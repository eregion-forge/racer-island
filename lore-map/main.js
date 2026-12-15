/**
 * lore-map: wires the island, its points of interest and the dialog box
 * into a three.js scene with an orthographic, top-down camera.
 */
import * as THREE from 'three';
import { TILE, WIDTH, HEIGHT } from './map.js';
import { POIS } from './pois.js';
import { drawMap, drawAnimatedTiles } from './tiles.js';
import { pointerToTile } from './coords.js';
import { poiAt } from './picking.js';
import {
  CLOSED, openDialog, advanceDialog, tickDialog, renderDialog,
  setVisitAvailable, moveSelection, activate,
} from './dialog.js';
import { pixelTexture, createMarkers, createSelection } from './overlays.js';

const WATER_FRAME_MS = 500;

const $ = (id) => document.getElementById(id);
const screenEl = $('screen');
const canvas = $('map');
const label = $('label');
const dialogEls = {
  root: $('dialog'), title: $('dialog-title'), text: $('dialog-text'),
  buttons: $('dialog-buttons'), visit: $('dialog-visit'), close: $('dialog-close'),
};

// --- scene -------------------------------------------------------------------
// Render at the logical resolution; CSS scales the canvas up with crisp pixels.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);

// World units are pixels; the map's top-left corner is the origin, y up.
const camera = new THREE.OrthographicCamera(0, WIDTH, 0, -HEIGHT, -10, 10);
const scene = new THREE.Scene();

// The tile map is painted to a 2D canvas and shown on a single plane.
const mapCanvas = document.createElement('canvas');
mapCanvas.width = WIDTH;
mapCanvas.height = HEIGHT;
const mapCtx = mapCanvas.getContext('2d');
drawMap(mapCtx);
const mapTexture = pixelTexture(mapCanvas);
const mapPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(WIDTH, HEIGHT),
  new THREE.MeshBasicMaterial({ map: mapTexture }),
);
mapPlane.position.set(WIDTH / 2, -HEIGHT / 2, 0);
scene.add(mapPlane);

const markers = createMarkers(scene, POIS, TILE);
const selection = createSelection(scene, TILE);

// --- fit to window -------------------------------------------------------------
screenEl.style.width = `${WIDTH}px`;
screenEl.style.height = `${HEIGHT}px`;

function fit() {
  const scale = Math.min(innerWidth / WIDTH, innerHeight / HEIGHT);
  screenEl.style.setProperty('--scale', scale);
}
addEventListener('resize', fit);
fit();

// --- interaction -----------------------------------------------------------------
let hovered = null;
let dialog = CLOSED;

function poiUnder(event) {
  const tile = pointerToTile(event.clientX, event.clientY, canvas.getBoundingClientRect(),
    { width: WIDTH, height: HEIGHT, tile: TILE });
  return poiAt(POIS, tile);
}

function setHovered(poi) {
  if (poi === hovered) return;
  hovered = poi;
  selection.show(poi?.rect ?? null);
  label.hidden = !poi;
  label.textContent = poi ? poi.name : '';
  screenEl.style.cursor = poi ? 'pointer' : 'default';
}

screenEl.addEventListener('pointermove', (e) => setHovered(dialog.open ? null : poiUnder(e)));
screenEl.addEventListener('pointerleave', () => setHovered(null));

/** Resolves true if the page at url exists (HEAD request succeeds). */
async function pageExists(url) {
  try {
    return (await fetch(url, { method: 'HEAD' })).ok;
  } catch {
    return false;
  }
}

function open(poi) {
  dialog = openDialog(poi);
  setHovered(null);
  if (poi.visit) pageExists(poi.visit).then((ok) => { dialog = setVisitAvailable(dialog, poi.id, ok); });
}

/** Apply the result of pressing a dialog button. */
function press(button) {
  const { state, action } = activate(dialog, button);
  dialog = state;
  if (action?.type === 'visit') location.href = action.url; // same tab
}

screenEl.addEventListener('click', (e) => {
  if (dialog.open) {
    dialog = advanceDialog(dialog); // clicking the box only skips the typing
    return;
  }
  const poi = poiUnder(e);
  if (poi) open(poi);
});

for (const name of ['visit', 'close']) {
  const button = dialogEls[name];
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    press(name);
  });
  button.addEventListener('pointerenter', () => {
    if (dialog.selected !== name) dialog = moveSelection(dialog);
  });
}

addEventListener('keydown', (e) => {
  if (!dialog.open) return;
  if (e.key === 'Escape') dialog = CLOSED;
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') dialog = moveSelection(dialog);
  else if (e.key === 'Enter' || e.key === ' ') press();
  else return;
  e.preventDefault();
});

// --- loop -------------------------------------------------------------------------
let last = performance.now();
let waterFrame = 0;

renderer.setAnimationLoop((now) => {
  const dt = now - last;
  last = now;

  const frame = Math.floor(now / WATER_FRAME_MS);
  if (frame !== waterFrame) {
    waterFrame = frame;
    drawAnimatedTiles(mapCtx, frame);
    mapTexture.needsUpdate = true;
  }

  markers.update(now);
  selection.update(now);
  dialog = tickDialog(dialog, dt);
  renderDialog(dialog, dialogEls);

  renderer.render(scene, camera);
});
