/**
 * Retro text box with two buttons, Visit and Close: state logic (pure,
 * tested) and DOM rendering.
 *
 * State is a plain object; every transition returns a new one.
 *   open     - whether the box is shown
 *   id       - the POI shown (used to ignore stale page checks)
 *   title    - heading (the POI name)
 *   text     - body text, revealed a character at a time
 *   elapsed  - ms since the box opened
 *   done     - whether all text has been revealed (buttons appear then)
 *   visit    - URL of the POI's page, or null
 *   canVisit - whether that page was found to exist
 *   selected - 'visit' or 'close': the button Enter/Space will press
 */

export const CHARS_PER_SECOND = 40;
export const PLACEHOLDER = '...';
export const CLOSED = Object.freeze({ open: false });

/** The prefix of text revealed after elapsedMs at cps characters per second. */
export function visibleText(text, elapsedMs, cps = CHARS_PER_SECOND) {
  return text.slice(0, Math.floor((elapsedMs / 1000) * cps));
}

export function openDialog(poi) {
  return {
    open: true,
    id: poi.id,
    title: poi.name,
    text: poi.lore || PLACEHOLDER,
    elapsed: 0,
    done: false,
    visit: poi.visit ?? null,
    canVisit: false,
    selected: 'close',
  };
}

export function tickDialog(state, dtMs, cps = CHARS_PER_SECOND) {
  if (!state.open || state.done) return state;
  const elapsed = state.elapsed + dtMs;
  return { ...state, elapsed, done: visibleText(state.text, elapsed, cps) === state.text };
}

/** Click in the box: finish typing. It never closes the box; Close does. */
export function advanceDialog(state) {
  if (!state.open || state.done) return state;
  return { ...state, done: true };
}

/**
 * Record whether the POI's page exists (checked asynchronously). A result for
 * a POI that is no longer shown is ignored. When available, Visit is selected.
 */
export function setVisitAvailable(state, id, exists) {
  if (!state.open || state.id !== id) return state;
  const canVisit = Boolean(exists && state.visit);
  return { ...state, canVisit, selected: canVisit ? 'visit' : 'close' };
}

/** Left/Right: toggle the selected button, skipping an unavailable Visit. */
export function moveSelection(state) {
  if (!state.open || !state.canVisit) return state;
  return { ...state, selected: state.selected === 'visit' ? 'close' : 'visit' };
}

/**
 * Press a button (default: the selected one).
 * Returns { state, action } where action is null, { type: 'close' } or
 * { type: 'visit', url }. Pressing while text is typing just finishes it.
 */
export function activate(state, button = state.selected) {
  if (!state.open) return { state, action: null };
  if (!state.done) return { state: advanceDialog(state), action: null };
  if (button === 'close') return { state: CLOSED, action: { type: 'close' } };
  if (button === 'visit' && state.canVisit) return { state: CLOSED, action: { type: 'visit', url: state.visit } };
  return { state, action: null };
}

/** Write state into the dialog elements. */
export function renderDialog(state, { root, title, text, buttons, visit, close }) {
  root.hidden = !state.open;
  if (!state.open) return;
  title.textContent = state.title;
  text.textContent = state.done ? state.text : visibleText(state.text, state.elapsed);
  buttons.hidden = !state.done;
  visit.disabled = !state.canVisit;
  visit.classList.toggle('selected', state.selected === 'visit');
  close.classList.toggle('selected', state.selected === 'close');
}
