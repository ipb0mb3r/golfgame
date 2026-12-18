// CZL1: the cozy finishing pass, its pure part (DESIGN §8b "The cozy finishing pass", artist spec
// docs/art/cozy/SPEC.md §1; the reference maths is mockup.html paint()). No Three.js, no DOM.
// What the pass draws at a quality rung, the warm haze fog colour, the painted shadows' look, and the per-pixel colour
// maths in plain JS (the shader in src/game/finish.js does the same in GLSL; the tests check this copy).
// Looks only: nothing here changes a collider, heightAt, surfaceAt, the aim or the warnings, so no shot moves.
import { COZY_LOOK, HAZE_TINTS, QUALITY_RUNGS } from './config.js';
import { mixHex } from './backdrop.js';
import { clamp01 } from './vec.js';

export const cozyOn = tune => tune.COZY >= 0.5;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// The pass's strengths at a rung (config QUALITY_RUNGS[rung].finish): { pass, grade, vignette, bloom } (0..1 each).
// pass = false: render the scene straight to the screen as before CZL1 (COZY:0, or every strength 0).
export function finishAt(rung, tune) {
  const f = QUALITY_RUNGS[Math.max(0, Math.min(QUALITY_RUNGS.length - 1, rung | 0))].finish;
  const on = cozyOn(tune);
  const grade = on ? tune.GRADE_WARMTH : 0;
  const vignette = on && f !== 'grade' ? tune.VIGNETTE : 0;
  const bloom = on && f === 'full' ? tune.BLOOM : 0;
  return { pass: grade > 0 || vignette > 0 || bloom > 0, grade, vignette, bloom };
}

// The fog colour (#rrggbb) of a set: its own fog blended toward the set's warm haze (config HAZE_TINTS) by HAZE.
// COZY:0, HAZE:0 or a set without a haze tint: the set's fog unchanged.
export function hazeFog(fog, setId, tune) {
  const tint = HAZE_TINTS[setId];
  if (!cozyOn(tune) || !tint || !(tune.HAZE > 0)) return fog;
  return mixHex(fog, tint, tune.HAZE);
}

// The painted shadows: { blob (× the shadows' strength), extend (also under scenery trees, props and bunker lips),
// warm (× on the shadow colour, or null = today's colour) }. COZY:0 = exactly today's in-play tree shadows.
export function shadowLook(tune) {
  if (!cozyOn(tune)) return { blob: 1, extend: false, warm: null };
  return { blob: tune.SHADOW_BLOB, extend: true, warm: COZY_LOOK.shadow.warm };
}

// One pixel of the grade (§1.1), sRGB 0..255 in and out (not clamped): w = GRADE_WARMTH
export function gradeRgb([r, g, b], w, look = COZY_LOOK.grade) {
  const sky = smooth(look.skyFrom, look.skyTo, (b - Math.max(r, g)) / 255), k = w * (1 - (1 - look.skyKeep) * sky);
  const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, sh = (1 - l) * (1 - l), hl = smooth(look.hiFrom, look.hiTo, l);
  r += k * (look.hi[0] * hl + look.lo[0] * sh); g += k * (look.hi[1] * hl + look.lo[1] * sh); b += k * (look.hi[2] * hl + look.lo[2] * sh);
  b *= 1 - look.blueDim * k;
  const m = (r + g + b) / 3, s = 1 + look.sat * k;
  return [m + (r - m) * s, m + (g - m) * s, m + (b - m) * s];
}

// The vignette's darkening (§1.2) at screen point (u, v) in 0..1 (v = 0 at the top), for a W × H screen: the share
// each channel loses, [r, g, b]
export function vignetteAt(u, v, aspect, strength, look = COZY_LOOK.vignette) {
  const nx = (u - 0.5) * 2, ny = (v - 0.5) * 2 * aspect * look.squash, d = Math.hypot(nx, ny);
  const k = look.max * strength * smooth(look.from, look.to, d) * (look.top + (1 - look.top) * smooth(look.topFrom, look.topTo, v));
  return look.rgb.map(c => k * c);
}

// The glow's bright pass (§1.3): the share of a pixel (sRGB 0..255) that glows
export const bloomKeep = ([r, g, b], look = COZY_LOOK.bloom) => smooth(look.from, look.to, (0.3 * r + 0.59 * g + 0.11 * b) / 255);

// The warmer painted shadow colour: [r, g, b] 0..255 × the warm factors (null = unchanged)
export const warmShadow = (rgb, warm) => (warm ? rgb.map((v, i) => Math.round(v * warm[i])) : rgb);
