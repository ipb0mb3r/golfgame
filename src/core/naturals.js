// VP2: the meadow's natural pieces in play (DESIGN §4 "The great oak, the stump and the log", the artist's owner-approved
// docs/art/meadow-props/SPEC.md §6): what a hole writes for them, the checks, and where their drawing goes. Pure (no
// Three.js, no DOM), tested in tests/naturals.test.js. Their colliders are core/obstacles.js, their shapes
// core/meadowPropShapes.js NATURAL_SHAPES, the drawing game/naturals.js.
// MP2: the mountain's rocks (boulder, slab, crag, cliff) are natural pieces too: their fields, solids and lie are core/rocks.js,
// and the functions below hand them on, so whatever draws or keeps clear of a natural piece takes all seven.
// In a hole's `obstacles` (the kit's greatOak / hollowStump / hollowLog write them):
//   { type: 'tree', look: 'greatOak', x, z, turn?, scale?, trunkR, trunkH, canopyR, canopyH }  a tree with its own look; its
//      sizes are NATURALS.greatOak × scale, so the drawing and the collider can never differ
//   { type: 'stump', x, z, turn?, scale? }   { type: 'log', x, z, turn?, scale? }
//   turn = rad about y, like a big prop's (the log lies along (cos turn, −sin turn)); scale 0.9–1.15 (default 1).
import { NATURALS } from './config.js';
import { NATURAL_SHAPES, NATURAL_PIVOTS } from './meadowPropShapes.js';
import { merge } from './bigPropShapes.js';
import { lieLog } from './obstacles.js';
import { rockOf, rockStones, rockError, rockThings, rockShadow, placeRock } from './rocks.js';

export const GREAT_OAK = 'greatOak';
const OF_TYPE = Object.freeze({ stump: 'hollowStump', log: 'hollowLog' });
// The natural piece an obstacle is ('greatOak' | 'hollowStump' | 'hollowLog', or a rock's look), or null (an ordinary tree, a plain boulder)
export const naturalOf = o => (o?.type === 'tree' ? (o.look === GREAT_OAK ? GREAT_OAK : null) : OF_TYPE[o?.type] ?? rockOf(o));
// The library group a natural piece's drawing is in (src/biomes/library.js)
export const naturalGroup = o => (rockOf(o) ? 'bigRocks' : 'naturals');

// What a hole writes (the course kit re-exports these)
const placed = (o, { turn, scale, onFairway }) => ({ ...o, ...(turn !== undefined && { turn }), ...(scale !== undefined && { scale }), ...(onFairway !== undefined && { onFairway }) });
export const greatOak = (x, z, opts = {}) => placed({ type: 'tree', look: GREAT_OAK, x, z,
  ...Object.fromEntries(Object.entries(NATURALS.greatOak).map(([k, v]) => [k, v * (opts.scale ?? 1)])) }, opts);
export const hollowStump = (x, z, opts = {}) => placed({ type: 'stump', x, z }, opts);
export const hollowLog = (x, z, opts = {}) => placed({ type: 'log', x, z }, opts);
// MP2 (bigBoulder: the kit's boulder(x, z, r) is the plain one)
const rock = look => (x, z, opts = {}) => placed({ type: 'rock', look, x, z }, opts);
export const bigBoulder = rock('boulder');
export const slab = rock('slab');
export const crag = rock('crag');
export const cliff = rock('cliff');

// A piece's shape: { parts: { body, swing? } (merged, m at 1×), roots ([first vertex, after the last] of each root), tris, foot (m at 1×: the farthest point low enough to stand
// on the ground, its roots), size }. Built once.
const SIZES = Object.freeze({ greatOak: 1.5, hollowStump: 0.9, hollowLog: 0.8 }); // = library naturals.<id>.size (tested)
const ROOTS_AT = Object.freeze({ greatOak: 1, hollowStump: 3 }); // which part of the body is its first root
const cache = new Map();
export function naturalShape(id) {
  if (!cache.has(id) && !Object.hasOwn(NATURAL_SHAPES, id)) { // a rock (its drawn size is 1)
    const stones = rockStones(id), body = merge(stones.flatMap(s => s.body));
    cache.set(id, Object.freeze({ parts: { body }, roots: [], tris: body.tris, foot: Math.max(...stones.map(s => Math.hypot(s.x, s.z) + s.r)), size: 1 }));
  }
  if (!cache.has(id)) {
    const parts = Object.fromEntries(Object.entries(NATURAL_SHAPES[id]()).map(([k, v]) => [k, merge(v)])), p = parts.body.positions, R = NATURALS.roots[id], roots = [];
    let foot = 0, at = 0;
    NATURAL_SHAPES[id]().body.forEach((q, i) => { const n = q.positions.length / 3; if (R && i >= ROOTS_AT[id] && i < ROOTS_AT[id] + R.at.length) roots.push([at, at + n]); at += n; });
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] <= 0) foot = Math.max(foot, Math.hypot(p[i], p[i + 2]));
    cache.set(id, Object.freeze({ parts, roots, tris: Object.values(parts).reduce((n, q) => n + q.tris, 0), foot, size: SIZES[id] }));
  }
  return cache.get(id);
}

