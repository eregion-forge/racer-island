/**
 * grocery: wires the simulation (game.js) to a three.js scene, the keyboard
 * and the HTML HUD. The store is painted once onto one texture; the moving
 * things are redrawn every frame onto a second, transparent one on top.
 */
import * as THREE from 'three';
import { pixelTexture } from '../common/texture.js';
import { fitToWindow } from '../common/screen.js';
import { WIDTH, HEIGHT } from './store.js';
import { drawStore } from './tiles.js';
import { drawScene } from './sprites.js';
import { createGame, step } from './game.js';
import { renderHud } from './hud.js';
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);
const screenEl = $('screen');
const hudEls = {
  score: $('hud-score'), time: $('hud-time'), hands: $('hud-hands'), message: $('message'),
  pause: $('pause'), results: $('results'), resultsText: $('results-text'),
};
const intro = $('intro');

// --- scene ---------------------------------------------------------------------
// Render at the logical resolution; CSS scales the canvas up with crisp pixels.
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);

// World units are pixels; the store's top-left corner is the origin, y up.
const camera = new THREE.OrthographicCamera(0, WIDTH, 0, -HEIGHT, -10, 10);
const scene = new THREE.Scene();

/** A WIDTH x HEIGHT canvas shown on a full-screen plane at depth z. */
function layer(z) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const texture = pixelTexture(canvas);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH, HEIGHT),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  plane.position.set(WIDTH / 2, -HEIGHT / 2, z);
  scene.add(plane);
  return { ctx: canvas.getContext('2d'), texture };
}

const storeLayer = layer(0);
drawStore(storeLayer.ctx);
storeLayer.texture.needsUpdate = true;
const spriteLayer = layer(1);

fitToWindow(screenEl, WIDTH, HEIGHT);

// --- input -----------------------------------------------------------------------
const held = new Set(); // keys down right now
const pressed = new Set(); // keys pressed since the last frame
const KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  action: ['Space'], grab: ['KeyE'],
};
const isHeld = (name) => KEYS[name].some((k) => held.has(k));
const wasPressed = (name) => KEYS[name].some((k) => pressed.has(k));

let state = createGame(CONFIG);
let started = false;
let paused = false;

function restart() {
  state = createGame(CONFIG);
  paused = false;
}

addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!started) {
    if (e.code === 'Space' || e.code === 'Enter') {
      started = true;
      intro.hidden = true;
    }
    return; // the start key shouldn't also mop
  }
  if (e.code === 'Escape' && !state.over) paused = !paused;
  else if (e.code === 'KeyR' && (paused || state.over)) restart();
  if (!e.repeat) pressed.add(e.code);
  held.add(e.code);
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear()); // don't keep walking after alt-tab

function readInput() {
  return {
    dx: (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0),
    dy: (isHeld('down') ? 1 : 0) - (isHeld('up') ? 1 : 0),
    action: isHeld('action'),
    actionPressed: wasPressed('action'),
    grabPressed: wasPressed('grab'),
  };
}

// --- loop --------------------------------------------------------------------------
let last = performance.now();

renderer.setAnimationLoop((now) => {
  const dt = (now - last) / 1000;
  last = now;
  if (started && !paused) step(state, dt, readInput());
  pressed.clear();

  drawScene(spriteLayer.ctx, state, now);
  spriteLayer.texture.needsUpdate = true;
  renderHud(hudEls, state, paused);
  renderer.render(scene, camera);
});
