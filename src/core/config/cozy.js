// src/core/config/cozy.js: the cozy finishing pass (CZL1, artist spec docs/art/cozy/SPEC.md §1, DESIGN §8b).
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: nothing here is read by the physics, the aim or the warnings, so no shot moves.
// The strengths are the ?tune= tunables COZY, GRADE_WARMTH, VIGNETTE, BLOOM, HAZE, SHADOW_BLOB (config/tunables.js;
// their defaults = preset C, owner pick C, 2026-12-18). The numbers below are the spec's recipe (mockup.html paint()), 0..255 colour
// steps on the sRGB scale unless said otherwise.
export const COZY_LOOK = Object.freeze({
  // §1.1 warm split tone, × GRADE_WARMTH: gold into the highlights (weight smoothstep(hiFrom, hiTo, luma)), warm brown
  // into the shadows (weight (1 − luma)²), a small saturation lift; the blue sky gets only `skyKeep` of it (a pixel is
  // sky by smoothstep(skyFrom, skyTo, (b − max(r, g)) / 255)); blue × (1 − blueDim × w)
  grade: Object.freeze({ hi: Object.freeze([20, 9, -16]), lo: Object.freeze([10, 4, -2]), hiFrom: 0.45, hiTo: 1, sat: 0.08, blueDim: 0.03, skyFrom: 0.04, skyTo: 0.2, skyKeep: 0.15 }),
  // §1.2 vignette, × VIGNETTE: up to `max` darker; a wide ellipse (y × aspect × `squash`), from `from` to `to` of the
  // half-diagonal; at the top only `top` of the strength (ramping to full from y `topFrom` to `topTo` of the height,
  // 0 = top); warm brown: red / green / blue darken by these shares
  vignette: Object.freeze({ max: 0.5, squash: 0.55, from: 0.55, to: 1.45, top: 0.35, topFrom: 0.1, topTo: 0.5, rgb: Object.freeze([0.8, 0.9, 1]) }),
  // §1.3 glow, × BLOOM: the bright parts (luma from `from` to `to`) at 1 / `scale` of the screen, blurred (two passes of
  // 9 taps `step` texels apart), screen-blended at `gain` × BLOOM; blue × `blue` in the bright pass (a warmer glow)
  bloom: Object.freeze({ scale: 4, from: 0.72, to: 0.95, blue: 0.9, gain: 1.1, step: 1.2 }),
  // §1.5 painted shadows, × SHADOW_BLOB: the warmer tint (the set's `shadow` × these, meadow #356a40 → ~#2f5a33);
  // scenery trees: a canopy of `sceneryR` m × the spot's size; big props: `bigK` × their footprint; small props
  // (only these pieces): `smallR` m × their scale; bunker lips: the sand within `lipBand` m of the grass edge
  // darkened by up to `lipDark`
  shadow: Object.freeze({ warm: Object.freeze([0.89, 0.85, 0.8]), sceneryR: 2.6, bigK: 0.9, smallR: Object.freeze({ flowerBush: 0.55, flatStone: 0.45 }), lipBand: 0.9, lipDark: 0.15 }),
});

// §1.4 the warm haze the distance fog is blended toward by HAZE, per biome set id. The artist will move these to a
// `hazeTint` palette key in the biome files (SPEC §1.4 follow-up); a set not listed keeps its fog.
export const HAZE_TINTS = Object.freeze({ 'meadow-day': '#ffe8c4', 'alpine-day': '#fae9d6', 'island-day': '#ffecca' });

// The spec's presets (§1.6), for the owner's compare links and the tests. C is the default (owner pick C, 2026-12-18).
export const COZY_PRESETS = Object.freeze({
  A: Object.freeze({ GRADE_WARMTH: 0.35, VIGNETTE: 0.25, BLOOM: 0.25, HAZE: 0.3 }),
  B: Object.freeze({ GRADE_WARMTH: 0.6, VIGNETTE: 0.4, BLOOM: 0.45, HAZE: 0.5 }),
  C: Object.freeze({ GRADE_WARMTH: 0.9, VIGNETTE: 0.6, BLOOM: 0.7, HAZE: 0.75 }),
});

// CZL3: reward moments (artist spec docs/art/cozy/SPEC.md §3, the reference trail.html ?opt=soft and ?opt=B; DESIGN §8b
// "Reward moments"). Looks only. The strengths are the ?tune= tunables TRAIL_STYLE, TRAIL_WIDTH, TRAIL_FADE, RAINBOW,
// FLAG_WIGGLE (config/tunables.js); the recipe numbers are here.
export const TRAIL_LOOK = Object.freeze({
  // §3.1 the soft ribbon: cream, `opacity` at the head → 0 at the tail (× √ of the share along the trail), the width
  // TRAIL_WIDTH × the ball's diameter at the head tapering to 0 at the tail, never thinner on screen than `minPx` px at
  // the head (a far flight stays visible) and never wider than `maxPx` px anywhere (the start of a flight passes right by
  // the camera), faded out nearer the camera than `nearFrom` → `nearTo` m; up to `maxSamples` of the recorded flight
  // samples (the rest are skipped evenly)
  soft: Object.freeze({ colour: '#fff8ea', opacity: 0.85, minPx: 2, maxPx: 10, nearFrom: 2, nearTo: 9, maxSamples: 160 }),
  // §3.2 the rainbow on a "Perfect!" shot (owner pick B, flowing colour): a pastel hue running `cycles` times through
  // the rainbow along the trail, drifting `drift` °/s, HSL saturation `sat` and lightness `light`, `width` × the soft
  // ribbon's width, `opacity` at the head; the warm glow round the flying ball: `size` × the ball's radius (at least
  // `minPx` px), `colour`, at most `opacity`
  rainbow: Object.freeze({ cycles: 1.44, drift: 200, sat: 0.95, light: 0.74, width: 1.1, opacity: 0.95,
    glow: Object.freeze({ size: 3, minPx: 9, colour: '#fff8dc', opacity: 0.7 }) }),
  // §3.3 the flag's happy wobble when the ball drops: `amp` rad, `hz` swings a second, damped over `decay` s, done after
  // `dur` s; the glow (§1.3, where it is on) rises by up to `bloomAdd` (× BLOOM) over `bloomS` s
  wiggle: Object.freeze({ dur: 0.6, amp: 0.16, hz: 3.2, decay: 0.25, bloomAdd: 0.35, bloomS: 0.8 }),
});