// The fields of a natural piece (validateHole): → an error message or null. at(x, z) = the surface id there.
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const KEYS = Object.freeze(['type', 'x', 'z', 'turn', 'scale', 'onFairway']);
const NO = Object.freeze({ ob: 'is out of bounds', tee: 'is on the tee', green: 'is on the green', fringe: 'is on the fringe' });
export function naturalError(o, heightAt, at) {
  const id = naturalOf(o);
  if (o?.type === 'rock') return rockError(o, heightAt, at);
  if (!id) return null;
  const keys = id === GREAT_OAK ? [...KEYS, 'look', ...Object.keys(NATURALS.greatOak)] : KEYS, [lo, hi] = NATURALS.scale;
  for (const k of Object.keys(o)) if (!keys.includes(k)) return `(${id}) has an unknown key "${k}" (known: ${keys.join(', ')}; its size comes from scale)`;
  if (o.turn !== undefined && !isNum(o.turn)) return `(${id}).turn must be a number, in radians (got ${o.turn})`;
  if (o.scale !== undefined && !(isNum(o.scale) && o.scale >= lo && o.scale <= hi)) return `(${id}).scale must be ${lo}–${hi} (got ${o.scale})`;
  const k = o.scale ?? 1, no = (x, z, what) => { const s = at(x, z); return NO[s] ? `(${id} at (${o.x}, ${o.z})): ${what} ${NO[s]} at (${x.toFixed(1)}, ${z.toFixed(1)})` : null; };
  if (id === GREAT_OAK) for (const [f, v] of Object.entries(NATURALS.greatOak)) {
    if (Math.abs(o[f] - v * k) > 1e-6 * v) return `(${id}).${f} must be ${+(v * k).toFixed(3)} at scale ${k} (got ${o[f]}): the ball must hit what is drawn, so write it with the kit's greatOak(x, z, { turn, scale })`;
  }
  if (id !== 'hollowLog') { // its trunk's foot all round, and the end of every root
    const r = (id === GREAT_OAK ? NATURALS.greatOak.trunkR : NATURALS.hollowStump.r) * k;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, e = no(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, 'part of its trunk'); if (e) return e; }
    for (const [a, out] of NATURALS.roots[id].at) { const t = a - (o.turn ?? 0), e = no(o.x + Math.cos(t) * out * k, o.z + Math.sin(t) * out * k, 'one of its roots'); if (e) return e; }
    return null;
  }
  // the log: every part of its 15 m, as wide as it is
  const L = NATURALS.hollowLog, ux = Math.cos(o.turn ?? 0), uz = -Math.sin(o.turn ?? 0), n = 16;
  for (let i = 0; i <= n; i++) for (const side of [-1, 0, 1]) {
    const t = (i / n * 2 - 1) * L.half * k, x = o.x + ux * t - uz * side * L.r * k, z = o.z + uz * t + ux * side * L.r * k, e = no(x, z, 'part of the log');
    if (e) return e;
    if (at(x, z) === 'fairway' && o.onFairway !== true) return `(${id} at (${o.x}, ${o.z})): part of the log is on the fairway at (${x.toFixed(1)}, ${z.toFixed(1)}) (set onFairway: true if that is the design)`;
  }
  const lie = lieLog(o, heightAt);
  if (Math.abs(lie.slope) > L.maxSlope) return `(${id} at (${o.x}, ${o.z})): the ground rises ${Math.round(Math.abs(lie.slope) * 100)} % along it (at most ${L.maxSlope * 100} %): turn it more across the slope`;
  if (lie.uneven > L.maxUneven) return `(${id} at (${o.x}, ${o.z})): the ground under it is too uneven (${lie.uneven.toFixed(2)} m between its high and low places, at most ${L.maxUneven} m): it would be half buried. Move or turn it, or level the ground`;
  return null;
}

