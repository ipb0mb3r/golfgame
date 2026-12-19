import test from 'node:test';
import assert from 'node:assert/strict';
import { perfectWord, plonkOn, confettiCount, juiceMode, letterHue } from '../src/core/juice.js';
import { TUNE, JUICE } from '../src/core/config.js';
import { trailKind } from '../src/core/trail.js';
import { TOP_RUNG } from '../src/core/quality.js';

const L = (o = {}) => ({ kind: 'full', label: 'Perfect!', acc: 0, sweet: 0.045, grace: false, ...o });

test('J1a: the PERFECT word follows the rainbow trail rule exactly', () => {
  assert.equal(perfectWord(L(), TUNE), true);
  assert.equal(perfectWord(L({ grace: true }), TUNE), false); // late MAX! click
  assert.equal(perfectWord(L({ acc: 0.04 }), TUNE), false); // Perfect! but off the middle: normal stamp
  assert.equal(perfectWord(L({ label: 'Nice shot!' }), TUNE), false);
  assert.equal(perfectWord(L({ kind: 'putt' }), TUNE), false);
  for (const acc of [0, 0.01, 0.02, 0.03, 0.05, -0.02]) for (const grace of [false, true])
    assert.equal(perfectWord(L({ acc, grace }), TUNE), trailKind(L({ acc, grace }), TUNE) === 'rainbow');
  assert.equal(perfectWord(L({ acc: 0.04 }), { ...TUNE, RAINBOW_SWEET: 1 }), true);
});

test('J2a: plonk! only when the ball drops in', () => {
  assert.equal(plonkOn({ result: 'in', how: 'roll' }), true);
  assert.equal(plonkOn({ result: 'lipout', how: 'roll' }), false);
  assert.equal(plonkOn(null), false);
});

test('J7a: confetti count', () => {
  const e = (strokes, par, o = {}) => ({ strokes, par, holed: true, pickedUp: false, ...o });
  assert.equal(confettiCount(e(3, 4)), 36);
  assert.equal(confettiCount(e(2, 4)), 60);
  assert.equal(confettiCount(e(1, 3)), 60);
  assert.equal(confettiCount(e(1, 4)), 60);
  assert.equal(confettiCount(e(4, 4)), 0);
  assert.equal(confettiCount(e(5, 4)), 0);
  assert.equal(confettiCount(e(9, 4, { pickedUp: true, holed: false })), 0);
  assert.equal(confettiCount(e(3, 4), { reduced: true }), 0);
  assert.equal(confettiCount(e(3, 4), { rung: TOP_RUNG }), 0);
  assert.equal(confettiCount(e(3, 4), { rung: TOP_RUNG - 1 }), 36);
  assert.equal(confettiCount(null), 0);
});

test('Juice: Reduce motion = fade only; the hue run repeats', () => {
  assert.equal(juiceMode(true), 'fade');
  assert.equal(juiceMode(false), 'move');
  assert.equal(letterHue(0), 18);
  assert.equal(letterHue(JUICE.perfectHues.length), 18);
});
