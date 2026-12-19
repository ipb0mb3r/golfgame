// HUD9a + J9a: where the power bar's parts sit (UI spec docs/ui/cozy/bar/SPEC.md §2 bar A, §4 J9; owner picks 2026-12-19).
// Looks only: the meter's maths (METER_MIN, the sweet zone width, the cap) are core/swing.js's. No DOM: src/game/hud.js
// places the parts from these numbers (% of the bar's width).
import { METER_MIN, POWER_SECTIONS, METER_LOOK, PERFECT_POWER } from './config.js';
import { sweetHalfWidth } from './swing.js';

// Where a meter value sits on the bar (%). The left end is METER_MIN (the accuracy side), or 0 for a putt (S14).
export const barMin = putt => (putt ? 0 : METER_MIN);
export const meterPct = (p, putt = false) => ((p - barMin(putt)) / (1 - barMin(putt))) * 100;

// The parts that depend only on the lie and the club:
//   sweet   { l, w }  the sweet zone on the track (the mint wash) = the target strip under it (null on a putt), kept on the bar
//   perfect           the perfect spot P = the middle of the sweet zone (power 0); the ▲ and the perfect line (null on a putt)
//   notches [%]       the 25 / 50 / 75 % notches (POWER_SECTIONS equal parts)
//   nums [{ text, at }]  the 25 / 50 / 75 / 100 labels under the track, centred on their power; the last one is kept
//                     inside the frame (at ≤ METER_LOOK.numMaxPct)
export function barLayout({ putt = false, sweetScale = 1 } = {}) {
  const pct = p => meterPct(p, putt);
  const powers = Array.from({ length: POWER_SECTIONS }, (_, k) => (k + 1) / POWER_SECTIONS);
  const nums = powers.map(p => ({ text: String(Math.round(p * 100)), at: Math.min(pct(p), METER_LOOK.numMaxPct) }));
  const notches = powers.slice(0, -1).map(pct);
  if (putt) return { sweet: null, perfect: null, notches, nums };
  const h = sweetHalfWidth(sweetScale), l = Math.max(0, pct(-h)), r = Math.min(100, pct(h)); // a wide tuned zone (?tune=SWEET) stays on the bar
  return { sweet: { l, w: r - l }, perfect: pct(0), notches, nums };
}

// J9a: the bar's little rewards. sweetHit = the accuracy click landed in the sweet zone (the strip flashes, ✦ sparkles
// rise from P). fullPower = the power click (core/events.js 'power' payload { value, max }) was at full power: at least
// PERFECT_POWER, or a MAX! grace click (the frame's sun ring pulse). PM on #284: not the marker reaching the top, which
// happens on every swing since SW1 (the run-on).
export const sweetHit = (acc, sweetScale = 1) => Math.abs(acc) <= sweetHalfWidth(sweetScale);
export const fullPower = ({ value = 0, max = false } = {}) => max === true || value >= PERFECT_POWER;

// J9a: the sparkles' paths (px from P): METER_LOOK.sparks of them, spread round a flat ring and lifted, so they burst out and up (the mock-up's)
export function sparkPaths(n = METER_LOOK.sparks, { rx, ry, lift } = METER_LOOK.sparkReach) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return { dx: +(Math.cos(a) * rx).toFixed(1), dy: +(Math.sin(a) * ry - lift).toFixed(1) };
  });
}