// Round things small props keep clear of: [{ x, z, r }] (m)
export function naturalThings(o) {
  if (rockOf(o)) return rockThings(o);
  const id = naturalOf(o), k = o.scale ?? 1;
  if (id !== 'hollowLog') return [{ x: o.x, z: o.z, r: naturalShape(id).foot * SIZES[id] * k }];
  const L = NATURALS.hollowLog, n = 8;
  return Array.from({ length: n + 1 }, (_, i) => { const t = (i / n * 2 - 1) * (L.half - 1) * k; return { x: o.x + Math.cos(o.turn ?? 0) * t, z: o.z - Math.sin(o.turn ?? 0) * t, r: L.r * k * 1.15 }; });
}
// What a natural piece's painted soft shadow lies under (core/ground.js): the oak its wide crown (as every tree), the stump
// a round foot, the log a long, narrow line
export function naturalShadow(o) {
  if (rockOf(o)) return rockShadow(o);
  const k = o.scale ?? 1, id = naturalOf(o);
  if (id === GREAT_OAK) return { x: o.x, z: o.z, r: o.canopyR };
  if (id === 'hollowStump') return { x: o.x, z: o.z, r: NATURALS.hollowStump.r * 1.4 * k };
  const L = NATURALS.hollowLog, x = Math.cos(o.turn ?? 0) * (L.half - L.r) * k, z = -Math.sin(o.turn ?? 0) * (L.half - L.r) * k;
  return { pts: [[o.x - x, o.z - z], [o.x + x, o.z + z]], r: L.r * 1.2 * k };
}
// Where a planted tree may stand on a hole with natural pieces: (x, z) → true; null when there are none. Clear of the oak's
// crown and of the log and the stump by `clear` m, so they stay the thing one sees.
export function clearOfNaturals(obstacles, clear) {
  const things = (obstacles ?? []).filter(naturalOf).flatMap(o => (naturalOf(o) === GREAT_OAK ? [{ x: o.x, z: o.z, r: o.canopyR }] : naturalThings(o)));
  return things.length ? (x, z) => things.every(t => Math.hypot(x - t.x, z - t.z) > t.r + clear) : null;
}

// Where a piece is drawn, from its collider c and its data o: { id, x, y, z (the origin of `positions`), turn, scale (the
// drawn size), body: { positions (m, turned, sized), indices, w, lo, hi, tris }, swing: null | { part (as built, about its
// own top), at (its top: m from the origin) }, radius (m: the farthest drawn point) }.
// A trunk's foot follows the ground, and each root's outer end does, as its solid bar does (obstacles.js rootsOf), so no gap
// shows under them on a slope; the log lies as its collider does.
export function placeNatural(c, o, heightAt) {
  const id = naturalOf(o), shape = naturalShape(id), scale = shape.size * (o.scale ?? 1), turn = o.turn ?? 0;
  if (rockOf(o)) { const { positions, radius } = placeRock(c, o, shape.parts.body.positions, heightAt); return { id, x: c.x, y: c.y0, z: c.z, turn, scale, radius, body: { ...shape.parts.body, positions }, swing: null }; }
  const cy = Math.cos(turn), sy = Math.sin(turn), log = c.type === 'log', axis = NATURALS.hollowLog.axis * (o.scale ?? 1), cp = log ? Math.cos(c.pitch) : 1, sp = log ? Math.sin(c.pitch) : 0;
  const y0 = log ? c.y : c.y0, foot = 0.5; // the ground's rise and fall is taken over up to `foot` m (at 1×) of the trunk
  const put = (x, y, z) => {
    x *= scale; y *= scale; z *= scale;
    if (log) { const up = y - axis; [x, y] = [x * cp - up * sp, x * sp + up * cp]; }
    return [x * cy + z * sy, y, -x * sy + z * cy];
  };
  const p = shape.parts.body.positions, positions = new Array(p.length), rise = new Map(); // vertex of a root → how much it goes up
  shape.roots.forEach(([from, to], k) => { const b = c.roots[k].b, up = heightAt(b.x, b.z) - y0; for (let i = from; i < to; i++) rise.set(i, i < (from + to) / 2 ? 0 : up); });
  let radius = 0;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = put(p[i], p[i + 1], p[i + 2]);
    const share = log ? 0 : Math.min(1, Math.max(0, 1 - p[i + 1] / foot));
    positions[i] = x; positions[i + 1] = rise.has(i / 3) ? y + rise.get(i / 3) : share ? y + share * (heightAt(c.x + x, c.z + z) - y0) : y; positions[i + 2] = z;
    radius = Math.max(radius, Math.hypot(x, positions[i + 1], z));
  }
  const pivot = NATURAL_PIVOTS[id]?.swing;
  return { id, x: c.x, y: y0, z: c.z, turn, scale, radius, body: { ...shape.parts.body, positions }, swing: pivot ? { part: shape.parts.swing, at: put(...pivot) } : null };
}
