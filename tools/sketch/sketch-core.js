// CS1 / CS1b: the course sketch tool's logic (no DOM, tested in tests/sketch.test.js). Dev/owner tool only, never part of
// the game. It reads the engine's own shape helpers (read-only) so a sketch is rounded exactly as the game rounds it.
//   sketch (in the tool) = { meta, tee, cup, shapes: [{ kind, pts: [[x, z]], blob?, id?, from? }], markers, notes, arrows, picture? }
//   picture (CS1c: the placement only, never the image data, never exported) = { name, w, h, x, z, scale (m per px), rot (deg), opacity, locked }
//   marker = { role, piece (a library piece id, or null = "designer picks"), x, z, turn?, scale?, s? (tree), count? (animals), r? (clump) }
//   file (exported)      = docs/course/SKETCH_FORMAT.md, field names as in the hole kit (docs/course/HANDBOOK.md §2)
// Axes as in the game: x right, z toward the tee, holes play toward −z, metres.
// L3 (M5): the course kit's one stable import point (tests/sketch.test.js checks this file imports no course file)
import { smoothClosed, blobR, pine, oak } from '../../src/holes/kit/index.js';
import { BIOMES } from '../../src/biomes/index.js';
import { LIBRARY } from '../../src/biomes/library.js';
import { pickId, fullPalette } from '../../src/core/biome.js';
import { footprintOf } from '../../src/core/bigProps.js';
import { TUNABLES, TREE_LOOK, M2Y } from '../../src/core/config.js';
import { CLUBS, FULL_BAG, lieFor, clubShape } from '../../src/core/clubs.js';
import { GOLDEN_ANGLE } from '../../src/core/vec.js';
import { BASE_SURFACES } from '../../src/core/surfaces.js';

export const FORMAT = 'pocket-links-sketch';
export const VERSION = 2; // CS1b: v2 = generic markers by role (v1 = trees + the Meadow big props); fromFile still reads v1
// Chaikin rounds the hole kit uses for land and fairwayShapes (smoothClosed's default, src/holes/kit/geom.js)
export const ROUNDS = 4;

// The pens. closed = an outline (rounded like the game), else an open polyline. single = one per hole.
// colour = the biome palette key the tool paints it with (the minimap's colours).
export const KINDS = {
  land: { label: 'Playable area (OB edge)', closed: true, single: true, colour: 'rough', out: 'land.pts' },
  fairway: { label: 'Fairway', closed: true, colour: 'fairwayA', out: 'fairwayShapes' },
  green: { label: 'Green', closed: true, single: true, colour: 'greenA', out: 'green' },
  bunker: { label: 'Bunker', closed: true, colour: 'sand', out: 'bunkers' },
  water: { label: 'Water', closed: true, colour: 'water', out: 'ponds' },
  deep: { label: 'Deep rough', closed: true, colour: 'deepRough', out: 'deepRoughs' },
  rock: { label: 'Rock outcrop', closed: true, colour: 'rock', out: 'rocks' },
  open: { label: 'Open view (no trees)', closed: true, colour: 'propA', out: 'land.open' },
  fence: { label: 'Fence', closed: false, colour: 'wood', out: 'scenery.fences' },
  play: { label: 'Play line', closed: false, single: true, colour: 'accent', out: 'playLine' },
};
// kinds whose hole-kit field is a blob { cx, cz, rx, rz, rot?, wob?, seed?, blend?, lobes? } (a rock: { cx, cz, rx, rz, rot?, h })
export const BLOB_KINDS = ['green', 'bunker', 'water', 'deep', 'open', 'rock'];
const GROUPS = [['fairway', 'fairwayShapes'], ['bunker', 'bunkers'], ['water', 'ponds'], ['deep', 'deepRoughs'], ['rock', 'rocks']];
// A rock outcrop's height (m): a new one gets this; a rock always carries its own `h` (shape.h, also in its exact blob)
export const ROCK_DEFAULT_H = 1.2;
export const ROCK_MAX_H = 20; // m: a file's h beyond ±this is refused back to the default (no real outcrop is near it)

// Tree sizes of a CS1 (v1) file: canopyR = k * s as the kit's helpers make them (read from the helpers, not copied)
const V1_CANOPY = { oak: oak(0, 0, 1).canopyR, pine: pine(0, 0, 1).canopyR };

const r1 = v => Math.round(v * 10) / 10 || 0; // (no -0: JSON would turn it into 0)
const xz = p => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.z]);
const clone = o => JSON.parse(JSON.stringify(o));

export function newSketch() {
  return { meta: {}, tee: [0, 0], cup: null, shapes: [], markers: [], notes: [], arrows: [] };
}
// An autosave from the CS1 tool has trees / props: turn them into markers (the tool's own copy, not a file)
export function upgradeSketch(sk) {
  if (!sk.markers) {
    const f = { hole: sk.meta, trees: sk.trees, scenery: { bigProps: sk.props } };
    sk.markers = v1Markers(f);
  }
  delete sk.trees; delete sk.props;
  return sk;
}

