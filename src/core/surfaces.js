// How each surface treats the ball (DESIGN.md §4).
// rest = bounce height kept, keep = speed kept on a bounce, decel = rolling friction (m/s²).
// The lie (S11, DESIGN §3 "Lie"): maxPower = power cap for a shot from here (the top of the meter),
// sweetScale = multiplies SWEET (the accuracy window). Clubs may override both (clubs.js lieOverrides).
// shape (Phase BC) = how much of the impact point's shaping (curve, height) this lie allows, 0..1.
// Water and OB are penalties.
// These base values are hole 1's. A hole changes them through `surfaceOverrides`.
// Frozen: nothing changes the base table at run time (Gate A A5). A hole changes values through
// `surfaceOverrides`, a ?tune= link through the lie-tune layer below.
//
// L3 (S5): the ONE surface registry. A row is a surface's physics (the values above) plus its `look`; every other
// per-surface table derives from it (tests/surface-registry.test.js checks each one lists every surface):
//   look.kind    its drawn ground kind's index (core/ground.js KINDS; the shader's surface mask stores it: never
//                renumber a kind, a new surface takes the next free index after the drawn-only bands)
//   look.paint   the palette key it is painted with (core/ground.js KIND_KEYS, game/coursePainter.js SURFACE_KEYS)
//   look.striped true = painted with its own pattern (fairway mowing stripes, the green's style), `paint` is its main shade
//   look.ring    the minimap: a tree's or boulder's dot on this surface gets a ring in this palette key (game/hud.js)
// Adding a surface (snow, mud, ...) = one row here, its palette key in the biome sets (core/biome.js PALETTE_KEYS or
// OPTIONAL_PALETTE_KEYS) and its ground recipe (config/ground.js GROUND_LOOK.kinds).
export const SURFACE_REGISTRY = deepFreeze({
  tee:     { name: 'Tee box', rest: .30, keep: .40, decel: 2.4, maxPower: 1,    sweetScale: 1.2, shape: 1, look: { kind: 3, paint: 'tee' } },
  fairway: { name: 'Fairway', rest: .30, keep: .42, decel: 2.4, maxPower: 1,    sweetScale: 1,   shape: 1, look: { kind: 2, paint: 'fairwayA', striped: true } },
  fringe:  { name: 'Fringe',  rest: .25, keep: .36, decel: 3.2, maxPower: .95,  sweetScale: 1,   shape: 1, look: { kind: 4, paint: 'fringe' } },
  green:   { name: 'Green',   rest: .22, keep: .32, decel: 0.7, maxPower: 1,    sweetScale: 1.5, shape: 1, look: { kind: 5, paint: 'greenA', striped: true } }, // S17: faster green, decel 1.1 → 0.7
  rough:   { name: 'Rough',   rest: .15, keep: .22, decel: 5.5, maxPower: .85,  sweetScale: .7,  shape: .5, look: { kind: 1, paint: 'rough' } },
  sand:    { name: 'Bunker',  rest: .02, keep: .06, decel: 18,  maxPower: .5,   sweetScale: .4,  shape: .3, look: { kind: 6, paint: 'sand' } },  // S17: harder, .6/.5 → .5/.4
  // K1: hard ground (a rock outcrop, scree or a cart path): big bounce and a long roll, and a "thin" lie
  rock:    { name: 'Rock',    rest: .55, keep: .75, decel: 1.8, maxPower: .9,  sweetScale: .8,  shape: .7, look: { kind: 8, paint: 'rock' } },
  // S24 (owner 2026-11-24: "really hard for accuracy and does not go really far with power"): thick, long grass.
  // Owner picked option C (2026-11-24: "player should not land in deep rough"): a punch-out lie; tune with ?tune=deepRough.maxPower:0.35. No club override (the sand wedge's is bunker only).
  // Its paint is the optional key roughDeep (palette `deepRough` is the ground beyond OB, an older name); on the
  // minimap a dot on it is ringed in the rough's colour (X26: minimapTree/rough, minimapRock/rough keep them apart)
  deepRough: { name: 'Deep rough', rest: .08, keep: .12, decel: 9, maxPower: .30, sweetScale: .25, shape: .1, look: { kind: 12, paint: 'roughDeep', ring: 'rough' } },
  water:   { name: 'Water', penalty: true, look: { kind: 7, paint: 'water' } },
  ob:      { name: 'Out of bounds', penalty: true, look: { kind: 0, paint: 'deepRough' } },
});
// The physics table: the registry without the looks (the same values, in the same order, as before L3)
export const BASE_SURFACES = deepFreeze(Object.fromEntries(Object.entries(SURFACE_REGISTRY).map(([id, { look, ...physics }]) => [id, { ...physics }])));
// The looks alone, by surface id
export const SURFACE_LOOKS = deepFreeze(Object.fromEntries(Object.entries(SURFACE_REGISTRY).map(([id, r]) => [id, { ...r.look }])));

