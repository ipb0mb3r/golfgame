// CZL3: reward moments, the pure part (core/trail.js, config/cozy.js TRAIL_LOOK; DESIGN §8b, docs/art/cozy/SPEC.md §3)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES, TUNE, TRAIL_LOOK, BALL_R } from '../src/core/config.js';
import { trailKind, trailTaper, trailAlpha, trailFade, headHalfWidth, hslRgb, rainbowHue, trailColour, trailHead, trailPick, trailPicks,
  flagWiggle, wiggleGlow, wiggleOn, PERFECT_LABEL, halfWidthAt, nearFade } from '../src/core/trail.js';
import { shotLabel, resolveShot } from '../src/core/swing.js';
import { CLUBS } from '../src/core/clubs.js';

const tune = over => ({ ...TUNE, ...over });
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≉ ${b}`);

test('CZL3: the tunables and their defaults (ribbon, opacity 0.55, width 2.4, fade 0.6 s, rainbow on, wiggle on)', () => {
  for (const k of ['TRAIL_STYLE', 'TRAIL_WIDTH', 'TRAIL_FADE', 'RAINBOW', 'FLAG_WIGGLE']) assert.ok(TUNABLES[k], k);
  assert.equal(TUNABLES.TRAIL_STYLE.def, 1); assert.equal(TUNABLES.TRAIL_WIDTH.def, 2.4); assert.equal(TUNABLES.TRAIL_FADE.def, 0.6);
  assert.equal(TUNABLES.RAINBOW.def, 1); assert.equal(TUNABLES.FLAG_WIGGLE.def, 1);
  assert.equal(TRAIL_LOOK.soft.colour, '#fff8ea'); assert.equal(TUNABLES.TRAIL_OPACITY.def, 0.55); assert.equal(TUNABLES.TRAIL_OPACITY.min, 0); assert.equal(TUNABLES.TRAIL_OPACITY.max, 1);
});

test('CZL3: the trail kind: the rainbow only on a "Perfect!" full shot, never "Nice shot!" or a putt; COZY:0 = the line', () => {
  assert.equal(PERFECT_LABEL, shotLabel(1, 0)); // the label core/swing.js gives a sweet-spot full-power shot
  assert.equal(trailKind({ kind: 'full', label: 'Perfect!' }, TUNE), 'rainbow');
  assert.equal(trailKind({ kind: 'full', label: shotLabel(0.3, 0) }, TUNE), 'ribbon'); // "Nice shot!"
  for (const label of ['Nice shot!', 'Slice!', 'Slight hook', 'Topped!', 'Shanked!', '']) assert.equal(trailKind({ kind: 'full', label }, TUNE), 'ribbon', label);
  assert.equal(trailKind({ kind: 'putt', label: 'Perfect!' }, TUNE), 'ribbon');
  assert.equal(trailKind({ kind: 'full', label: 'Perfect!' }, tune({ RAINBOW: 0 })), 'ribbon');
  assert.equal(trailKind({ kind: 'full', label: 'Perfect!' }, tune({ TRAIL_STYLE: 0 })), 'line');
  assert.equal(trailKind({ kind: 'full', label: 'Perfect!' }, tune({ COZY: 0 })), 'line');
  assert.equal(trailKind({ kind: 'full', label: 'Slice!' }, tune({ COZY: 0 })), 'line');
  // a real putt's launch never carries the label (S14), and a sweet-spot full swing at full power does
  const putter = CLUBS.putter, driver = CLUBS.driver;
  assert.equal(resolveShot({ club: putter, power: 1, acc: 0, aim: 0, puttMax: 20, greenDecel: 1 }).label, '');
  assert.equal(resolveShot({ club: driver, power: 1, acc: 0, aim: 0, puttMax: 20, greenDecel: 1 }).label, 'Perfect!');
});

test('TRL1: the rainbow needs the middle of the sweet zone and an on-time power click', () => {
  const P = { kind: 'full', label: 'Perfect!', sweet: 0.1 };
  assert.equal(trailKind({ ...P, acc: 0, grace: false }, TUNE), 'rainbow');   // centre
  assert.equal(trailKind({ ...P, acc: 0.05, grace: false }, TUNE), 'rainbow'); // exactly half the zone
  assert.equal(trailKind({ ...P, acc: -0.09, grace: false }, TUNE), 'ribbon'); // edge of the zone
  assert.equal(trailKind({ ...P, acc: 0, grace: true }, TUNE), 'ribbon');      // MAX! grace click
  assert.equal(trailKind({ kind: 'putt', label: 'Perfect!', sweet: 0.1, acc: 0 }, TUNE), 'ribbon');
  assert.equal(trailKind({ ...P, acc: -0.09 }, tune({ RAINBOW_SWEET: 1 })), 'rainbow');
  assert.equal(trailKind({ ...P, acc: 0.001 }, tune({ RAINBOW_SWEET: 0 })), 'ribbon');
  assert.equal(TUNABLES.RAINBOW_SWEET.def, 0.5);
});
test('CZL3: the ribbon tapers to 0 at the tail; opacity head × √u × fade; it fades out over TRAIL_FADE after landing', () => {
  assert.equal(trailTaper(0), 0); assert.equal(trailTaper(1), 1); near(trailTaper(0.5), 0.5); assert.equal(trailTaper(2), 1);
  assert.equal(trailAlpha(0, 0.85), 0); near(trailAlpha(1, 0.85), 0.85); near(trailAlpha(0.25, 0.85), 0.425); near(trailAlpha(1, 0.85, 0.5), 0.425);
  assert.equal(trailFade(-1, 0.6), 1); assert.equal(trailFade(0, 0.6), 1); near(trailFade(0.3, 0.6), 0.5); assert.equal(trailFade(0.6, 0.6), 0); assert.equal(trailFade(5, 0.6), 0);
  assert.equal(trailFade(0.1, 0), 0);
  assert.equal(trailHead('ribbon'), 0.55); assert.equal(trailHead('ribbon', TRAIL_LOOK, tune({ TRAIL_OPACITY: 0.4 })), 0.4); assert.equal(trailHead('rainbow'), TRAIL_LOOK.rainbow.opacity);
});

test('CZL3: the width: TRAIL_WIDTH × the ball diameter (rainbow × 1.6), never under minPx px on screen', () => {
  near(headHalfWidth('ribbon', BALL_R, TUNE), 2.4 * BALL_R); // half of 2.4 × the diameter
  near(headHalfWidth('rainbow', BALL_R, TUNE), 2.4 * BALL_R * 1.6);
  near(headHalfWidth('ribbon', BALL_R, tune({ TRAIL_WIDTH: 1 })), BALL_R);
  const px = 0.5; // far away: one pixel = 0.5 m
  near(headHalfWidth('ribbon', BALL_R, TUNE, px), TRAIL_LOOK.soft.minPx * px / 2);
});

test('CZL3: the rainbow (B): a pastel hue running ~1.4× along the trail, drifting 200°/s, CSS hsl() colours', () => {
  assert.deepEqual(hslRgb(0, 1, 0.5), [1, 0, 0]); assert.deepEqual(hslRgb(120, 1, 0.5), [0, 1, 0]); assert.deepEqual(hslRgb(240, 1, 0.5), [0, 0, 1]);
  const [r, g, b] = hslRgb(0, 0.95, 0.74); near(r, 0.987); near(g, 0.493, 1e-9); near(b, 0.493);
  near(rainbowHue(0, 0), 0); near(rainbowHue(1, 0), (1.44 * 360) % 360); near(rainbowHue(0, 1), 200); near(rainbowHue(0.5, 1), (0.72 * 360 + 200) % 360);
  for (const u of [0, 0.3, 0.7, 1]) for (const t of [0, 0.5, 2]) {
    const c = trailColour('rainbow', u, t);
    assert.ok(Math.min(...c) > 0.45 && Math.max(...c) <= 1, `pastel, never neon: ${c}`); // lightness 74 %
  }
  assert.deepEqual(trailColour('ribbon', 0.4, 1).map(v => Math.round(v * 255)), [0xff, 0xf8, 0xea]);
});

test('CZL3: the ribbon draws at most maxSamples samples, evenly, the first and the last kept', () => {
  assert.deepEqual(trailPicks(5, 160), [0, 1, 2, 3, 4]);
  const p = trailPicks(600, 160);
  assert.equal(p.length, 160); assert.equal(p[0], 0); assert.equal(p.at(-1), 599);
  for (let i = 1; i < p.length; i++) assert.ok(p[i] > p[i - 1]);
  assert.equal(trailPick(3, 10, 160), 3);
});

test('CZL3: the flag wiggle: a damped ~0.6 s swing, 0 before and after; the glow lift a soft bump; off with COZY:0 / FLAG_WIGGLE:0', () => {
  const W = TRAIL_LOOK.wiggle;
  assert.equal(flagWiggle(-0.1), 0); assert.equal(flagWiggle(0), 0); assert.equal(flagWiggle(W.dur), 0); assert.equal(flagWiggle(2), 0);
  let max = 0, signs = new Set();
  for (let s = 0; s < W.dur; s += 0.005) { const a = flagWiggle(s); max = Math.max(max, Math.abs(a)); if (Math.abs(a) > 1e-3) signs.add(Math.sign(a)); }
  assert.ok(max > 0.05 && max <= W.amp, `max ${max}`); assert.equal(signs.size, 2); // side to side
  assert.ok(Math.abs(flagWiggle(W.dur - 0.01)) < 0.01); // settles, no snap
  assert.equal(wiggleGlow(-1), 0); assert.equal(wiggleGlow(W.bloomS), 0); near(wiggleGlow(W.bloomS / 2), W.bloomAdd);
  assert.ok(wiggleOn(TUNE)); assert.ok(!wiggleOn(tune({ COZY: 0 }))); assert.ok(!wiggleOn(tune({ FLAG_WIGGLE: 0 })));
});

test('CZL3: right by the camera the ribbon is never wider than maxPx px on screen and fades out', () => {
  const L = TRAIL_LOOK.soft, hw = headHalfWidth('ribbon', BALL_R, TUNE);
  near(halfWidthAt(hw, 1, 1), hw); near(halfWidthAt(hw, 0.5, 1), hw / 2); assert.equal(halfWidthAt(hw, 0, 1), 0);
  const px = 0.001; // 1 m away: 1 px = 1 mm
  near(halfWidthAt(hw, 1, px), L.maxPx * px / 2);
  assert.equal(nearFade(0), 0); assert.equal(nearFade(L.nearFrom), 0); assert.equal(nearFade(L.nearTo), 1); assert.equal(nearFade(100), 1);
  assert.ok(nearFade((L.nearFrom + L.nearTo) / 2) > 0.4 && nearFade((L.nearFrom + L.nearTo) / 2) < 0.6);
});
