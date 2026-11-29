// CS1: the course sketch tool's logic (no DOM, tested in tests/sketch.test.js). Dev/owner tool only, never part of
// the game. It reads the engine's own shape helpers (read-only) so a sketch is rounded exactly as the game rounds it.
//   sketch (in the tool) = { meta, tee, cup, shapes: [{ kind, pts: [[x, z]], blob?, id?, from? }], trees, props, notes, arrows }
//   file (exported)      = docs/course/SKETCH_FORMAT.md, field names as in the hole kit (docs/course/HANDBOOK.md §2)
// Axes as in the game: x right, z toward the tee, holes play toward −z, metres.
import { smoothClosed, blobR } from '../../src/holes/mtn-course.js';

export const FORMAT = 'pocket-links-sketch';
export const VERSION = 1;
// Chaikin rounds the hole kit uses for land and fairwayShapes (smoothClosed's default, mtn-course.js)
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
  open: { label: 'Open view (no trees)', closed: true, colour: 'propA', out: 'land.open' },
  fence: { label: 'Fence', closed: false, colour: 'wood', out: 'scenery.fences' },
  play: { label: 'Play line', closed: false, single: true, colour: 'accent', out: 'playLine' },
};
// kinds whose hole-kit field is a blob { cx, cz, rx, rz, rot?, wob?, seed?, blend?, lobes? }
export const BLOB_KINDS = ['green', 'bunker', 'water', 'deep', 'open'];
const GROUPS = [['fairway', 'fairwayShapes'], ['bunker', 'bunkers'], ['water', 'ponds'], ['deep', 'deepRoughs']];

// Tree sizes as the kit's helpers make them (mdw-course.js oak, mtn-course.js pine): canopyR = k * s
export const TREE_CANOPY = { oak: 3.4, pine: 2.6 };

const r1 = v => Math.round(v * 10) / 10;
const xz = p => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.z]);
const clone = o => JSON.parse(JSON.stringify(o));

export function newSketch() {
  return { meta: {}, tee: [0, 0], cup: null, shapes: [], trees: [], props: [], notes: [], arrows: [] };
}

// ---- geometry ----
// The outline the game draws for a shape: closed Chaikin (the engine's own smoothClosed) for outlines, the exact
// blob edge for an untouched blob loaded from a hole, the raw polyline for fences and the play line.
export function rounded(shape) {
  if (shape.blob) return blobOutline(shape.blob);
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
// A few editable points on a blob's edge (a loaded blob becomes an outline once it is edited)
export function blobToPts(b) {
  const n = 12 + 4 * (b.lobes?.length ?? 0);
  return blobOutline(b, n).map(([x, z]) => [r1(x), r1(z)]);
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
  const P = resample(rounded(shape), 96);
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
  let sxx = 0, szz = 0, sxz = 0;
  for (const [x, z] of P) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); }
  sxx /= P.length; szz /= P.length; sxz /= P.length;
  const tr = sxx + szz, det = sxx * szz - sxz * sxz, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
  // the edge of an ellipse has variance r² / 2 along each axis; blobR's rx runs along (cos rot, sin rot)
  const rot = Math.abs(sxz) < 1e-9 ? (sxx >= szz ? 0 : Math.PI / 2) : Math.atan2(l1 - sxx, sxz);
  return { cx: r1(cx), cz: r1(cz), rx: r1(Math.sqrt(2 * l1)), rz: r1(Math.sqrt(2 * Math.max(0, l2))), rot: Math.round(rot * 100) / 100 };
}
function resample(poly, n) {
  const closed = [...poly, poly[0]], L = polyLength(closed), out = [];
  let k = 0, run = 0;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * L;
    while (k < closed.length - 2 && run + segLen(closed, k) < t) { run += segLen(closed, k); k++; }
    const a = closed[k], b = closed[k + 1], u = (t - run) / (segLen(closed, k) || 1);
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
}
const segLen = (P, k) => Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]);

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

