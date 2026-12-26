// AP7e: big props placed by hand (DESIGN §8b "Big props", docs/art/big-props/SPEC.md §4 / §6). Pure (no Three.js,
// no DOM), tested in tests/big-props.test.js. A hole lists them in `scenery.bigProps: [{ id, x, z, turn, scale }]`
// (optional: a hole with none is normal); the hole's biome set says which pieces it offers (`bigProps`). Looks only:
// no collider, no physics, never hidden by the small-props ball rule (they stand well beyond OB).
//   id = a library bigProps piece, x / z = the foot centre (m), turn = rad about y (0 = the front faces +z, toward
//   the tee end; like Three.js rotation.y), scale = the size (the piece's `scale` range in the library, default 1).
import { BIG_PROPS, TUNABLES } from './config.js';
import { bigPropShape } from './bigPropShapes.js';
import { placePoint, placeOutline, inPlayUnder, inPlayError } from './footprint.js';
import { COW_ID, COW_KEYS, cowsFormatError, cowFenceError, cowGroundY, cowRestPitch } from './cows.js';

export const BIG_PROP_KEYS = Object.freeze(['id', 'x', 'z', 'turn', 'scale']);
// AP7i: a big prop may also say pose / pattern (a cow only: core/cows.js)
const BIG_PROP_ALL_KEYS = Object.freeze([...BIG_PROP_KEYS, ...COW_KEYS]);
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const pickId = p => (typeof p === 'string' ? p : p?.id);

// The format of a hole's scenery.bigProps (validateHole), then the cow rules that need no set (AP7i: pose / pattern
// only on a cow and known, ≤ COW.maxPerHole cows): → an error message or null
export const bigPropsFormatError = list => placedFormatError(list, 'bigProps', BIG_PROP_ALL_KEYS) ?? cowsFormatError(list);
// The format of a list of hand-placed props { id, x, z, turn, scale } (scenery.bigProps, AP7g scenery.eventProps)
export function placedFormatError(list, field, keys = BIG_PROP_KEYS) {
  if (list === undefined) return null;
  if (!Array.isArray(list)) return `scenery.${field} must be a list of { id, x, z, turn, scale }`;
  for (const [i, p] of list.entries()) {
    const where = `scenery.${field}[${i}]`;
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id) return `${where} must be { id, x, z, turn, scale } with a piece id`;
    for (const k of Object.keys(p)) if (!keys.includes(k)) return `${where} (${p.id}) has an unknown key "${k}" (known: ${keys.join(', ')})`;
    for (const k of ['x', 'z']) if (!isNum(p[k])) return `${where} (${p.id}).${k} must be a number (got ${p[k]})`;
    for (const k of ['turn', 'scale']) if (p[k] !== undefined && !isNum(p[k])) return `${where} (${p.id}).${k} must be a number (got ${p[k]})`;
  }
  return null;
}

// The OB stakes' box { x0, x1, z0, z1 } (the stakes stand on the OB line; the far end is the last stake row)
export function obBoxOf(stakes) {
  const xs = stakes.xs ?? [-stakes.x, stakes.x];
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(stakes.z0, stakes.z1), z1: Math.max(stakes.z0, stakes.z1) };
}
// m from (x, z) to the box (0 inside it)
export const toBox = (b, x, z) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
// A prop's footprint radius (m): its shape's farthest point from the foot's axis × its scale
export const footprintOf = p => bigPropShape(p.id).radius * (p.scale ?? 1);
// VP1: where a drawn piece (p.scale = the effective scale) breaks the OB rule of its library entry, or null:
//   ob: 'edge' (the walls and the gate): in-play ground under its real outline or within BIG_PROPS.edgeClear m of it
//   (core/footprint.js inPlayUnder), wherever it stands to the stakes; otherwise: its footprint circle comes within
//   BIG_PROPS.obClear m of the OB stakes' box → { near: m from the box }
export const atRealEdge = (piece) => piece.ob === 'edge';
function obBreach(hole, piece, p, box) {
  if (atRealEdge(piece)) return inPlayUnder(hole.surfaceAt, placeOutline(p, bigPropShape(p.id).outline), BIG_PROPS.edgeClear, BIG_PROPS.edgeStep);
  const near = toBox(box, p.x, p.z);
  return near < footprintOf(p) + BIG_PROPS.obClear ? { near } : null;
}

