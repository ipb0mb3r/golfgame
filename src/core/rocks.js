// MP2: the mountain's rocks in play (DESIGN §4 "The mountain's rocks", the artist's owner-approved docs/art/mountain-props/
// SPEC.md §5): boulder, slab, crag and cliff. In a hole's `obstacles`:
//   { type: 'rock', look: 'boulder' | 'slab' | 'crag' | 'cliff', x, z, turn?, scale?, onFairway? }
//   turn = rad about y, as a big prop's; scale 0.6–1.15 (default 1). The kit writes them: bigBoulder, slab, crag, cliff.
// Not today's plain boulder ({ type: 'boulder', x, z, r }: one sphere), which stays as it is.
// A rock is one to six stones (core/mountainPropShapes.js ROCK_SHAPES), each convex, and the ball hits exactly the faces that
// are drawn: a stone's solid is the space behind all its faces, open downward. So there is nothing to fit: what one sees is
// what the ball hits, on the sides, on the rounded rims and on top, at any turn and scale and on a slope.
// Pure (no Three.js, no DOM), tested in tests/rocks.test.js.
import { ROCKS, BALL_R } from './config.js';
import { ROCK_SHAPES } from './mountainPropShapes.js';

export const ROCK_LOOKS = Object.freeze(Object.keys(ROCK_SHAPES));
// The rock an obstacle is ('boulder' | 'slab' | 'crag' | 'cliff'), or null (a tree, today's plain boulder, …)
export const rockOf = o => (o?.type === 'rock' && Object.hasOwn(ROCK_SHAPES, o.look) ? o.look : null);

// ---- the stones as built (m at scale 1), worked out once per rock ----
// → [{ body, x, z, r, foot, ground, verts: [[x, y, z]], faces: [[nx, ny, nz, d]] (n · p <= d inside; n points out) }]
const cache = new Map();
export function rockStones(look) {
  if (!cache.has(look)) cache.set(look, Object.freeze(ROCK_SHAPES[look]().map(s => Object.freeze({ ...s, ...hull(s.body) }))));
  return cache.get(look);
}
function hull(parts) {
  const verts = [], tris = [], faces = [];
  for (const { positions: p, indices } of parts) {
    const base = verts.length;
    for (let i = 0; i < p.length; i += 3) verts.push([p[i], p[i + 1], p[i + 2]]);
    for (let i = 0; i < indices.length; i += 3) tris.push([0, 1, 2].map(k => verts[base + indices[i + k]]));
  }
  const mid = [0, 1, 2].map(k => verts.reduce((n, v) => n + v[k], 0) / verts.length);
  for (const [a, b, c] of tris) {
    const e = b.map((v, k) => v - a[k]), f = c.map((v, k) => v - a[k]);
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n);
    if (l < 1e-9) continue;
    n = n.map(v => v / l);
    let d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] > d) { n = n.map(v => -v); d = -d; }
    if (!faces.some(q => Math.abs(q[0] - n[0]) + Math.abs(q[1] - n[1]) + Math.abs(q[2] - n[2]) + Math.abs(q[3] - d) < 1e-5)) faces.push([...n, d]);
  }
  return { verts, faces };
}