// ---- a real hole → a sketch ----
// spec = the object a hole file passes to makeMtnHole / makeMdwHole (its source definition, see hole-load.js).
// Everything the kit draws as an outline comes in as its raw points; blobs keep their exact numbers (shape.blob)
// until the owner edits them; centre-line shapes (Mountain 9 spines, the creek, deep-rough strips) become
// approximate outlines (from: 'strip'). Heights (base, hills), rocks, paths, roughs and boulders are not sketch
// shapes: they are counted in meta.skipped so the tool can say so.
export function holeToSketch(spec) {
  const sk = newSketch();
  const skipped = {};
  const skip = (k, n = 1) => { if (n) skipped[k] = (skipped[k] ?? 0) + n; };
  sk.meta = { hole: spec.id, name: spec.name, par: spec.par, biome: spec.biome ?? null, ...(spec.ob ? { ob: { ...spec.ob } } : {}) };
  sk.tee = xz(spec.tee ?? [0, 0]);
  sk.cup = spec.cup ? xz(spec.cup) : null;
  const blobShape = (kind, b) => ({ kind, pts: blobToPts(b), blob: clone(b) });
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
  for (const f of spec.scenery?.fences ?? []) sk.shapes.push({ kind: 'fence', id: f.id, pts: f.points.map(xz) });
  if (spec.playLine?.length) sk.shapes.push({ kind: 'play', pts: spec.playLine.map(xz) });
  for (const o of spec.obstacles ?? []) {
    if (o.type !== 'tree') { skip(o.type ?? 'obstacle'); continue; }
    const kind = o.look === 'roundCanopy' ? 'oak' : 'pine';
    sk.trees.push({ x: o.x, z: o.z, s: Math.round((o.canopyR / TREE_CANOPY[kind]) * 100) / 100, kind });
  }
  for (const p of spec.scenery?.bigProps ?? []) sk.props.push(clone(p));
  if (spec.base || spec.hills?.length) skip('heights (base, hills)');
  skip('rocks', spec.rocks?.length ?? 0); skip('paths', spec.paths?.length ?? 0); skip('roughs', spec.roughs?.length ?? 0);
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
  f.trees = sk.trees.map(t => ({ x: t.x, z: t.z, s: t.s, kind: t.kind ?? 'oak' }));
  f.scenery = { bigProps: sk.props.map(clone), fences: all('fence').map(s => ({ id: s.id ?? null, points: s.pts.map(xz) })) };
  f.playLine = play ? play.pts.map(xz) : [];
  f.notes = sk.notes.map(n => ({ x: n.x, z: n.z, text: n.text }));
  f.arrows = sk.arrows.map(a => ({ from: xz(a.from), to: xz(a.to), ...(a.drop != null ? { drop: a.drop } : {}) }));
  return f;
}
const isPt = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
// The file → a sketch. Throws a plain-English error when the file is not a sketch.
export function fromFile(f) {
  if (!f || f.format !== FORMAT) throw new Error('This is not a Pocket Links sketch file (format is missing).');
  if (!(f.version <= VERSION)) throw new Error(`This sketch was saved by a newer tool (version ${f.version}).`);
  const sk = newSketch();
  sk.meta = { ...(f.hole ?? {}) };
  sk.tee = isPt(f.tee) ? [...f.tee] : [0, 0];
  sk.cup = isPt(f.cup) ? [...f.cup] : null;
  const pts = (list, where) => {
    if (!Array.isArray(list) || !list.every(isPt)) throw new Error(`${where}: points must be [x, z] pairs.`);
    return list.map(p => [p[0], p[1]]);
  };
  const shapeIn = (kind, o, where) => ({ kind, pts: pts(o.pts, where), ...(o.blob ? { blob: clone(o.blob) } : {}), ...(o.from ? { from: o.from } : {}) });
  if (f.land?.pts?.length) sk.shapes.push({ kind: 'land', pts: pts(f.land.pts, 'land') });
  (f.land?.open ?? []).forEach((o, i) => sk.shapes.push(shapeIn('open', o, `land.open[${i}]`)));
  for (const [k, out] of GROUPS) (f[out] ?? []).forEach((o, i) => sk.shapes.push(shapeIn(k, o, `${out}[${i}]`)));
  if (f.green) sk.shapes.push(shapeIn('green', f.green, 'green'));
  (f.scenery?.fences ?? []).forEach((o, i) => sk.shapes.push({ kind: 'fence', id: o.id ?? null, pts: pts(o.points, `fences[${i}]`) }));
  if (f.playLine?.length) sk.shapes.push({ kind: 'play', pts: pts(f.playLine, 'playLine') });
  sk.trees = (f.trees ?? []).map(t => ({ x: t.x, z: t.z, s: t.s ?? 1, kind: t.kind ?? 'oak' }));
  sk.props = (f.scenery?.bigProps ?? []).map(clone);
  sk.notes = (f.notes ?? []).map(n => ({ x: n.x, z: n.z, text: String(n.text ?? '') }));
  sk.arrows = (f.arrows ?? []).map(a => ({ from: [...a.from], to: [...a.to], ...(a.drop != null ? { drop: a.drop } : {}) }));
  return sk;
}
// Shapes in the order the file lists them, so a sketch → file → sketch round trip is exact
export function canonical(sk) {
  return fromFile(toFile(sk));
}

// ---- reading a hole file's source definition (used by hole-load.js in the browser and by the tests) ----
// A hole file is `export default makeMdwHole({ ...spec })`. To get the spec itself (the built hole forgets land and
// fairwayShapes), its imports are pointed at absolute URLs and the course kit at a shim whose make*Hole returns
// the spec. Only import specifiers change; the file is not otherwise touched.
export const KIT_FILES = ['mtn-course.js', 'mdw-course.js'];
export function rewriteHoleSource(src, holeUrl, shims) {
  return src.replace(/(\bfrom\s*)(['"])(\.{1,2}\/[^'"]+)\2/g, (m, pre, q, spec) => {
    const abs = new URL(spec, holeUrl).href;
    const file = abs.split('/').pop();
    return `${pre}${JSON.stringify(shims[file] ?? abs)}`;
  });
}
// The shim modules' source: the real kit, with make*Hole returning { __sketchSpec: spec }
export function kitShimSource(file, realUrl) {
  const u = JSON.stringify(realUrl);
  if (file === 'mdw-course.js') {
    return `export * from ${u};\nimport { MDW_BIOME } from ${u};\nexport const makeMdwHole = spec => ({ __sketchSpec: { biome: MDW_BIOME, ...spec } });\n`;
  }
  return `export * from ${u};\nexport const makeMtnHole = spec => ({ __sketchSpec: spec });\n`;
}
