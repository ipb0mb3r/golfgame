// src/core/config/motion.js: CZL2, "a world that moves" (artist spec docs/art/cozy/SPEC.md §2, DESIGN §8b "A world that moves").
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: nothing here is read by the physics, the aim or the warnings (colliders never move), so no shot moves.
// The strengths are the ?tune= tunables SWAY, FLAG_WAVE, CLOUD_DRIFT, WIND_FX, WIND_FLUFF, WIND_GUSTS, WIND_GUSTS_FROM,
// WIND_FULL, LIFE, BUTTERFLY_ODDS, WATER_SHIMMER (config/tunables.js; 0 = off). Every effect reads one shared wind
// clock per frame (core/motion.js windState): w = min(1, wind speed / WIND_FULL).
export const MOTION_LOOK = Object.freeze({
  // §2.1 sway. A plant bends by (its height share above `from`)² × `bend` × its height (rad-like share), swinging by
  // SWAY × (0.3 + 0.7 w) and leaning downwind by SWAY × lean × w²; the swing's speed × (0.8 + 0.5 w); `freq` rad/s.
  // Trees bend from the canopy's foot (their trunks stay still); grass, reeds and bushes from the ground.
  sway: Object.freeze({
    calm: 0.3, windK: 0.7, lean: 0.6, speedFrom: 0.8, speedK: 0.5,
    tree: Object.freeze({ bend: 0.04, freq: 1.4 }),   // ≈ 1–3° at the top (WIND_FULL 5: ~3° at 4.5 m/s with a gust), a 3–5 s swing
    grass: Object.freeze({ bend: 0.16, freq: 2.2 }),  // grass reacts more than trees
    props: Object.freeze(['grassTuft', 'reeds', 'flowerBush']), // the small props that sway (library ids)
    canopyLever: 1.6, // an in-play canopy is drawn apart from its trunk: it bends over this × its own height (≈ the tree's)
  }),
  // §2.1 gusts (windy holes only, w > `from`): one every `every` [min, extra] s, `len` s long, adding up to `boost` × the swing
  gust: Object.freeze({ from: 0.4, every: Object.freeze([6, 6]), len: 2, boost: 0.3 }),
  // §2.1 the flag: the wave's speed × (speed0 + speedK w), its size × (amp0 − ampK w) (a strong wind pulls it taut),
  // and at calm it droops by `droop` rad × (1 − w)
  flag: Object.freeze({ speed0: 0.6, speedK: 0.9, amp0: 1.25, ampK: 0.55, droop: 0.22 }),
  // §2 clouds drift with the wind: one screen width (at the puffs' middle distance, the portrait view's width)
  // per `calmS` s at calm → `windyS` s at w = 1. Puffs wrap round the ring, shrinking away near its edge (`edge` share).
  cloud: Object.freeze({ calmS: 240, windyS: 90, hfov: 0.42, edge: 0.18 }),
  // §2.2 B fluff: none under `from` m/s; `min` → `max` specks by w; drifting at `drift` [lo, hi] × the wind speed,
  // bobbing; `box` m square, `ahead` m in front of the camera, `y` [lo, hi] m over the ground; fading within `lineFade`
  // [none, full] m of the line of play and `ballFade` m of the ball
  fluff: Object.freeze({ from: 1, min: 14, max: 44, drift: Object.freeze([0.8, 0.9]), box: 26, ahead: 12, y: Object.freeze([0.4, 3.6]),
    lineFade: Object.freeze([0.4, 1.2]), ballFade: Object.freeze([0.8, 2]) }),
  // what the fluff is, per biome set (colour, size m); a set not listed gets `meadow-day`'s
  fluffKinds: Object.freeze({
    'meadow-day': Object.freeze({ kind: 'dandelion seeds', colour: '#fffdf4', size: 0.16 }),
    'alpine-day': Object.freeze({ kind: 'pale pollen', colour: '#fbf6e2', size: 0.13 }),
    'island-day': Object.freeze({ kind: 'petals', colour: '#ffdbe6', size: 0.17 }),
  }),
  // §2.2 A wisps (owner pick on #263, wind.html ?opt=A): none under `from` m/s; `min` → `max` streaks by w, each
  // living `life` s (faint in and out), `len0` + `lenK` × the wind m long, curling `curl` m, `width` m wide at the middle;
  // sliding at `drift` [lo, hi] × the wind; born in the view: `near` → `far` m ahead of the camera, ± `spread` × the depth across, `y` [lo, hi] m over the
  // ground; at most `alpha` [calm, +w] opaque; the same fades as the fluff (line of play, ball, camera)
  wisps: Object.freeze({ from: 1, min: 3, max: 10, life: 2.4, len0: 2, lenK: 0.45, curl: 0.25, width: 0.05, drift: Object.freeze([0.8, 0.9]),
    near: 6, far: 34, spread: 0.3, y: Object.freeze([1.2, 5]), alpha: Object.freeze([0.3, 0.25]), segs: 12 }),
  // §2.2 C grass gusts: a lighter sheen band rolling over the rough / long grass (ground mask dab share from `grass`
  // [lo, hi]), fading in from WIND_GUSTS_FROM m/s to `full` m/s at `share` of C's own strength; bands `wave` m apart,
  // moving at `speed` × the wind speed; the sheen at most `sheen` toward `tint`
  gusts: Object.freeze({ full: 6, share: 0.7, wave: 18, speed: 0.8, sheen: 0.22, tint: '#fffbe6', grass: Object.freeze([0.42, 0.6]) }),
  // §2 life: butterflies (owner on #263: light blue, 2.5 × the spec's size; was option A, cabbage white) on about BUTTERFLY_ODDS of the Meadows holes (by the hole's id),
  // only under `maxWind` m/s; `count` around flower patches / bushes in the rough, at least `clear` m from the line of
  // play (tee → cup), `wander` m round their spot, `y` m up; span m; colours from the spec
  butterfly: Object.freeze({ sets: Object.freeze(['meadow-day']), maxWind: 6, count: 3, clear: 5, wander: 1.4, y: Object.freeze([0.35, 0.9]), span: 0.275, // m wingspan: 2.5 × the spec's 0.11 (owner on #263)
    near: Object.freeze([6, 40]), ballClear: 2,
    // PM on #263: up to `tee.count` of them flutter in the rough beside the tee, where the player sees them: `ahead` m
    // along the tee's aim (6–15 m from the ball, never behind it, so never between it and the camera), `side` m off
    // the aim line (inside the narrow portrait view, clear of the line), wandering only `wander` m
    tee: Object.freeze({ count: 2, ahead: Object.freeze([7, 8, 10, 12]), side: Object.freeze([2.2, 2.8, 3.4]), wander: 0.6 }),
    // owner on #263: a light sky blue ("common blue"), a thin white edge (`edge` units of a 1-unit wing), a dark body and antennae
    fore: '#8ecbf0', hind: '#a9d8f5', rim: '#ffffff', edge: 0.04, body: '#2f2c30' }),
  // a far flock of 3 birds every `every` [min, extra] s, crossing in `cross` s, `dist` m away, `up` m above the camera
  birds: Object.freeze({ count: 3, every: Object.freeze([30, 30]), cross: 12, dist: 150, up: 26, span: 1.6, colour: '#4a4e5a' }),
  // chimney smoke (Alpine chalet): `puffs` soft sprites rising `rise` m over `life` s, growing from size [lo, hi] m;
  // the chimney's top in the chalet's own frame (core/bigPropShapes.js)
  smoke: Object.freeze({ puffs: 8, rise: 9, life: 6, size: Object.freeze([1.0, 3.2]), alpha: 0.6, colour: '#f4efe8', chimneys: Object.freeze({ chalet: Object.freeze([3.2, 9.5, -1.5]) }) }),
  // water shimmer: small sparkles sliding and twinkling on the water web, `cell` m apart, at most `gain` bright
  shimmer: Object.freeze({ cell: 0.7, gain: 0.55, speed: 0.35, twinkle: 2.2, size: 0.12 }),
});
