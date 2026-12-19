// CZL3: reward moments, their pure part (DESIGN §8b "Reward moments", artist spec docs/art/cozy/SPEC.md §3; the
// reference is docs/art/cozy/trail.html ?opt=soft and ?opt=B). No Three.js, no DOM.
// Which trail a shot gets (from its 'launch' event), the ribbon's taper and opacity along the trail, the rainbow's
// colour, the fade after landing, and the flag's wiggle when the ball drops. src/game/props.js draws them.
// Looks only: nothing here changes a collider, heightAt, surfaceAt, the aim or the warnings, so no shot moves.
import { TRAIL_LOOK, TUNE } from './config.js';
import { cozyOn } from './cozy.js';
import { clamp01 } from './vec.js';

export const PERFECT_LABEL = 'Perfect!'; // core/swing.js shotLabel's top grade

// The trail a shot draws, from its 'launch' event payload ({ kind, label }, core/events.js):
//   'line'    the 1-px line of before (COZY:0 or TRAIL_STYLE:0)
//   'rainbow' a "Perfect!" full shot (never "Nice shot!", never a putt) with RAINBOW on, TRL1: its power click not a grace (MAX!)
//             click and |acc| <= RAINBOW_SWEET × the sweet half-width (the middle of the zone)
//   'ribbon'  every other shot (the soft cream ribbon)
// A putt rolls (it records no flight samples), so its kind only matters for the rainbow rule.
export function trailKind(launch, tune) {
  if (!cozyOn(tune) || !(tune.TRAIL_STYLE >= 0.5)) return 'line';
  const perfect = launch?.kind !== 'putt' && launch?.label === PERFECT_LABEL;
  // TRL1: and a middle-of-the-zone, on-time shot: not a late "MAX!" grace click, and |acc| within RAINBOW_SWEET of the sweet half-width
  const centred = launch?.grace !== true && Math.abs(launch?.acc ?? 0) <= tune.RAINBOW_SWEET * (launch?.sweet ?? Infinity);
  return perfect && centred && tune.RAINBOW >= 0.5 ? 'rainbow' : 'ribbon';
}

// The ribbon's half-width share at u (0 = the tail, the start of the flight; 1 = the head, at the ball): tapers to 0
export const trailTaper = u => clamp01(u);

// The ribbon's opacity at u: `head` (TRAIL_LOOK soft / rainbow opacity) × √u, × fade (0..1, trailFade)
export const trailAlpha = (u, head, fade = 1) => head * Math.sqrt(clamp01(u)) * clamp01(fade);

// How much of the ribbon is left `s` s after the ball landed (s < 0 = still flying): 1 → 0 over fadeS s
export const trailFade = (s, fadeS) => (s <= 0 ? 1 : fadeS > 0 ? clamp01(1 - s / fadeS) : 0);

// The ribbon's half-width (m) at the head: TRAIL_WIDTH × the ball's diameter / 2 (× the rainbow's `width`), but never
// under `minPx` px on screen; pxSize = the size of one screen pixel (m) at the ball's distance
export function headHalfWidth(kind, ballR, tune, pxSize = 0, look = TRAIL_LOOK) {
  const w = tune.TRAIL_WIDTH * ballR * (kind === 'rainbow' ? look.rainbow.width : 1);
  return Math.max(w, (look.soft.minPx * pxSize) / 2);
}

// The ribbon's half-width (m) at a point of it: the head's (headHalfWidth) × the taper at u, but never wider on screen
// than `maxPx` px (pxSize = one screen pixel in m at that point's distance)
export const halfWidthAt = (headHw, u, pxSize, look = TRAIL_LOOK) => Math.min(headHw * trailTaper(u), (look.soft.maxPx * pxSize) / 2);

// The ribbon's opacity share at d m from the camera: 0 nearer than nearFrom → 1 from nearTo (the start of a flight
// passes right by the camera, where even a thin ribbon fills the screen)
export function nearFade(d, look = TRAIL_LOOK) {
  const x = clamp01((d - look.soft.nearFrom) / (look.soft.nearTo - look.soft.nearFrom));
  return x * x * (3 - 2 * x);
}

// HSL (h in degrees, s and l 0..1) → sRGB [r, g, b] 0..1, as CSS hsl()
export function hslRgb(h, s, l) {
  const hh = (((h % 360) + 360) % 360) / 30, a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + hh) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}

// The rainbow's hue (°) at u along the trail, `t` s after the launch: `cycles` times round the rainbow along the trail,
// drifting `drift` °/s (trail.html B: hsl(u × 520 + T × 200, 95 %, 74 %))
export const rainbowHue = (u, t, look = TRAIL_LOOK.rainbow) => (((u * look.cycles * 360 + t * look.drift) % 360) + 360) % 360;

// The trail's sRGB colour [r, g, b] 0..1 at u, t s after the launch: cream for the ribbon, the pastel rainbow for B
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const CREAM = hex(TRAIL_LOOK.soft.colour);
export function trailColour(kind, u, t, look = TRAIL_LOOK) {
  if (kind !== 'rainbow') return CREAM;
  return hslRgb(rainbowHue(u, t, look.rainbow), look.rainbow.sat, look.rainbow.light);
}

// The head opacity of a trail kind
export const trailHead = (kind, look = TRAIL_LOOK, tune = TUNE) => (kind === 'rainbow' ? look.rainbow.opacity : tune.TRAIL_OPACITY);

// The j-th sample a ribbon draws of n recorded ones when it draws at most max: spread evenly, always the first and
// the last (n <= max: every one)
export const trailPick = (j, n, max) => (n <= max ? j : Math.round((j * (n - 1)) / (max - 1)));
export const trailPicks = (n, max) => Array.from({ length: Math.min(n, max) }, (_, j) => trailPick(j, n, max));

// §3.3 the flag's wobble angle (rad) s s after the ball dropped: a damped swing, 0 before and after (`dur` s)
export function flagWiggle(s, look = TRAIL_LOOK.wiggle) {
  if (!(s >= 0) || s >= look.dur) return 0;
  const end = 1 - s / look.dur; // eases to exactly 0 at the end, so the stick never snaps
  return look.amp * Math.exp(-s / look.decay) * Math.sin(2 * Math.PI * look.hz * s) * end;
}

// §3.3 the glow's lift s s after the ball dropped: × BLOOM added, a soft bump 0 → bloomAdd → 0 over bloomS s
export function wiggleGlow(s, look = TRAIL_LOOK.wiggle) {
  if (!(s >= 0) || s >= look.bloomS) return 0;
  return look.bloomAdd * Math.sin((Math.PI * s) / look.bloomS);
}

// Whether a holed ball wiggles the flag (FLAG_WIGGLE on, COZY on)
export const wiggleOn = tune => cozyOn(tune) && tune.FLAG_WIGGLE >= 0.5;