// The one place that decides a surface's values for a hole and weather.
// Phase 5 (rain) adds the wetness rules here; with no weather it is base + hole overrides.
// Order: base table → the hole's surfaceOverrides → ?tune= lie values (a tuned value always wins,
// so the TUNED badge never lies).
export function getEffectiveSurface(id, hole = {}, weather = hole.weather) {
  const base = BASE_SURFACES[id];
  if (!base) throw new Error(`unknown surface "${id}"`);
  const over = (hole.surfaceOverrides && hole.surfaceOverrides[id]) || {};
  void weather; // wetness is applied in Phase 5 (W2)
  const out = { id, ...base, ...over };
  for (const key of Object.keys(SURFACE_RANGES)) {
    const t = lieTune(`${id}.${key}`);
    if (t !== undefined) out[key] = t;
  }
  return out;
}

// All surfaces for a hole, resolved once (the physics reads this table every step).
export function makeSurfaceTable(hole = {}, weather = hole.weather) {
  const out = {};
  for (const id of Object.keys(BASE_SURFACES)) out[id] = getEffectiveSurface(id, hole, weather);
  return out;
}

// The lie values a ?tune= link may change (X8), with their ranges: <surface>.maxPower, <surface>.sweetScale
// and <club>.<surface>.<value> for a club override (e.g. sw.sand.maxPower).
export const LIE_RANGES = Object.freeze({ maxPower: Object.freeze({ min: 0.1, max: 1 }), sweetScale: Object.freeze({ min: 0.2, max: 3 }),
  shape: Object.freeze({ min: 0, max: 1 }) }); // Phase BC: share of the impact point's shaping this lie allows (core/shape.js)
// S17: a surface's physics values may be tuned too (<surface>.decel, .keep, .rest; e.g. green.decel:0.6),
// with these ranges. Like a lie value, a tuned value wins over a hole's surfaceOverrides.
export const PHYSICS_RANGES = Object.freeze({
  decel: Object.freeze({ min: 0.2, max: 30 }),  // rolling friction, m/s²
  keep: Object.freeze({ min: 0, max: 1 }),      // speed kept on a bounce
  rest: Object.freeze({ min: 0, max: 1 }),      // bounce height kept
});
export const SURFACE_RANGES = Object.freeze({ ...LIE_RANGES, ...PHYSICS_RANGES });

// The lie-tune layer (Gate A A5): tuned surface values (lie and, since S17, physics) by name, e.g. 'rough.maxPower' → 0.8 or
// 'sw.sand.maxPower' → 0.9. Read by getEffectiveSurface (surface values, when a hole's surface
// table is made, i.e. when the hole starts) and by clubs.lieFor (club values). Only tune.js writes it.
const LIE_TUNES = new Map();
export const lieTune = name => LIE_TUNES.get(name);
export function setLieTune(name, value) { LIE_TUNES.set(name, value); }
export function clearLieTunes() { LIE_TUNES.clear(); }

export function deepFreeze(o) {
  for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v);
  return Object.freeze(o);
}