// ---- geometry ----
// The outline the game draws for a shape: closed Chaikin (the engine's own smoothClosed) for outlines, the exact
// blob edge for an untouched blob loaded from a hole, the raw polyline for fences and the play line.
export function rounded(shape) {
  if (shape.blob) return shape.kind === 'rock' ? rockOutline(shape.blob) : blobOutline(shape.blob);
  if (!KINDS[shape.kind]?.closed) return shape.pts.map(xz);
  if (shape.pts.length < 3) return shape.pts.map(xz);
  return smoothClosed(shape.pts, ROUNDS).map(p => [p.x, p.z]);
}
// Points on a blob's edge (blobR = 1): rays from the middle of its parts, the farthest inside point on each
export function blobOutline(b, n = 72) {
  const parts = [b, ...(b.lobes ?? [])];
  const cx = parts.reduce((s, p) => s + p.cx, 0) / parts.length, cz = parts.reduce((s, p) => s + p.cz, 0) / parts.length;
  let R = 0;
  for (const p of parts) R = Math.max(R, Math.hypot(p.cx - cx, p.cz - cz) + Math.max(p.rx, p.rz));
  R *= 1 + (b.wob ?? 0) + 0.05;
  const step = Math.max(0.1, R / 300), out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, dx = Math.cos(a), dz = Math.sin(a);
    let last = 0;
    for (let r = 0; r <= R; r += step) if (blobR(cx + dx * r, cz + dz * r, b) < 1) last = r;
    out.push([cx + dx * last, cz + dz * last]);
  }
  return out;
}
// A rock outcrop's edge as the game makes it: the ellipse the kit reads with rockEll() (src/holes/kit/geom.js), turned
// by its rot (radians) the way a bunker turns: rx runs along (cos rot, sin rot)
export function rockOutline(b, n = 72) {
  const c = Math.cos(b.rot ?? 0), s = Math.sin(b.rot ?? 0), out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, u = b.rx * Math.cos(a), v = b.rz * Math.sin(a);
    out.push([b.cx + u * c - v * s, b.cz + u * s + v * c]);
  }
  return out;
}
// A few editable points on a blob's edge (a loaded blob becomes an outline once it is edited)
export function blobToPts(b, kind) {
  const n = 12 + 4 * (b.lobes?.length ?? 0);
  return (kind === 'rock' ? rockOutline(b, n) : blobOutline(b, n)).map(([x, z]) => [r1(x), r1(z)]);
}
export function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length];
    a += x0 * z1 - x1 * z0;
  }
  return Math.abs(a) / 2;
}
export function polyLength(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
}
// The area (m²) of the shape as the game rounds it
export const shapeArea = shape => (KINDS[shape.kind]?.closed ? polyArea(rounded(shape)) : 0);
// Hole length: straight tee → cup, and along the play line (tee → its points → cup) when there is one
export function holeLengths(sk) {
  if (!sk.cup) return null;
  const straight = Math.hypot(sk.cup[0] - sk.tee[0], sk.cup[1] - sk.tee[1]);
  const play = sk.shapes.find(s => s.kind === 'play');
  let along = null;
  if (play && play.pts.length) {
    const line = [sk.tee, ...play.pts, sk.cup];
    // the play line may already start at the tee / end at the cup
    const ded = line.filter((p, i) => i === 0 || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.01);
    along = polyLength(ded);
  }
  return { straight, along };
}
// Where a new point goes when the owner clicks near an edge: { index (insert before), d (m) } of the nearest edge
export function nearestEdge(pts, x, z, closed) {
  let best = { index: -1, d: Infinity };
  const n = pts.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1];
    const u = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1e-9)));
    const d = Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z);
    if (d < best.d) best = { index: i + 1, d };
  }
  return best;
}
// A hint for the course designer: the ellipse that best matches a drawn outline (as a blob's cx, cz, rx, rz, rot)
export function fitEllipse(shape) {
  // the area moments of the rounded outline (exact for a polygon); a filled ellipse has variance r² / 4 along each axis
  const P = rounded(shape);
  let A = 0, cx = 0, cz = 0, ixx = 0, izz = 0, ixz = 0;
  for (let i = 0; i < P.length; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], c = x0 * z1 - x1 * z0;
    A += c; cx += (x0 + x1) * c; cz += (z0 + z1) * c;
    ixx += (x0 * x0 + x0 * x1 + x1 * x1) * c; izz += (z0 * z0 + z0 * z1 + z1 * z1) * c;
    ixz += (x0 * z1 + 2 * x0 * z0 + 2 * x1 * z1 + x1 * z0) * c;
  }
  A /= 2; cx /= 6 * A; cz /= 6 * A;
  const sxx = ixx / (12 * A) - cx * cx, szz = izz / (12 * A) - cz * cz, sxz = ixz / (24 * A) - cx * cz;
  const tr = sxx + szz, det = sxx * szz - sxz * sxz, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
  // blobR's rx runs along (cos rot, sin rot): the main axis
  const rot = Math.abs(sxz) < 1e-9 ? (sxx >= szz ? 0 : Math.PI / 2) : Math.atan2(l1 - sxx, sxz);
  return { cx: r1(cx), cz: r1(cz), rx: r1(2 * Math.sqrt(l1)), rz: r1(2 * Math.sqrt(Math.max(0, l2))), rot: Math.round(rot * 100) / 100 || 0 };
}

// A centre line with half-widths (a kit `fairways` spine, a creek, a deep-rough strip) as a closed outline (approximate)
export function stripToPts(pts0, w0 = 4) {
  const pts = pts0.map(p => ({ x: p.x ?? p[0], z: p.z ?? p[1], w: p.w ?? w0 }));
  if (pts.length < 2) return [];
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
    L.push([r1(p.x + nx * p.w), r1(p.z + nz * p.w)]);
    R.push([r1(p.x - nx * p.w), r1(p.z - nz * p.w)]);
  });
  // round end caps: one point beyond each end
  const end = (p, q) => { const dx = p.x - q.x, dz = p.z - q.z, len = Math.hypot(dx, dz) || 1; return [r1(p.x + dx / len * p.w), r1(p.z + dz / len * p.w)]; };
  return [...L, end(pts[pts.length - 1], pts[pts.length - 2]), ...R.reverse(), end(pts[0], pts[1])];
}

// ---- CS1b: biomes, markers by role, real footprints ----
// The sets the owner may sketch in: every real set, not the dev sets (test-*).
export const realBiomes = () => Object.keys(BIOMES).filter(id => !id.startsWith('test-'));
export const DEFAULT_BIOME = 'meadow-day';
export const biomeOf = sk => (BIOMES[sk.meta?.biome] ? sk.meta.biome : DEFAULT_BIOME);
export const palette = biomeId => fullPalette((BIOMES[biomeId] ?? BIOMES[DEFAULT_BIOME]).palette); // with the optional keys filled in