// ---- a rock on its ground ----
// How each stone of rock o lies: { k (scale), at: [{ y (m added to its height), gx, gz (its lean: m up per m along x / z) }] }.
// A stone stands upright on the ground under its own middle (the crag's four steps as one). The slab is a flat table, so it
// leans with the ground, and sinks to the lowest place under its rim.
function lies(o, heightAt) {
  const k = o.scale ?? 1, stones = rockStones(o.look), spot = placer(o);
  return stones.map(s => {
    const g = stones[s.ground], [cx, cz] = spot(g.x, g.z), y = heightAt(cx, cz);
    if (o.look !== 'slab') return { y, gx: 0, gz: 0 };
    const n = 16, R = s.r * k, ring = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, dx = Math.cos(a) * R, dz = Math.sin(a) * R; return [dx, dz, heightAt(cx + dx, cz + dz)]; });
    const mean = ring.reduce((t, q) => t + q[2], 0) / n, gx = ring.reduce((t, q) => t + q[0] * q[2], 0) * 2 / n / (R * R), gz = ring.reduce((t, q) => t + q[1] * q[2], 0) * 2 / n / (R * R);
    return { y: mean + Math.min(0, y - mean, ...ring.map(q => q[2] - mean - gx * q[0] - gz * q[1])), gx, gz };
  });
}
// (x, z) of the rock's own frame, m at scale 1 → the world (turned as rotation.y)
const placer = o => { const k = o.scale ?? 1, c = Math.cos(o.turn ?? 0), s = Math.sin(o.turn ?? 0); return (x, z) => [o.x + (x * c + z * s) * k, o.z + (-x * s + z * c) * k]; };

// The collider of rock o: { type: 'rock', look, i, x, z, y0, r (its biggest stone), reach (m from (x, z) to its farthest solid
// point), top, scale, turn, stones: [{ type: 'stone', i, x, z, y (its ground), r, top, mid, ball (a ball round what stands
// above its foot), faces: Float64Array of [nx, ny, nz, d] }] }
export function makeRock(o, i, heightAt) {
  const k = o.scale ?? 1, spot = placer(o), lie = lies(o, heightAt), c = Math.cos(o.turn ?? 0), sn = Math.sin(o.turn ?? 0);
  let reach = 0, top = -Infinity, r = 0;
  const stones = rockStones(o.look).map((s, j) => {
    const { y, gx, gz } = lie[j], [x, z] = spot(s.x, s.z), faces = new Float64Array(s.faces.length * 4), [ox, oz] = spot(0, 0);
    s.faces.forEach(([a, b, e, d], q) => { // turned, sized, leant (y += gx·x + gz·z about the rock's middle), moved
      const nx = a * c + e * sn - b * gx, nz = -a * sn + e * c - b * gz, l = Math.hypot(nx, b, nz);
      faces.set([nx / l, b / l, nz / l, (d * k + nx * ox + b * y + nz * oz) / l], q * 4);
    });
    const mid = { x, y: 0, z }, pts = s.verts.map(([a, b, e]) => { const [X, Z] = spot(a, e); return [X, y + b * k + gx * (X - ox) + gz * (Z - oz), Z]; });
    const hi = Math.max(...pts.map(q => q[1])), lo = Math.min(...pts.map(q => q[1]));
    mid.y = (hi + lo) / 2;
    const ball = Math.max(...pts.map(q => Math.hypot(q[0] - mid.x, q[1] - mid.y, q[2] - mid.z)));
    for (const q of pts) reach = Math.max(reach, Math.hypot(q[0] - o.x, q[2] - o.z));
    top = Math.max(top, hi); r = Math.max(r, s.r * k);
    return { type: 'stone', i, x, z, y, r: s.r * k, top: hi, mid, ball, faces };
  });
  return { type: 'rock', look: o.look, i, x: o.x, z: o.z, y0: heightAt(o.x, o.z), r, reach, top, scale: k, turn: o.turn ?? 0, stones };
}

