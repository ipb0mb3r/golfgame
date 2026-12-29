// HC1: a hole opens with its number, par, yards, course and Tee off. The hole files' notes (intro steps, blurb,
// tagline on the compact card) are the course designers' and are not shown to the player.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('HC1: the intro card and the compact hole card have no place for notes', () => {
  const html = read('../index.html');
  for (const id of ['introSteps', 'introBlurb', 'holeCardLine']) assert.ok(!html.includes(`id="${id}"`), id);
  const hud = read('../src/game/hud.js');
  assert.ok(!/it\.(steps|blurb|tagline|subtitle|grid)/.test(hud), 'the cards never read the hole notes');
});