// The roles a marker has. `pool` = where the set lists its pieces: bigProps (placed by hand beyond OB) or onTrees.
export const ROLES = {
  landmark: { label: 'Landmark', pool: 'bigProps', colour: 'roof' },
  building: { label: 'Building', pool: 'bigProps', colour: 'wood' },
  animals: { label: 'Animals (herd)', pool: 'bigProps', colour: 'cowCoat' },
  tree: { label: 'Tree', pool: 'onTrees', colour: 'leaf' },
  clump: { label: 'Tree clump', pool: 'onTrees', colour: 'leafLow' },
};
// LIBRARY has no "role" field for a piece, so this small table says which big props are not landmarks. Any piece
// not listed here (the windmill, and every future one) is a Landmark. Add a line when the artist adds a house or animal.
export const PIECE_ROLE = { cow: 'animals', chalet: 'building', chaletTall: 'building', beachHut: 'building' };
export const roleOfPiece = id => PIECE_ROLE[id] ?? 'landmark';
// The piece ids a biome set offers for a role (read from the set, never hard-coded)
export function rolePieces(biomeId, role) {
  const set = BIOMES[biomeId];
  if (!set || !ROLES[role]) return [];
  if (ROLES[role].pool === 'onTrees') return (set.onTrees ?? []).map(pickId);
  return (set.bigProps ?? []).map(pickId).filter(id => LIBRARY.bigProps[id] && roleOfPiece(id) === role);
}
// Footprints. A big prop: the engine's own footprintOf (its piece's radius) at scale × the piece's `size` × the
// BIG_PROP_SCALE default, as validateHole checks it. A tree: its canopy radius × s: the kit's own oak() / pine()
// sizes for the pieces they stand for, else the size the game draws a scenery tree of that piece (TREE_LOOK).
export function treeCanopy(piece) {
  if (piece === 'roundCanopy') return oak(0, 0, 1).canopyR;
  if (piece === 'roundTree' || piece === 'pineTree') return pine(0, 0, 1).canopyR;
  return TREE_LOOK[piece]?.scenery?.canopyR ?? oak(0, 0, 1).canopyR;
}
export const bigPropRadius = (id, scale = 1) => footprintOf({ id, scale: scale * LIBRARY.bigProps[id].size * TUNABLES.BIG_PROP_SCALE.def });
// Used when a set has no piece for a role and nothing is locked (the owner still sees roughly how big a thing is)
export const NO_PIECE_RADIUS = 4;
export const CLUMP_DEFAULT_R = 8; // m, a new tree clump
export const HERD_SPACING = 1.6; // centres of a herd are this × one animal's footprint apart
// Where the animals of a herd stand (a sunflower spiral, relative to the marker), for drawing and the herd's radius
export function herdSpots(count, r1) {
  const out = [];
  for (let i = 0; i < Math.max(1, count); i++) {
    const d = HERD_SPACING * r1 * Math.sqrt(i), a = i * GOLDEN_ANGLE;
    out.push([d * Math.cos(a), d * Math.sin(a)]);
  }
  return out;
}
// What a marker looks like in a biome: { piece (resolved, or null), radius (m, the whole marker), unit (m, one animal /
// one tree), offered (the set offers the piece), noPiece (the set has none for the role) }.
// "Designer picks" (piece null) draws the LARGEST piece of its role in the set, so the owner sees if it fits.
export function markerInfo(m, biomeId) {
  const offeredIds = rolePieces(biomeId, m.role);
  if (m.role === 'clump') return { piece: m.piece ?? null, radius: m.r ?? CLUMP_DEFAULT_R, unit: m.r ?? CLUMP_DEFAULT_R, offered: !m.piece || offeredIds.includes(m.piece), noPiece: !offeredIds.length };
  const size = id => (m.role === 'tree' ? treeCanopy(id) * (m.s ?? 1) : bigPropRadius(id, m.scale ?? 1));
  let piece = m.piece ?? null, unit;
  if (piece && (m.role === 'tree' || LIBRARY.bigProps[piece])) unit = size(piece);
  else {
    piece = null;
    const best = offeredIds.filter(id => m.role === 'tree' || LIBRARY.bigProps[id]).sort((a, b) => size(b) - size(a))[0];
    unit = best ? size(best) : NO_PIECE_RADIUS;
  }
  const spots = m.role === 'animals' ? herdSpots(m.count ?? 1, unit) : [[0, 0]];
  const radius = Math.max(...spots.map(([x, z]) => Math.hypot(x, z))) + unit;
  return { piece, radius, unit, offered: !m.piece || offeredIds.includes(m.piece), noPiece: !offeredIds.length };
}
// The size a tree marker's `s` is measured against: the largest tree the set offers
export const defaultTreeCanopy = biomeId => Math.max(...rolePieces(biomeId, 'tree').map(treeCanopy), 0.01);
const r2 = v => Math.round(v * 100) / 100;
// CS1 (v1) file or autosave → markers: oaks / pines → Tree markers, big props → markers locked to their piece
function v1Markers(f) {
  const base = defaultTreeCanopy(f.hole?.biome ?? DEFAULT_BIOME), out = [];
  for (const t of f.trees ?? []) out.push({ role: 'tree', piece: null, x: t.x, z: t.z, s: r2(((t.s ?? 1) * V1_CANOPY[t.kind ?? 'oak']) / base) });
  for (const { id, ...p } of f.scenery?.bigProps ?? []) out.push({ role: roleOfPiece(id), piece: id, ...clone(p), ...(roleOfPiece(id) === 'animals' ? { count: 1 } : {}) });
  return out;
}