// ---- the ball and a stone ----
// The face nearest to (x, y, z) from outside (or the way out from inside): how far it is outside the stone (negative = inside)
// and that face's way out: { d, x, y, z }
export function stoneSkin({ faces: f }, x, y, z) {
  let best = -Infinity, at = 0;
  for (let i = 0; i < f.length; i += 4) { const d = f[i] * x + f[i + 1] * y + f[i + 2] * z - f[i + 3]; if (d > best) { best = d; at = i; } }
  return { d: best, x: f[at], y: f[at + 1], z: f[at + 2] };
}
// Is the point farther than `more` m from everything of the stone? (a quick yes)
export const stoneFar = ({ mid: m, ball }, x, y, z, more) => { const dx = x - m.x, dy = y - m.y, dz = z - m.z, R = ball + more; return dx * dx + dy * dy + dz * dz > R * R; };
// When the ball's middle, moving from (ax, ay, az) by (dx, dy, dz), touches the stone: t in [0, 1], or null. 0 when it touches it
// already and is moving in (as obstacles.js segCircle).
const TOUCH = 1e-5; // m
export function segStone(o, ax, ay, az, dx, dy, dz) {
  if (stoneFar(o, ax, ay, az, BALL_R + 0.01 + Math.hypot(dx, dy, dz))) return null;
  const f = o.faces;
  let enter = -Infinity, leave = Infinity, near = -Infinity, into = 0;
  for (let i = 0; i < f.length; i += 4) {
    const d = f[i] * ax + f[i + 1] * ay + f[i + 2] * az - f[i + 3] - BALL_R, v = f[i] * dx + f[i + 1] * dy + f[i + 2] * dz;
    if (d > near) { near = d; into = v; }
    if (d > TOUCH) {
      if (v >= 0) return null; // outside this face and not coming nearer
      enter = Math.max(enter, -d / v);
    } else if (v > 0) leave = Math.min(leave, -d / v);
  }
  if (near <= TOUCH) return into < 0 ? 0 : null;
  return enter <= 1 && enter <= leave ? enter : null;
}

// ---- the fields (validateHole): → an error message or null. at(x, z) = the surface id there ----
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const KEYS = Object.freeze(['type', 'look', 'x', 'z', 'turn', 'scale', 'onFairway']);
const NO = Object.freeze({ ob: 'is out of bounds', tee: 'is on the tee', green: 'is on the green', fringe: 'is on the fringe' });
export function rockError(o, heightAt, at) {
  if (o?.type !== 'rock') return null;
  if (!rockOf(o)) return `(rock).look must be one of ${ROCK_LOOKS.join(', ')} (got ${JSON.stringify(o.look)})`;
  const [lo, hi] = ROCKS.scale, k = o.scale ?? 1;
  for (const key of Object.keys(o)) if (!KEYS.includes(key)) return `(${o.look}) has an unknown key "${key}" (known: ${KEYS.join(', ')}; its size comes from scale${key === 'r' ? ', a plain boulder with its own r is type "boulder"' : ''})`;
  if (o.turn !== undefined && !isNum(o.turn)) return `(${o.look}).turn must be a number, in radians (got ${o.turn})`;
  if (!(isNum(k) && k >= lo && k <= hi)) return `(${o.look}).scale must be ${lo}–${hi} (got ${o.scale})`;
  const spot = placer(o), what = `(${o.look} at (${o.x}, ${o.z}))`;
  for (const s of rockStones(o.look)) {
    const [cx, cz] = spot(s.x, s.z), mid = heightAt(cx, cz);
    for (const R of [s.r * 0.5, s.r]) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, x = cx + Math.cos(a) * R * k, z = cz + Math.sin(a) * R * k, id = at(x, z), rise = (heightAt(x, z) - mid) / (R * k);
      if (NO[id]) return `${what}: part of it ${NO[id]} at (${x.toFixed(1)}, ${z.toFixed(1)})`;
      if (id === 'fairway' && o.onFairway !== true) return `${what}: part of it is on the fairway at (${x.toFixed(1)}, ${z.toFixed(1)}) (set onFairway: true if that is the design)`;
      if (Math.abs(rise) > ROCKS.maxSlope) return `${what}: the ground ${rise > 0 ? 'rises' : 'falls'} ${Math.round(Math.abs(rise) * 100)} % under it toward (${x.toFixed(1)}, ${z.toFixed(1)}) (at most ${ROCKS.maxSlope * 100} %): it would be half buried or show its foot. Move it, or level the ground`;
    }
  }
  return null;
}

