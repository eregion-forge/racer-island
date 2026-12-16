import { test } from 'node:test';
import assert from 'node:assert/strict';
import { award, gradeFor, say } from '../scoring.js';
import { CONFIG } from '../config.js';
import { quietGame } from './helpers.js';

test('award adds the configured points, counts it and pops a number', () => {
  const s = quietGame();
  award(s, 'spillCleaned', { x: 10, y: 20 });
  award(s, 'slip', { x: 0, y: 0 });
  assert.equal(s.score, CONFIG.points.spillCleaned + CONFIG.points.slip);
  assert.equal(s.stats.spillCleaned, 1);
  assert.equal(s.stats.slip, 1);
  assert.deepEqual(s.pops.map((p) => p.text), [`+${CONFIG.points.spillCleaned}`, `${CONFIG.points.slip}`]);
});

test('every penalty is negative and every fix positive', () => {
  for (const k of ['slip', 'blocked', 'thiefEscaped']) assert.ok(CONFIG.points[k] < 0, k);
  for (const k of ['spillCleaned', 'cartReturned', 'thiefCaught']) assert.ok(CONFIG.points[k] > 0, k);
});

test('grades', () => {
  const grades = [[100, 'A'], [50, 'B'], [0, 'C']];
  assert.equal(gradeFor(150, grades), 'A');
  assert.equal(gradeFor(50, grades), 'B');
  assert.equal(gradeFor(0, grades), 'C');
  assert.equal(gradeFor(-1, grades), 'F');
});

test('say keeps the latest few messages', () => {
  const s = quietGame();
  for (let i = 0; i < 10; i++) say(s, `m${i}`);
  assert.ok(s.messages.length <= 3);
  assert.equal(s.messages.at(-1).text, 'm9');
});
