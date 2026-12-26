// The small building parts of the artist's prop shapes (VP1, MP1): boxes, bars, turned shapes and soft lumps, and how a part
// is painted and moved. Pure (no Three.js, no DOM). Used by core/meadowPropShapes.js and core/mountainPropShapes.js; the
// same maths as the artist's pieces.js files (docs/art/meadow-props, docs/art/mountain-props), which tests compare
// vertex for vertex, so never change a number here on its own.
// A part = { positions, indices, w } in metres; painted, it also has lo and hi (its slot pair).
export const TAU = Math.PI * 2;
// the artist's own small seeded stream (uneven stones and hay): part of the shape, the same on every load
export const rnd = seed => { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return (s & 0xffff) / 0xffff; }; };
// a painted part: its slot pair, and one weight for every vertex when `w` is given
export const P = (p, lo, hi = lo, w = null) => ({ ...p, w: w === null ? p.w : p.w.map(() => w), lo, hi });

// a part (or a list of painted parts) scaled, then turned about x, z and y, then moved
export function xf(p, o = {}) {
  if (Array.isArray(p)) return p.flat(9).map(q => xf(q, o));
  const { x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0 } = o, out = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    let a = p.positions[i] * sx, b = p.positions[i + 1] * sy, c = p.positions[i + 2] * sz;
    [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)];
    [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)];
    [a, c] = [a * Math.cos(ry) + c * Math.sin(ry), -a * Math.sin(ry) + c * Math.cos(ry)];
    out.push(a + x, b + y, c + z);
  }
  return { ...p, positions: out };
}
const BOX_CORNERS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const BOX_INDICES = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];
// a box centred at (x, y, z), w × h × d; taper < 1 = a smaller top: 12 triangles
export const box = (x, y, z, w, h, d, taper = 1) => ({
  positions: BOX_CORNERS.flatMap(([a, b, c]) => { const k = b > 0 ? taper : 1; return [x + a * k * w / 2, y + b * h / 2, z + c * k * d / 2]; }),
  indices: BOX_INDICES, w: [0, 0, 1, 1, 0, 0, 1, 1],
});
// a box without its bottom face (it stands on something): 10 triangles
export const block = (...a) => ({ ...box(...a), indices: BOX_INDICES.filter((_, i) => i < 12 || i > 17) });
// a square bar from a to b: 12 triangles
export function bar(a, b, t, t2 = t) {
  const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d);
  return xf(box(0, 0, L / 2, t, t2, L), { x: a[0], y: a[1], z: a[2], rx: -Math.asin(d[1] / L), ry: Math.atan2(d[0], d[2]) });
}
// a turned shape about y, n sides; prof = [[r, y, w], ...]; bump = how uneven its radius is
export function lathe(prof, n, { turn = 0, bump = 0, seed = 1 } = {}) {
  const positions = [], w = [], indices = [], r0 = rnd(seed), k = Array.from({ length: n }, () => 1 + (r0() - 0.5) * 2 * bump);
  for (const [r, y, q] of prof) for (let i = 0; i < n; i++) { const a = turn + i / n * TAU; positions.push(r * k[i] * Math.cos(a), y, r * k[i] * Math.sin(a)); w.push(q); }
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n;
    if (prof[j][0] > 0) indices.push(a, b, d);
    if (prof[j + 1][0] > 0) indices.push(a, d, c);
  }
  return { positions, w, indices };
}
// a soft lump (an icosahedron split once: 80 triangles; split: false = 20), a little uneven; flat = how deep it goes below
// its middle, w0 = the weight at its foot
const LUMP = (() => {
  const t = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, t);
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => p.map(c => c / l));
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const mids = {}, mid = (a, b) => {
    const k = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (!(k in mids)) { const q = v[a].map((c, i) => c + v[b][i]), m = Math.hypot(...q); mids[k] = v.push(q.map(c => c / m)) - 1; }
    return mids[k];
  };
  return { plain: faces.flat(), f: faces.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }).flat(), v };
})();
export function lump(x, y, z, rx, ry, rz, seed, { split = true, rough = 0.06, flat = 1, w0 = 0 } = {}) {
  const r = rnd(seed), positions = [], w = [];
  for (const p of split ? LUMP.v : LUMP.v.slice(0, 12)) {
    const k = 1 + (r() - 0.5) * 2 * rough;
    positions.push(x + p[0] * rx * k, y + p[1] * ry * k * (p[1] < 0 ? flat : 1), z + p[2] * rz * k);
    w.push(w0 + (1 - w0) * (p[1] * 0.5 + 0.5));
  }
  return { positions, indices: split ? LUMP.f : LUMP.plain, w };
}
