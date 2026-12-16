/**
 * The HTML heads-up display: score, clock, what the clerk is pushing, the
 * latest message, and the end-of-shift results box. The formatting helpers
 * are pure; renderHud writes them into the page's elements.
 */
import { gradeFor } from './scoring.js';

/** Seconds -> 'm:ss', rounded up so the clock shows 0:00 only at the very end. */
export function formatTime(seconds) {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const handsLabel = (holding) => (holding ? holding.toUpperCase() : 'FREE');

/** The results box text for a finished shift. */
export function resultsText(state) {
  const s = state.stats;
  return [
    `SPILLS MOPPED    ${s.spillCleaned}`,
    `CARTS RETURNED   ${s.cartReturned}`,
    `THIEVES STOPPED  ${s.thiefCaught}`,
    '',
    `SLIPS            ${s.slip}`,
    `BLOCKED AISLES   ${s.blocked}`,
    `THIEVES ESCAPED  ${s.thiefEscaped}`,
    `CUSTOMERS SERVED ${s.served}`,
    '',
    `SCORE ${state.score}   GRADE ${gradeFor(state.score, state.cfg.grades)}`,
  ].join('\n');
}

/** Update the HUD elements: { score, time, hands, message, results, resultsText, pause }. */
export function renderHud(els, state, paused) {
  els.score.textContent = `SCORE ${state.score}`;
  els.time.textContent = formatTime(state.timeLeft);
  els.time.classList.toggle('low', state.timeLeft <= 30);
  els.hands.textContent = `HANDS: ${handsLabel(state.player.holding)}`;
  const message = state.messages.at(-1);
  els.message.hidden = !message;
  els.message.textContent = message?.text ?? '';
  els.pause.hidden = !paused || state.over;
  els.results.hidden = !state.over;
  if (state.over) els.resultsText.textContent = resultsText(state);
}