// ---- what else reads the rocks ----
// Its stones seen from above, as round things: [{ x, z, r }] (m)
export function rockThings(o) {
  const spot = placer(o), k = o.scale ?? 1;
  return rockStones(o.look).map(s => { const [x, z] = spot(s.x, s.z); return { x, z, r: s.r * 1.05 * k }; });
}
// What its painted soft shadow lies under (core/ground.js): the big stone, round; the cliff a long, narrow line
export function rockShadow(o) {
  const spot = placer(o), k = o.scale ?? 1;
  return o.look === 'cliff' ? { pts: [spot(-7, 1), spot(7, 1)], r: 6 * k } : { x: o.x, z: o.z, r: rockStones(o.look)[0].r * k };
}
// Its drawing, from its collider and data: { positions (m from (x, y0, z)), radius }. positions = the merged body's as built;
// it goes through each stone's own lie, so a drawn face is the solid's face.
export function placeRock(c, o, positions, heightAt) {
  const lie = lies(o, heightAt), spot = placer(o), k = c.scale, out = new Array(positions.length);
  let i = 0, radius = 0;
  rockStones(o.look).forEach((s, j) => {
    const { y, gx, gz } = lie[j], end = i + s.verts.length * 3;
    for (; i < end; i += 3) {
      const [x, z] = spot(positions[i], positions[i + 2]);
      out[i] = x - c.x; out[i + 1] = y - c.y0 + positions[i + 1] * k + gx * (x - c.x) + gz * (z - c.z); out[i + 2] = z - c.z;
      radius = Math.max(radius, Math.hypot(out[i], out[i + 1], out[i + 2]));
    }
  });
  return { positions: out, radius };
}
// The edges of a stone's solid, worked out from its faces alone (the debug outlines): adds [x, y, z, x, y, z] per edge to `out`.
// Where it is open below, the edges end `foot` m under its ground.
export function stoneEdges({ faces: f, y, mid, ball }, out = [], foot = 1) {
  for (let i = 0; i < f.length; i += 4) for (let j = i + 4; j < f.length; j += 4) {
    const a = [f[i], f[i + 1], f[i + 2]], b = [f[j], f[j + 1], f[j + 2]], v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
    if (l2 < 1e-9) continue;
    // a point on both planes: (da · b × v + db · v × a) / |v|²
    const bv = [b[1] * v[2] - b[2] * v[1], b[2] * v[0] - b[0] * v[2], b[0] * v[1] - b[1] * v[0]], va = [v[1] * a[2] - v[2] * a[1], v[2] * a[0] - v[0] * a[2], v[0] * a[1] - v[1] * a[0]];
    const p = [0, 1, 2].map(k => (f[i + 3] * bv[k] + f[j + 3] * va[k]) / l2), m = ((mid.x - p[0]) * v[0] + (mid.y - p[1]) * v[1] + (mid.z - p[2]) * v[2]) / l2, L = 2 * ball / Math.sqrt(l2);
    let t0 = m - L, t1 = m + L;
    const cut = (d, s) => { if (Math.abs(s) < 1e-12) { if (d > 1e-6) t1 = -Infinity; } else if (s > 0) t1 = Math.min(t1, -d / s); else t0 = Math.max(t0, -d / s); };
    cut(y - foot - p[1], -v[1]);
    for (let k = 0; k < f.length && t1 > t0; k += 4) if (k !== i && k !== j) cut(f[k] * p[0] + f[k + 1] * p[1] + f[k + 2] * p[2] - f[k + 3], f[k] * v[0] + f[k + 1] * v[1] + f[k + 2] * v[2]);
    if ((t1 - t0) * Math.sqrt(l2) > 1e-3) out.push(...[0, 1, 2].map(k => p[k] + v[k] * t0), ...[0, 1, 2].map(k => p[k] + v[k] * t1));
  }
  return out;
}
