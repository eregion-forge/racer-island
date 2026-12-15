import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  visibleText, openDialog, advanceDialog, tickDialog, setVisitAvailable,
  moveSelection, activate, CLOSED,
} from '../dialog.js';

const poi = { id: 'bank', name: 'Bank', lore: 'Some text', visit: '../bank/' };
const typed = (s) => advanceDialog(s); // finish typing
const ready = (canVisit) => setVisitAvailable(typed(openDialog(poi)), 'bank', canVisit);

test('visibleText reveals characters over time', () => {
  assert.equal(visibleText('HELLO', 0, 10), '');
  assert.equal(visibleText('HELLO', 250, 10), 'HE');
  assert.equal(visibleText('HELLO', 10_000, 10), 'HELLO');
});

test('opening starts typing from zero, with Visit unavailable until checked', () => {
  const s = openDialog(poi);
  assert.equal(s.open, true);
  assert.equal(s.elapsed, 0);
  assert.equal(s.done, false);
  assert.equal(s.canVisit, false);
  assert.equal(s.visit, '../bank/');
  assert.equal(s.selected, 'close');
});

test('ticking advances time and marks done when fully typed', () => {
  let s = tickDialog(openDialog(poi), 100, 30);
  assert.equal(s.elapsed, 100);
  assert.equal(s.done, false);
  s = tickDialog(s, 10_000, 30);
  assert.equal(s.done, true);
});

test('advancing while typing finishes the text', () => {
  const s = advanceDialog(openDialog(poi));
  assert.equal(s.open, true);
  assert.equal(s.done, true);
});

test('advancing when done leaves the box open: only Close closes it', () => {
  const s = advanceDialog(advanceDialog(openDialog(poi)));
  assert.equal(s.open, true);
});

test('a POI with no lore yet still opens with placeholder text', () => {
  const s = openDialog({ id: 'x', name: 'Junk Yard', lore: '' });
  assert.ok(s.text.length > 0);
});

test('when the page exists, Visit becomes available and selected', () => {
  const s = ready(true);
  assert.equal(s.canVisit, true);
  assert.equal(s.selected, 'visit');
});

test('when the page is missing, Visit stays unavailable and Close stays selected', () => {
  const s = ready(false);
  assert.equal(s.canVisit, false);
  assert.equal(s.selected, 'close');
});

test('a late page check for a different POI is ignored', () => {
  const s = typed(openDialog(poi));
  assert.equal(setVisitAvailable(s, 'garage', true), s);
});

test('a POI without a visit link never offers Visit', () => {
  const s = setVisitAvailable(openDialog({ id: 'x', name: 'X', lore: '' }), 'x', true);
  assert.equal(s.canVisit, false);
});

test('moveSelection toggles between Visit and Close', () => {
  const s = ready(true);
  assert.equal(moveSelection(s).selected, 'close');
  assert.equal(moveSelection(moveSelection(s)).selected, 'visit');
});

test('moveSelection cannot land on an unavailable Visit', () => {
  assert.equal(moveSelection(ready(false)).selected, 'close');
});

test('activating Close closes the box', () => {
  assert.deepEqual(activate(ready(true), 'close'), { state: CLOSED, action: { type: 'close' } });
});

test('activating Visit closes the box and asks to navigate', () => {
  assert.deepEqual(activate(ready(true), 'visit'), { state: CLOSED, action: { type: 'visit', url: '../bank/' } });
});

test('activating an unavailable Visit does nothing', () => {
  const s = ready(false);
  assert.deepEqual(activate(s, 'visit'), { state: s, action: null });
});

test('activating the selected button by default', () => {
  assert.equal(activate(ready(true)).action.type, 'visit');
});

test('activating while text is still typing just finishes the text', () => {
  const s = setVisitAvailable(openDialog(poi), 'bank', true);
  const r = activate(s, 'visit');
  assert.equal(r.action, null);
  assert.equal(r.state.done, true);
});