// The placement rules that need the set and the library (src/holes/sets.js checkHoleLooks, readyHole): every id is
// a library piece that the set offers (its `bigProps`), the scale is in the piece's range, and the footprint stays
// outside the OB box grown by BIG_PROPS.obClear, or (VP1, a piece with ob: 'edge') all of it on out-of-bounds ground; AP7i: every cow's footprint stays COW.fenceClear m from every fence
// leg. list = the props (the hole's scenery.bigProps, or a dev overlay), set = the biome set (as written or resolved),
// fences = the hole's fences (default its scenery.fences; a dev overlay's with it). → an error message or null.
// field = what to call the list in an error (MP1: the cableway's towers are checked here too, scenery.cableway.towers).
export function bigPropsError(hole, list, set, library, fences = hole.scenery?.fences, field = 'bigProps') {
  if (!list?.length) return null;
  const offered = (set.bigProps ?? []).map(pickId), box = obBoxOf(hole.scenery.stakes);
  for (const [i, p] of list.entries()) {
    const where = `scenery.${field}[${i}] (${p.id})`, piece = library.bigProps[p.id];
    if (!piece) return `${where} is not a big-prop piece (the library's bigProps: ${Object.keys(library.bigProps).join(', ')})`;
    if (!offered.includes(p.id)) return `${where}: biome set "${set.id}" does not offer it (its bigProps: ${offered.join(', ') || 'none'})`;
    const s = p.scale ?? 1, [lo, hi] = piece.scale;
    if (s < lo || s > hi) return `${where}.scale must be ${lo}–${hi} (got ${s})`;
    const drawn = { ...p, scale: s * piece.size * TUNABLES.BIG_PROP_SCALE.def }, r = footprintOf(drawn), breach = obBreach(hole, piece, drawn, box); // at the piece's size × the default BIG_PROP_SCALE, so a placement that would be clipped at runtime fails here
    if (!breach) continue;
    if (atRealEdge(piece)) return inPlayError(`${where} at (${p.x}, ${p.z})`, breach, BIG_PROPS.edgeClear);
    return `${where} at (${p.x}, ${p.z}): its footprint (${r.toFixed(1)} m) comes within ${BIG_PROPS.obClear} m of the OB box (it is ${breach.near.toFixed(1)} m from it; needs ${(r + BIG_PROPS.obClear).toFixed(1)})`;
  }
  return cowFenceError(list, fences, p => footprintOf({ ...p, scale: (p.scale ?? 1) * library.bigProps[p.id].size * TUNABLES.BIG_PROP_SCALE.def }));
}

// The drawn size (looks only): every prop's scale × its piece's `size` (library.bigProps.<id>.size, the owner's
// per-piece pick) × mult (the BIG_PROP_SCALE tunable, a multiplier on the piece sizes, default 1). A prop whose
// scaled footprint would break its OB rule (obBreach: the box, or the real edge) is left out (the static check,
// bigPropsError, uses the default mult). library = src/biomes/library.js LIBRARY (passed in, core stays free of data).
// → { keep: [props with the effective scale], clipped: [the props left out, as asked] }
export function scaleBigProps(hole, list, mult, library) {
  if (!list.length) return { keep: list, clipped: [] };
  const box = obBoxOf(hole.scenery.stakes), keep = [], clipped = [];
  for (const p of list) {
    const q = { ...p, scale: (p.scale ?? 1) * library.bigProps[p.id].size * mult };
    if (obBreach(hole, library.bigProps[p.id], q, box)) clipped.push(p); else keep.push(q);
  }
  return { keep, clipped };
}

// The props to draw with this set: the ones it offers. A dev ?biome= override to a set that doesn't offer a hole's
// prop skips that prop (never fails the visit). → { keep: [props], skipped: [props] }
export function bigPropsFor(list, offered) {
  const ids = (offered ?? []).map(pickId), keep = [], skipped = [];
  for (const p of list ?? []) (ids.includes(p.id) ? keep : skipped).push(p);
  return { keep, skipped };
}