// ---- CS1b: the reach tool (a view aid, never exported) ----
// The band beyond the carry for a typical roll on a fairway, as a fraction of the carry. The engine has no single
// number for it (the roll comes from playing the shot), so this is a rough figure for the owner's eye only.
export const ROLL_BAND = 0.12;
export const TEE_HALF = { x: 3.5, z: 4 }; // the tee box the tool draws (7 x 8 m, centred on the tee)
export const MAX_CHAIN = 6;
export const BAG = FULL_BAG.filter(id => !CLUBS[id].putter); // the clubs that carry: the putter has no rings
export function pointInPoly(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    if ((az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax)) c = !c;
  }
  return c;
}
// The surface under a spot, from the drawing (surface ids as the engine names them). Out of bounds and water come first
// (no shot from there); then the green, a bunker (sand), the tee box, fairway, deep rough; else the rough. The fringe is
// not drawn, so it is not a lie here. A sketch with no land outline has no out of bounds.
export function lieAt(sk, x, z) {
  const inKind = k => sk.shapes.some(s => s.kind === k && s.pts.length >= 3 && pointInPoly(rounded(s), x, z));
  const land = sk.shapes.find(s => s.kind === 'land');
  if (land && land.pts.length >= 3 && !pointInPoly(rounded(land), x, z)) return 'ob';
  if (inKind('water')) return 'water';
  if (inKind('green')) return 'green';
  if (inKind('bunker')) return 'sand';
  if (inKind('rock')) return 'rock';
  if (Math.abs(x - sk.tee[0]) <= TEE_HALF.x && Math.abs(z - sk.tee[1]) <= TEE_HALF.z) return 'tee';
  if (inKind('fairway')) return 'fairway';
  if (inKind('deep')) return 'deepRough';
  return 'rough';
}
// What each club reaches from a lie: the carry scaled by the lie's power cap (the engine's own: surfaces.js and the
// club's lieOverrides, e.g. the S Wedge in sand). carry = power × club.carry (swing.js). start = the degrees a full left /
// right shape sends the ball out (clubs.js shape.start, less on lies that allow less shape).
export function reachFor(lie, clubIds = BAG) {
  const surf = BASE_SURFACES[lie];
  if (!surf || surf.penalty) return { lie, name: surf?.name ?? lie, shot: false, cap: 0, rings: [] };
  const rings = clubIds.filter(id => CLUBS[id] && !CLUBS[id].putter).map(id => {
    const club = CLUBS[id], cap = lieFor(club, lie, BASE_SURFACES).maxPower, carry = club.carry * cap;
    return { id, name: club.name, label: `${id} ${Math.round(carry)}`, cap, carry, band: carry * (1 + ROLL_BAND), start: clubShape(club).start * (surf.shape ?? 1) };
  });
  return { lie, name: surf.name, shot: true, cap: surf.maxPower ?? 1, rings };
}
// The direction a shot from here is aimed: toward the cup (angle in the x, z plane), else straight down the hole (−z)
export const aimAngle = (sk, from) => (sk.cup ? Math.atan2(sk.cup[1] - from[1], sk.cup[0] - from[0]) : -Math.PI / 2);
// Click chaining: the first click sets shot 1. A click inside the reach of the last spot (the band of the picked clubs)
// is the next shot's spot (up to MAX_CHAIN); a click outside it starts a new chain there.
export function chainClick(sk, chain, x, z, clubIds = BAG) {
  const spot = { x, z, lie: lieAt(sk, x, z) };
  const last = chain[chain.length - 1];
  if (!last) return [spot];
  const far = Math.max(0, ...reachFor(last.lie, clubIds).rings.map(r => r.band));
  const d = Math.hypot(x - last.x, z - last.z);
  if (d <= far && d > 0.5) return [...chain, spot].slice(-MAX_CHAIN);
  return [spot];
}
// Drag a whole shape: every point (and an exact blob's centres) moves by dx, dz
export function moveShape(s, dx, dz) {
  s.pts = s.pts.map(p => [p[0] + dx, p[1] + dz]);
  if (s.blob) {
    s.blob.cx += dx; s.blob.cz += dz;
    for (const l of s.blob.lobes ?? []) { l.cx += dx; l.cz += dz; }
  }
}
// How far a click is from a shape's drawn outline (the rounded one) or its raw edges, in metres: the
// selected shape stays selected when a click lands on either (QA B1)
export function outlineDistance(s, x, z) {
  const closed = KINDS[s.kind].closed, raw = nearestEdge(s.pts, x, z, closed).d;
  const r = rounded(s), curve = r.length > 1 ? nearestEdge(r, x, z, closed).d : Infinity;
  return Math.min(raw, curve);
}

// ---- a real hole → a sketch ----
// spec = the object a hole file passes to makeMtnHole / makeMdwHole (its source definition, see hole-load.js).
// Everything the kit draws as an outline comes in as its raw points; blobs keep their exact numbers (shape.blob)
// until the owner edits them; centre-line shapes (Mountain 9 spines, the creek, deep-rough strips) become
// approximate outlines (from: 'strip'). Rock outcrops are shapes with their height (shape.h). Heights (base, hills),
// paths, roughs and boulders are not sketch shapes: they are counted in meta.skipped so the tool can say so.
export function holeToSketch(spec) {
  const sk = newSketch();
  const skipped = {};
  const skip = (k, n = 1) => { if (n) skipped[k] = (skipped[k] ?? 0) + n; };
  sk.meta = { hole: spec.id, name: spec.name, par: spec.par, biome: spec.biome ?? 'mtn-default', ...(spec.ob ? { ob: { ...spec.ob } } : {}) };
  sk.tee = xz(spec.tee ?? [0, 0]);
  sk.cup = spec.cup ? xz(spec.cup) : null;
  const blobShape = (kind, b) => ({ kind, pts: blobToPts(b, kind), blob: clone(b) });
  if (spec.land?.pts) sk.shapes.push({ kind: 'land', pts: spec.land.pts.map(xz) });
  for (const b of spec.land?.open ?? []) sk.shapes.push(blobShape('open', b));
  for (const f of spec.fairwayShapes ?? []) sk.shapes.push({ kind: 'fairway', pts: f.pts.map(xz) });
  for (const f of spec.fairways ?? []) sk.shapes.push({ kind: 'fairway', pts: stripToPts(f.pts), from: 'strip' });
  if (spec.green) sk.shapes.push(blobShape('green', spec.green));
  for (const b of spec.bunkers ?? []) sk.shapes.push(blobShape('bunker', b));
  for (const p of spec.ponds ?? []) sk.shapes.push(blobShape('water', p));
  if (spec.creek) sk.shapes.push({ kind: 'water', pts: stripToPts(spec.creek.pts), from: 'strip' });
  for (const d of spec.deepRoughs ?? []) {
    sk.shapes.push(d.pts ? { kind: 'deep', pts: stripToPts(d.pts, d.w ?? 4), from: 'strip' } : blobShape('deep', d));
  }
  for (const r of spec.rocks ?? []) sk.shapes.push({ ...blobShape('rock', r), h: r.h ?? ROCK_DEFAULT_H });
  for (const f of spec.scenery?.fences ?? []) sk.shapes.push({ kind: 'fence', id: f.id, pts: f.points.map(xz) });
  if (spec.playLine?.length) sk.shapes.push({ kind: 'play', pts: spec.playLine.map(xz) });
  const base = defaultTreeCanopy(sk.meta.biome);
  for (const o of spec.obstacles ?? []) {
    if (o.type !== 'tree') { skip(o.type ?? 'obstacle'); continue; }
    sk.markers.push({ role: 'tree', piece: null, x: o.x, z: o.z, s: r2(o.canopyR / base) });
  }
  for (const { id, ...p } of spec.scenery?.bigProps ?? []) {
    const role = roleOfPiece(id);
    sk.markers.push({ role, piece: id, ...clone(p), ...(role === 'animals' ? { count: 1 } : {}) });
  }
  if (spec.base || spec.hills?.length) skip('heights (base, hills)');
  skip('paths', spec.paths?.length ?? 0); skip('roughs', spec.roughs?.length ?? 0);
  if (spec.land?.deepBand) sk.meta.deepBand = clone(spec.land.deepBand);
  sk.meta.skipped = skipped;
  return sk;
}

