// GB3 (Gate B compat B2, Gate A C7): HUD buttons take taps in at least 44 x 44 px, and a course press on or near a
// button is not a swing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOUCH } from '../src/core/config.js';
import { hitBox, swingAllowedAt } from '../src/core/touch.js';

const box = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

test('hitBox: a small button grows to TOUCH.target around its centre, a big one keeps its size', () => {
  assert.ok(TOUCH.target >= 44);
  const small = hitBox(box(60, 518, 23, 32));
  assert.equal(small.right - small.left, TOUCH.target);
  assert.equal(small.bottom - small.top, TOUCH.target);
  assert.equal((small.left + small.right) / 2, 60 + 11.5);
  assert.deepEqual(hitBox(box(240, 512, 68, 44)), { left: 240, right: 308, top: 512, bottom: 556 });
});

test('swingAllowedAt: on, beside or just outside a button = no swing; clear of every button = swing', () => {
  const slopes = box(110, 370, 81, 32); // ▦ Slopes at 320 px wide
  const boxes = [slopes, box(0, 0, 0, 0)]; // a hidden button (0 x 0) never blocks
  assert.equal(swingAllowedAt(150, 386, boxes), false, 'on the button');
  assert.equal(swingAllowedAt(150, 370 - 6, boxes), false, 'in its 44 px tap area above the 32 px look');
  assert.equal(swingAllowedAt(191 + TOUCH.guard - 1, 386, boxes), false, 'a near miss to the right');
  assert.equal(swingAllowedAt(191 + TOUCH.guard + 1, 386, boxes), true, 'clear of it');
  assert.equal(swingAllowedAt(160, 200, boxes), true, 'the course, far away');
  assert.equal(swingAllowedAt(5, 5, [box(0, 0, 0, 0)]), true);
  assert.equal(swingAllowedAt(5, 5, []), true);
});

test('every HUD / aim button has the 44 px tap area and is in the swing guard list', () => {
  const html = readFileSync('index.html', 'utf8'), input = readFileSync('src/game/input.js', 'utf8');
  for (const id of ['clubPrev', 'clubNext', 'viewBtn', 'slopeBtn', 'skipBtn', 'pauseBtn', 'aimL', 'aimR', 'swingBtn']) {
    assert.match(html, new RegExp(`<button class="[^"]*\\bhit44\\b[^"]*" id="${id}"`), `${id} has no .hit44 tap area`);
    assert.ok(input.includes(`'${id}'`), `${id} is not in input.js HUD_BUTTONS`);
  }
  assert.match(html, /\.hit44::after \{[^}]*width: max\(100%, 4[4-9]px\); height: max\(100%, 4[4-9]px\)/);
  assert.match(input, /swingAllowedAt\(e\.clientX, e\.clientY, shownBoxes\(\)\)/);
});
