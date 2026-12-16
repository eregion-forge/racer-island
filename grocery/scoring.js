/** Points, shift statistics, floating score pops and the message ticker. */

const MESSAGES_KEPT = 3;

export function newStats() {
  return { spillCleaned: 0, cartReturned: 0, thiefCaught: 0, slip: 0, blocked: 0, thiefEscaped: 0, served: 0 };
}

/** Score `kind` (a key of cfg.points) at pixel position `at`, and show the points there. */
export function award(state, kind, at) {
  const points = state.cfg.points[kind];
  state.score += points;
  state.stats[kind] += 1;
  state.pops.push({ x: at.x, y: at.y, text: points > 0 ? `+${points}` : `${points}`, good: points > 0, ttl: 1 });
}

/** Show a short message in the HUD. */
export function say(state, text, ttl = 3) {
  state.messages.push({ text, ttl });
  if (state.messages.length > MESSAGES_KEPT) state.messages.shift();
}

/** Letter grade: the first [min, grade] with score >= min, else 'F'. */
export function gradeFor(score, grades) {
  return grades.find(([min]) => score >= min)?.[1] ?? 'F';
}