// AP7i: a cow → { id, x, y, z, turn, scale, pose, pattern, pitch (the head's rest pitch: core/cows.js cowRestPitch) }
function placeCow(p, heightAt) {
  const q = { id: p.id, x: p.x, z: p.z, turn: p.turn ?? 0, scale: p.scale ?? 1, pose: p.pose ?? 'stand', pattern: p.pattern ?? 0 };
  q.y = cowGroundY(q, heightAt);
  return { ...q, pitch: cowRestPitch(q, heightAt) };
}
// VP1: the lowest ground under a long piece's rectangle, read about every BIG_PROPS.edgeStep m
function lowestUnder(p, heightAt) {
  const { x0, x1, z0, z1 } = bigPropShape(p.id).rect, s = p.scale ?? 1;
  const nx = Math.ceil((x1 - x0) * s / BIG_PROPS.edgeStep), nz = Math.ceil((z1 - z0) * s / BIG_PROPS.edgeStep);
  let y = Infinity;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) y = Math.min(y, heightAt(...placePoint(p, x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz)));
  return y;
}
// VP1: a drawn (placed) big prop as a box for core/nearProps.js
export function propBox(p) {
  const { rect, height } = bigPropShape(p.id), k = p.scale;
  return { x: p.x, z: p.z, turn: p.turn, x0: rect.x0 * k, x1: rect.x1 * k, z0: rect.z0 * k, z1: rect.z1 * k, y0: p.y, y1: p.y + height * k, open: false };
}
// VP1: what a drawn big prop's painted soft shadow lies under (core/ground.js blobShadows): a round blob of k × its
// footprint, as always, or for a long piece a line { pts: [a, b], r }: r = k × its half depth, along its length
export function propShadow(p, k) {
  const { rect, long } = bigPropShape(p.id);
  if (!long) return { x: p.x, z: p.z, r: k * footprintOf(p) };
  const half = (rect.z1 - rect.z0) / 2, z = (rect.z0 + rect.z1) / 2; // (every long piece lies along x)
  return { pts: [placePoint(p, rect.x0 + half, z), placePoint(p, rect.x1 - half, z)], r: k * half * p.scale };
}
// Each prop dropped onto the terrain: y = the lowest heightAt under its footprint (the centre and BIG_PROPS.drop's
// rings; VP1: a long piece reads its own rectangle instead), so it never floats (a sunk foot is fine). radiusOf = the footprint (AP7g: the event props' own).
// → [{ id, x, y, z, turn, scale }]
export function placeBigProps(list, heightAt, radiusOf = footprintOf) {
  const { rings, perRing } = BIG_PROPS.drop;
  return list.map(p => {
    if (p.id === COW_ID) return placeCow(p, heightAt); // AP7i: a cow stands on its hooves, its grazing head clear of the grass
    if (radiusOf === footprintOf && bigPropShape(p.id).long) return { id: p.id, x: p.x, y: lowestUnder(p, heightAt) - BIG_PROPS.longSink, z: p.z, turn: p.turn ?? 0, scale: p.scale ?? 1 };
    const r = radiusOf(p);
    let y = heightAt(p.x, p.z);
    for (const f of rings) for (let k = 0; k < perRing; k++) {
      const a = (k / perRing) * Math.PI * 2;
      y = Math.min(y, heightAt(p.x + Math.cos(a) * r * f, p.z + Math.sin(a) * r * f));
    }
    return { id: p.id, x: p.x, y, z: p.z, turn: p.turn ?? 0, scale: p.scale ?? 1 };
  });
}

// Where no scenery tree may stand (the Mountain holes' forest fills everything beyond OB, so a prop would stand
// inside it, hidden): within `clear` m of a prop's footprint, and in a sight corridor as wide as the footprint from
// the prop toward `toward` (the tee), so the prop shows from the course. (x, z) → true when a tree may stand there;
// null when there are no props (nothing to test). radiusOf = the footprint (AP7g: the event props' own).
export function bigPropsClear(list, clear, toward = null, radiusOf = footprintOf) {
  if (!list.length) return null;
  const rings = list.map(p => {
    const r = radiusOf(p), dx = toward ? toward.x - p.x : 0, dz = toward ? toward.z - p.z : 0, len = Math.hypot(dx, dz);
    return { x: p.x, z: p.z, r: r + clear, half: r, ux: len ? dx / len : 0, uz: len ? dz / len : 0, len };
  });
  return (x, z) => rings.every(c => {
    const ax = x - c.x, az = z - c.z;
    if (Math.hypot(ax, az) <= c.r) return false;
    const t = ax * c.ux + az * c.uz; // along the corridor
    return !(t > 0 && t < c.len && Math.abs(ax * c.uz - az * c.ux) <= c.half);
  });
}
