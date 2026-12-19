// HUD9a + J9a + HUD10a (UI spec docs/ui/cozy/bar/SPEC.md, owner picks 2026-12-19): the power bar's parts sit where the
// meter's maths says (the target strip and its ▲ on the sweet zone at every lie, hidden on a putt), the numbers, the
// bar rewards' rules, ball C's spin preview, and that index.html has the parts. Looks only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { barLayout, meterPct, sweetHit, fullPower, sparkPaths } from '../src/core/meterLook.js';
import { sweetHalfWidth, accuracyError } from '../src/core/swing.js';
import { METER_MIN, METER_LOOK, POWER_SECTIONS, PERFECT_POWER } from '../src/core/config.js';
import { BASE_SURFACES } from '../src/core/surfaces.js';
import { CLUBS } from '../src/core/clubs.js';
import { impactPreview, impactCaption, CENTRE } from '../src/core/shape.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);

test('HUD9a: meterPct is the old rule (METER_MIN at the left end, 0 for a putt, 1 at the right end)', () => {
  close(meterPct(METER_MIN), 0, 'left'); close(meterPct(1), 100, 'right'); close(meterPct(0, true), 0, 'putt left');
  close(meterPct(0.5, true), 50, 'putt half');
});

test('HUD9a: the target strip and its ▲ sit on the sweet zone at every lie (every club\'s sweetScale)', () => {
  const scales = new Set(Object.values(BASE_SURFACES).map(s => s.sweetScale));
  for (const c of Object.values(CLUBS)) for (const o of Object.values(c.lieOverrides ?? {})) if (o.sweetScale) scales.add(o.sweetScale);
  assert.ok(scales.size >= 4);
  for (const k of scales) {
    const { sweet, perfect } = barLayout({ sweetScale: k }), h = sweetHalfWidth(k);
    close(sweet.l, meterPct(-h), `left edge ×${k}`);
    close(sweet.l + sweet.w, meterPct(h), `right edge ×${k}`);
    close(perfect, meterPct(0), `▲ at P ×${k}`);
    close(perfect, sweet.l + sweet.w / 2, `▲ in the middle ×${k}`);
    // the edges are exactly where the accuracy click stops being straight
    assert.equal(accuracyError(h, k), 0); assert.ok(accuracyError(h + 1e-6, k) > 0);
  }
});

test('HUD9a: a very wide tuned sweet zone (?tune=SWEET:0.2 on the tee) stays on the bar', () => {
  const { sweet } = barLayout({ sweetScale: 6 }) // h = 0.27, past METER_MIN;
  assert.equal(sweet.l, 0); assert.ok(sweet.l + sweet.w <= 100);
});

test('HUD9a: a putt has no target (strip, ▲); notches and numbers on its power-only bar', () => {
  const p = barLayout({ putt: true });
  assert.equal(p.sweet, null); assert.equal(p.perfect, null);
  assert.deepEqual(p.notches, [25, 50, 75]);
  assert.deepEqual(p.nums.map(n => n.text), ['25', '50', '75', '100']);
  assert.equal(p.nums.at(-1).at, METER_LOOK.numMaxPct);
});

test('HUD9a: notches at 25 / 50 / 75 %, labels centred on their power, 100 kept inside the frame', () => {
  const { notches, nums } = barLayout();
  assert.equal(notches.length, POWER_SECTIONS - 1);
  [0.25, 0.5, 0.75].forEach((p, i) => close(notches[i], meterPct(p), `notch ${p}`));
  [0.25, 0.5, 0.75].forEach((p, i) => close(nums[i].at, meterPct(p), `label ${p}`));
  assert.ok(nums.every(n => n.at <= METER_LOOK.numMaxPct && n.at > 0));
});

test('J9a: a sweet-zone hit is exactly a straight accuracy click; the pulse only on a full-power click', () => {
  for (const k of [0.4, 1, 1.5]) {
    const h = sweetHalfWidth(k);
    assert.ok(sweetHit(0, k)); assert.ok(sweetHit(h, k)); assert.ok(sweetHit(-h, k));
    assert.ok(!sweetHit(h + 1e-6, k)); assert.ok(!sweetHit(-h - 1e-6, k));
  }
  // PM on #284: the pulse is the power click at full power (≥ PERFECT_POWER, or a MAX! grace click), never the marker at the top
  assert.ok(fullPower({ value: 1, max: false })); assert.ok(fullPower({ value: PERFECT_POWER, max: false }));
  assert.ok(fullPower({ value: 0.85, max: true }), 'a MAX! grace click (value = the lie\'s cap)');
  assert.ok(!fullPower({ value: PERFECT_POWER - 0.01, max: false })); assert.ok(!fullPower({ value: 0.5, max: false })); assert.ok(!fullPower());
});

test('J9a: six sparkles burst out and up from the perfect spot', () => {
  const s = sparkPaths();
  assert.equal(s.length, METER_LOOK.sparks);
  assert.ok(s.reduce((a, p) => a + p.dy, 0) / s.length < 0, 'on average they go up');
  assert.ok(s.some(p => p.dx < 0) && s.some(p => p.dx > 0), 'both sides');
});

test('HUD10a: ball C\'s preview follows the caption (arrow = the curve, ▲ / ▼ = high / low), mirrored for a left-hander', () => {
  assert.deepEqual(impactPreview(CENTRE), { height: null, curve: null });
  assert.deepEqual(impactPreview({ x: -0.8, y: 0 }), { height: null, curve: 'right' });
  assert.deepEqual(impactPreview({ x: 0.8, y: 0 }), { height: null, curve: 'left' });
  assert.deepEqual(impactPreview({ x: 0.8, y: 0 }, 'left'), { height: null, curve: 'right' });
  assert.deepEqual(impactPreview({ x: 0, y: -0.8 }), { height: 'high', curve: null });
  assert.deepEqual(impactPreview({ x: 0, y: 0.8 }), { height: 'low', curve: null });
  // the caption is unchanged
  assert.equal(impactCaption({ x: -0.8, y: -0.8 }), 'High · starts ◀ curves ▶');
  assert.equal(impactCaption({ x: 0.8, y: 0.8 }), 'Low · starts ▶ curves ◀');
  assert.equal(impactCaption(CENTRE), '');
});

test('HUD9a / HUD10a: index.html has bar A\'s parts and ball C, and no 22 px landscape track', () => {
  for (const id of ['meterLane', 'meterBar', 'sweet', 'perfectLine', 'sections', 'meterNums', 'target', 'targetTri', 'barSpark', 'pinTick', 'powerMark', 'marker',
    'impactSpin', 'impactArrow', 'impactBall', 'impactDot']) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(!html.includes('id="sweetFrame"'));
  assert.ok(!/#meterBar \{ height: 22px; \}/.test(html), 'the H1 22 px override is gone');
  assert.match(html, /#meterBar \{[^}]*height: 12px/);
  assert.match(html, /#marker \{[^}]*width: 3px/);
  assert.match(html, /#meterWrap\.putt #sweet, #meterWrap\.putt #perfectLine, #meterWrap\.putt #target, #meterWrap\.putt #targetTri \{ display: none; \}/);
});