// ---- the file format (docs/course/SKETCH_FORMAT.md) ----
function shapeOut(s) {
  const o = { pts: s.pts.map(xz) };
  if (s.blob) o.blob = clone(s.blob);
  else if (BLOB_KINDS.includes(s.kind) && s.pts.length >= 3) o.fit = fitEllipse(s);
  if (s.from) o.from = s.from;
  if (s.kind === 'rock') {
    o.h = s.h ?? ROCK_DEFAULT_H;
    if (o.blob) o.blob.h = o.h; // an exact rock's blob is the hole file's entry, height included
  }
  return o;
}
export function toFile(sk) {
  const one = k => sk.shapes.find(s => s.kind === k);
  const all = k => sk.shapes.filter(s => s.kind === k);
  const land = one('land'), green = one('green'), play = one('play');
  const f = { format: FORMAT, version: VERSION, hole: { ...sk.meta } };
  delete f.hole.skipped;
  f.tee = xz(sk.tee);
  f.cup = sk.cup ? xz(sk.cup) : null;
  f.land = { pts: land ? land.pts.map(xz) : [], open: all('open').map(shapeOut) };
  for (const [k, out] of GROUPS) f[out] = all(k).map(shapeOut);
  f.green = green ? shapeOut(green) : null;
  f.markers = sk.markers.map(clone);
  f.scenery = { fences: all('fence').map(s => ({ id: s.id ?? null, points: s.pts.map(xz) })) };
  f.playLine = play ? play.pts.map(xz) : [];
  f.notes = sk.notes.map(n => ({ x: n.x, z: n.z, text: n.text }));
  f.arrows = sk.arrows.map(a => ({ from: xz(a.from), to: xz(a.to), ...(a.drop != null ? { drop: a.drop } : {}) }));
  return f;
}
// GB1 (Gate B sec S1/S3): a sketch file is untrusted (it is the planned way to share holes). Limits on what fromFile
// accepts: counts over a cap are trimmed (with a warning), a coordinate outside ±coord m or a wrong type is refused.
export const SKETCH_LIMITS = {
  coord: 5000, // m from the tee: any real hole is well inside (the longest is ~600 m)
  shapes: 400, // all shapes together (fairways, bunkers, water, deep rough, open views, fences, …)
  points: 4000, // per shape (a traced outline is a few hundred)
  markers: 2000, notes: 400, arrows: 400,
  text: 2000, // characters in a note
  str: 80, // characters in a name, id or piece id
  lobes: 32, // lobes in one blob
  herd: 200, // animals in one herd marker
};
const LIM = SKETCH_LIMITS;
const inRange = v => Number.isFinite(v) && Math.abs(v) <= LIM.coord;
const isPt = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const plain = o => o != null && typeof o === 'object' && !Array.isArray(o);
const BAD_KEYS = ['__proto__', 'constructor', 'prototype'];
const scalar = v => (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean' || (typeof v === 'string' && v.length <= LIM.str);
// Data copied through as the hole kit wrote it (a blob, a marker's extra fields): finite numbers, booleans, short
// strings, and (depth > 0) small lists / objects of those. Anything else → null (the caller drops it with a warning).
function cleanData(v, depth = 3) {
  if (scalar(v)) return v;
  if (depth <= 0) return null;
  if (Array.isArray(v)) {
    if (v.length > LIM.lobes) return null;
    const out = v.map(x => cleanData(x, depth - 1));
    return out.includes(null) ? null : out;
  }
  if (!plain(v)) return null;
  const keys = Object.keys(v);
  if (keys.length > LIM.lobes || keys.some(k => BAD_KEYS.includes(k))) return null;
  const out = {};
  for (const k of keys) { const c = cleanData(v[k], depth - 1); if (c === null) return null; out[k] = c; }
  return out;
}
// A blob { cx, cz, rx, rz, rot?, wob?, seed?, blend?, lobes?, … }: an object of kit data
const cleanBlob = b => (plain(b) ? cleanData(b) : null);
const META_STR = ['hole', 'name', 'biome'];
const META_KEYS = [...META_STR, 'par', 'ob', 'deepBand'];
function cleanMeta(h, warn) {
  if (h == null) return {};
  if (!plain(h)) throw new Error('hole must be an object.');
  const m = {};
  for (const k of META_STR) {
    if (h[k] == null) continue;
    if (typeof h[k] !== 'string') throw new Error(`hole.${k} must be text.`);
    if (h[k].length > LIM.str) warn(`hole.${k} cut to ${LIM.str} characters`);
    m[k] = h[k].slice(0, LIM.str);
  }
  if (h.par != null) {
    if (Number.isInteger(h.par) && h.par >= 1 && h.par <= 9) m.par = h.par;
    else warn('hole.par ignored (not a whole number 1–9)');
  }
  if (h.ob != null) {
    if (plain(h.ob) && ['x0', 'x1', 'z0', 'z1'].every(k => inRange(h.ob[k]))) m.ob = { x0: h.ob.x0, x1: h.ob.x1, z0: h.ob.z0, z1: h.ob.z1 };
    else warn('hole.ob ignored (needs x0, x1, z0, z1 in metres)');
  }
  if (h.deepBand != null) {
    const d = cleanBlob(h.deepBand);
    if (d && !d.lobes) m.deepBand = d; else warn('hole.deepBand ignored (numbers only)');
  }
  const extra = Object.keys(h).filter(k => !META_KEYS.includes(k));
  if (extra.length) warn(`hole: ignored ${extra.slice(0, 5).join(', ')}${extra.length > 5 ? ', …' : ''}`);
  return m;
}
const shortStr = v => (typeof v === 'string' && v.length <= LIM.str ? v : null);
const MARKER_NUM = ['s', 'r', 'scale', 'turn'];
function cleanMarker(m, i, warn) {
  if (!plain(m) || !Object.hasOwn(ROLES, m.role) || !inRange(m.x) || !inRange(m.z)) throw new Error(`markers[${i}]: needs a known role and x, z.`);
  if (m.piece != null && shortStr(m.piece) == null) throw new Error(`markers[${i}]: piece must be a short id.`);
  const o = {};
  for (const k of Object.keys(m)) { // in the file's order, so a round trip is exact
    const v = m[k];
    if (k === 'piece') o.piece = v ?? null;
    else if (k === 'count') {
      if (!Number.isFinite(v)) throw new Error(`markers[${i}].count must be a number.`);
      o.count = Math.min(LIM.herd, Math.max(1, Math.round(v)));
      if (o.count !== v) warn(`markers[${i}]: count set to ${o.count}`);
    } else if (MARKER_NUM.includes(k) && v != null && !Number.isFinite(v)) throw new Error(`markers[${i}].${k} must be a number.`);
    else if (k === 'role' || k === 'x' || k === 'z' || scalar(v)) o[k] = v;
    else if (v != null) warn(`markers[${i}]: ignored ${String(k).slice(0, LIM.str)}`);
  }
  if (!('piece' in o)) o.piece = null;
  return o;
}
// The file → { sketch, warnings }. Throws a plain-English error when the file is not a sketch or breaks a hard limit;
// counts over SKETCH_LIMITS are trimmed and listed in `warnings` (the tool shows them in a toast).
export function readSketchFile(f) {
  if (!plain(f) || f.format !== FORMAT) throw new Error('This is not a Pocket Links sketch file (format is missing).');
  if (!(f.version >= 1 && f.version <= VERSION)) throw new Error(`This sketch was saved by a newer tool (version ${String(f.version).slice(0, 20)}).`);
  const warnings = [];
  const warn = w => { if (!warnings.includes(w)) warnings.push(w); };
  const cap = (list, n, what) => {
    if (list == null) return [];
    if (!Array.isArray(list)) throw new Error(`${what} must be a list.`);
    if (list.length > n) { warn(`${what}: kept the first ${n} of ${list.length}`); return list.slice(0, n); }
    return list;
  };
  const pt = (p, where) => {
    if (!isPt(p)) throw new Error(`${where}: points must be [x, z] pairs.`);
    if (!p.every(inRange)) throw new Error(`${where}: a point is more than ${LIM.coord} m from the tee.`);
    return [p[0], p[1]];
  };
  const sk = newSketch();
  sk.meta = cleanMeta(f.hole, warn);
  sk.tee = isPt(f.tee) ? pt(f.tee, 'tee') : [0, 0];
  sk.cup = isPt(f.cup) ? pt(f.cup, 'cup') : null;
  const pts = (list, where) => {
    if (!Array.isArray(list)) throw new Error(`${where}: points must be [x, z] pairs.`);
    return cap(list, LIM.points, `${where} points`).map(p => pt(p, where));
  };
  const shapeIn = (kind, o, where) => {
    if (!plain(o)) throw new Error(`${where}: must be a shape.`);
    const s = { kind, pts: pts(o.pts, where) };
    if (o.blob != null) { const b = cleanBlob(o.blob); if (b) s.blob = b; else warn(`${where}: blob ignored (numbers only)`); }
    if (o.from != null) { if (shortStr(o.from)) s.from = o.from; else warn(`${where}: from ignored`); }
    if (kind === 'rock') {
      const h = o.h ?? s.blob?.h;
      if (Number.isFinite(h) && Math.abs(h) <= ROCK_MAX_H) s.h = h;
      else { s.h = ROCK_DEFAULT_H; if (h != null) warn(`${where}: h set to ${ROCK_DEFAULT_H} m (needs a number up to ${ROCK_MAX_H})`); }
      if (s.blob) s.blob.h = s.h;
    }
    return s;
  };
  const land = plain(f.land) ? f.land : {};
  if (land.pts?.length) sk.shapes.push({ kind: 'land', pts: pts(land.pts, 'land') });
  cap(land.open, LIM.shapes, 'land.open').forEach((o, i) => sk.shapes.push(shapeIn('open', o, `land.open[${i}]`)));
  for (const [k, out] of GROUPS) cap(f[out], LIM.shapes, out).forEach((o, i) => sk.shapes.push(shapeIn(k, o, `${out}[${i}]`)));
  if (f.green) sk.shapes.push(shapeIn('green', f.green, 'green'));
  cap(plain(f.scenery) ? f.scenery.fences : null, LIM.shapes, 'fences').forEach((o, i) => {
    if (!plain(o)) throw new Error(`fences[${i}]: must be a fence.`);
    sk.shapes.push({ kind: 'fence', id: shortStr(o.id), pts: pts(o.points, `fences[${i}]`) });
  });
  if (f.playLine?.length) sk.shapes.push({ kind: 'play', pts: pts(f.playLine, 'playLine') });
  if (sk.shapes.length > LIM.shapes) { warn(`shapes: kept the first ${LIM.shapes} of ${sk.shapes.length}`); sk.shapes.length = LIM.shapes; }
  if (f.version >= 2) sk.markers = cap(f.markers, LIM.markers, 'markers').map((m, i) => cleanMarker(m, i, warn));
  else sk.markers = cap(v1Markers(f), LIM.markers, 'trees and props').map((m, i) => cleanMarker(m, i, warn)); // a CS1 file: oaks and pines → Tree markers, big props → markers locked to their piece
  sk.notes = cap(f.notes, LIM.notes, 'notes').map((n, i) => {
    if (!plain(n) || !inRange(n.x) || !inRange(n.z)) throw new Error(`notes[${i}]: needs x, z.`);
    const text = String(n.text ?? '');
    if (text.length > LIM.text) warn(`notes[${i}]: text cut to ${LIM.text} characters`);
    return { x: n.x, z: n.z, text: text.slice(0, LIM.text) };
  });
  sk.arrows = cap(f.arrows, LIM.arrows, 'arrows').map((a, i) => {
    if (!plain(a)) throw new Error(`arrows[${i}]: needs from and to.`);
    const o = { from: pt(a.from, `arrows[${i}].from`), to: pt(a.to, `arrows[${i}].to`) };
    if (a.drop != null) { if (!Number.isFinite(a.drop)) throw new Error(`arrows[${i}].drop must be a number.`); o.drop = a.drop; }
    return o;
  });
  return { sketch: sk, warnings };
}
export const fromFile = f => readSketchFile(f).sketch;
// Shapes in the order the file lists them, so a sketch → file → sketch round trip is exact
export function canonical(sk) {
  return fromFile(toFile(sk));
}

// ---- reading a hole file's source definition (used by hole-load.js in the browser and by the tests) ----
// A hole file is `export default makeMdwHole({ ...spec })` (src/holes/<course>/<id>.js), and its course file
// (src/holes/<course>/course.js) wraps the kit's makeCourseHole with the course's biome. To get the spec itself (the
// built hole forgets land and fairwayShapes), the hole's and the course file's imports are pointed at absolute URLs
// and the kit (src/holes/kit/index.js) at a shim whose makeCourseHole returns the spec. Any course folder works the
// same way. Only import specifiers change; the files are not otherwise touched.
export const KIT_INDEX = 'kit/index.js'; // relative to src/holes/
// shims: { absolute URL of a module → the URL to import instead }
export function rewriteHoleSource(src, fileUrl, shims) {
  return src.replace(/(\bfrom\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (m, pre, q, spec) => {
    const abs = new URL(spec, fileUrl).href;
    return `${pre}${JSON.stringify(shims[abs] ?? abs)}`;
  });
}
// The kit shim's source: the real kit, with makeCourseHole returning { __sketchSpec: spec }
export function kitShimSource(realUrl) {
  const u = JSON.stringify(realUrl);
  return `export * from ${u};\nexport const makeCourseHole = spec => ({ __sketchSpec: spec });\n`;
}

// ---- CS1c: the background picture (placement only; the image itself never leaves the browser tab) ----
// Image pixels (u right, v down, origin top-left) <-> metres. The picture's centre sits at (x, z), `scale` metres per
// pixel, turned `rot` degrees clockwise on the screen (z grows down the screen, so this is the canvas's own rotation).
export const PIC_DEFAULT_WIDTH = 300; // m: a new picture is laid out this wide until the owner calibrates it
export const PIC_DEFAULT_OPACITY = 0.5;
export const YD_TO_M = 1 / M2Y; // the engine's own constant (config.js M2Y = 1.09361 yd per m)
const rad = d => (d * Math.PI) / 180;
export function newPicture(name, w, h, center = [0, -150]) {
  return { name: String(name), w, h, x: center[0], z: center[1], scale: PIC_DEFAULT_WIDTH / w, rot: 0, opacity: PIC_DEFAULT_OPACITY, locked: false };
}
export function picToWorld(pic, u, v) {
  const lx = (u - pic.w / 2) * pic.scale, lz = (v - pic.h / 2) * pic.scale, c = Math.cos(rad(pic.rot)), s = Math.sin(rad(pic.rot));
  return [pic.x + lx * c - lz * s, pic.z + lx * s + lz * c];
}
export function worldToPic(pic, x, z) {
  const dx = x - pic.x, dz = z - pic.z, c = Math.cos(rad(pic.rot)), s = Math.sin(rad(pic.rot));
  return [(dx * c + dz * s) / pic.scale + pic.w / 2, (-dx * s + dz * c) / pic.scale + pic.h / 2];
}
export const distanceToMetres = (dist, unit) => (unit === 'yd' ? dist * YD_TO_M : dist);
// Calibrate: a and b are two image pixels the owner clicked, `dist` the real distance between them in `unit` ('m' | 'yd').
// The picture is scaled about the middle of a and b (which stays where it is) so a and b end up that far apart on the grid.
export function calibratePicture(pic, a, b, dist, unit = 'm') {
  const px = Math.hypot(b[0] - a[0], b[1] - a[1]), m = distanceToMetres(dist, unit);
  if (!(px > 0)) throw new Error('The two points are on the same spot: click two different points.');
  if (!(m > 0) || !Number.isFinite(m)) throw new Error('Type a distance bigger than zero.');
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], before = picToWorld(pic, ...mid);
  const out = { ...pic, scale: m / px }, after = picToWorld(out, ...mid);
  out.x += before[0] - after[0]; out.z += before[1] - after[1];
  return out;
}
// A saved placement meets the file the owner loads again: same size = the same placement; another size keeps the
// picture's width in metres (its height follows)
export function refitPicture(pic, name, w, h) {
  return { ...pic, name, scale: pic.scale * (pic.w / w), w, h };
}
// An autosave's `picture` key, or null when it is not one
export function cleanPicture(p) {
  if (!p || typeof p !== 'object') return null;
  const n = k => (Number.isFinite(p[k]) ? p[k] : null);
  if ([n('w'), n('h'), n('x'), n('z'), n('scale')].includes(null) || !(p.w > 0 && p.h > 0 && p.scale > 0)) return null;
  return { name: String(p.name ?? '').slice(0, 200), w: p.w, h: p.h, x: p.x, z: p.z, scale: p.scale, rot: n('rot') ?? 0, opacity: Math.min(1, Math.max(0, n('opacity') ?? PIC_DEFAULT_OPACITY)), locked: !!p.locked };
}
// The autosave / undo form of a sketch → a sketch. canonical() alone would drop `picture` (it is not in the file).
export function restoreSketch(raw) {
  const sk = canonical(upgradeSketch(raw));
  const pic = cleanPicture(raw.picture);
  if (pic) sk.picture = pic;
  return sk;
}
// Image pixel points (a traced outline) → [x, z] metres on the 0.5 m grid the tool draws on
export const picPointsToWorld = (pic, pts) => pts.map(([u, v]) => picToWorld(pic, u, v).map(c => Math.round(c * 2) / 2 || 0));
// The corners of the picture on the grid (for the frame and hit tests)
export const pictureCorners = pic => [[0, 0], [pic.w, 0], [pic.w, pic.h], [0, pic.h]].map(([u, v]) => picToWorld(pic, u, v));

// ---- CS1c: resize / rotate / mirror the hole ----
// Everything is about the tee. Greens, bunkers, water, deep rough, rocks and markers move with the hole (by their centre) but keep
// their own size when "keep sizes" is on; fairways, land, open views, fences, the play line, notes and arrows stretch.
export const KEEP_SIZE_KINDS = ['green', 'bunker', 'water', 'deep', 'rock'];
export const SCALE_LIMITS = [0.1, 10];
export function holeLength(sk) {
  return sk.cup ? Math.hypot(sk.cup[0] - sk.tee[0], sk.cup[1] - sk.tee[1]) : 0;
}
// The scale factor for "tee → cup = N m" ({ length }) or "N %" ({ percent })
export function scaleFactor(sk, { length, percent }) {
  let f;
  if (length != null) {
    const L = holeLength(sk);
    if (!sk.cup || !(L > 0)) throw new Error('Put the cup down first: the length is measured tee to cup.');
    f = length / L;
  } else f = (percent ?? 100) / 100;
  if (!(f >= SCALE_LIMITS[0] && f <= SCALE_LIMITS[1])) throw new Error('That is too big a change: stay between 10% and 1000%.');
  return f;
}
const bboxCentre = pts => {
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
};
// op = { type: 'scale', f, mode: 'whole' | 'length', keepSizes } | { type: 'rotate', deg } | { type: 'mirror' }
// sel = null (everything) | { type: 'shape' | 'marker' | 'note' | 'arrow' | 'cup', i }. Returns a new sketch; the tee stays put.
export function transformSketch(sk, op, sel = null) {
  const out = clone(sk), T = [...sk.tee];
  const all = !sel, on = (type, i) => all || (sel.type === type && sel.i === i);
  let map;
  if (op.type === 'scale') {
    const f = op.f;
    if (!(f >= SCALE_LIMITS[0] && f <= SCALE_LIMITS[1])) throw new Error('That is too big a change: stay between 10% and 1000%.');
    if (op.mode === 'length') {
      const L = holeLength(sk), u = L > 0 ? [(sk.cup[0] - T[0]) / L, (sk.cup[1] - T[1]) / L] : [0, -1]; // no cup: along the hole's way (−z)
      map = ([x, z]) => { const a = (x - T[0]) * u[0] + (z - T[1]) * u[1]; return [x + (f - 1) * a * u[0], z + (f - 1) * a * u[1]]; };
    } else map = ([x, z]) => [T[0] + (x - T[0]) * f, T[1] + (z - T[1]) * f];
  } else if (op.type === 'rotate') {
    const c = Math.cos(rad(op.deg)), s = Math.sin(rad(op.deg));
    map = ([x, z]) => { const dx = x - T[0], dz = z - T[1]; return [T[0] + dx * c - dz * s, T[1] + dx * s + dz * c]; };
  } else if (op.type === 'mirror') map = ([x, z]) => [2 * T[0] - x, z];
  else throw new Error(`Unknown action ${op.type}`);
  const m1 = p => map(p).map(r1);
  const keep = op.type === 'scale' && op.keepSizes;
  out.shapes.forEach((s, i) => {
    if (!on('shape', i) || !s.pts.length) return;
    if (keep && KEEP_SIZE_KINDS.includes(s.kind)) { const c = bboxCentre(s.pts), d = map(c); moveShape(s, r1(d[0] - c[0]), r1(d[1] - c[1])); return; }
    s.pts = s.pts.map(m1); delete s.blob;
  });
  out.markers.forEach((m, i) => {
    if (!on('marker', i)) return;
    [m.x, m.z] = m1([m.x, m.z]);
    if (m.turn != null) { if (op.type === 'mirror') m.turn = -m.turn; else if (op.type === 'rotate') m.turn = Math.round((m.turn - rad(op.deg)) * 1000) / 1000; }
  });
  out.notes.forEach((n, i) => { if (on('note', i)) [n.x, n.z] = m1([n.x, n.z]); });
  out.arrows.forEach((a, i) => { if (on('arrow', i)) { a.from = m1(a.from); a.to = m1(a.to); } });
  if (out.cup && (all || sel.type === 'cup')) out.cup = m1(out.cup);
  if (all) { delete out.meta.ob; delete out.meta.deepBand; } // the hole file's own boxes cannot follow a resize
  return out;
}

// ---- CS1c: length check against docs/HOLE_GUIDELINES.md "No holes that are too long" (tee to cup along the playing line) ----
// The numbers are not in code anywhere else: if the guideline changes, change this table.
export const PAR_LENGTHS = { 3: { min: 120, max: 210 }, 4: { min: 285, max: 440, drivableMin: 260 }, 5: { min: 460, max: 550 } };
export const PARS = Object.keys(PAR_LENGTHS).map(Number);
export function lengthCheck(sk, par = sk.meta?.par) {
  const R = PAR_LENGTHS[par], L = holeLengths(sk);
  if (!R) return { status: 'none', text: 'Pick a par to check the length.' };
  if (!L) return { status: 'none', par, ...R, text: 'Put the cup down to check the length.' };
  const len = L.along ?? L.straight, basis = L.along ? 'along the play line' : 'tee to cup', n = Math.round(len);
  const base = { par, length: len, basis, min: R.min, max: R.max };
  if (len < R.min && R.drivableMin && len >= R.drivableMin) return { ...base, status: 'drivable', text: `${n} m ${basis}: a short, drivable par ${par} (${R.drivableMin}–${R.min} m is allowed).` };
  if (len < R.min) return { ...base, status: 'short', text: `${n} m ${basis} is too short for a par ${par} (${R.min}–${R.max} m).` };
  if (len > R.max) return { ...base, status: 'long', text: `${n} m ${basis} is too long for a par ${par} (${R.min}–${R.max} m).` };
  return { ...base, status: 'ok', text: `${n} m ${basis}: fine for a par ${par} (${R.min}–${R.max} m).` };
}

// ---- CS1c: where a reach ring's label sits: each ring on its own angle (degrees, 0 = right, −90 = straight up), fanned
// out so neighbouring rings' labels do not land on top of each other. i = 0 is the biggest ring.
export const RING_LABEL_STEP = 17;
export const ringLabelAngle = i => -120 + ((i * RING_LABEL_STEP) % 150);
