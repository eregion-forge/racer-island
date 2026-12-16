import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLYPHS, drawText, textWidth } from '../font.js';
import { fakeContext } from '../../common/test/fake-context.js';

test('every glyph is 3x5', () => {
  for (const [ch, rows] of Object.entries(GLYPHS)) {
    assert.equal(rows.length, 5, ch);
    for (const r of rows) assert.equal(r.length, 3, ch);
  }
});

test('text is 4px per character less the last gap, drawn inside that box', () => {
  assert.equal(textWidth('DELI'), 15);
  const ctx = fakeContext();
  drawText(ctx, 'DELI +10', 10, 20, '#fff');
  assert.ok(ctx.rects.length > 0);
  for (const r of ctx.rects) assert.ok(r.x >= 10 && r.x < 10 + textWidth('DELI +10') && r.y >= 20 && r.y < 25);
});

test('unknown characters are skipped, not thrown on', () => {
  assert.doesNotThrow(() => drawText(fakeContext(), 'é~', 0, 0, '#fff'));
});
