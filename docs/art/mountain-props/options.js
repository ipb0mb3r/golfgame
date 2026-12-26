// Edelweiss Peaks props, ROUND 1 OPTIONS: three looks (A, B, C) per set. Plain data in the game's big-prop format:
// PIECES[id]() → { body: [ { positions, indices, w, lo, hi } ] }, metres AS DRAWN (size 1), y up, foot centre at the origin,
// front facing +z; lo / hi = slot names, vertex colour = mix(lo, hi, w). Helpers are the meadow set's.
// — Agent: artist
const TAU = Math.PI * 2;
const rnd = seed => { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return (s & 0xffff) / 0xffff; }; };
const P = (p, lo, hi = lo, w = null) => ({ ...p, w: w === null ? p.w : p.w.map(() => w), lo, hi });
// scale, then turn about x, z, y, then move (one part or a list of painted parts)
function xf(p, o = {}) {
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
const C8 = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const BI = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];
// a box centred at (x, y, z); taper < 1 = a smaller top: 12 triangles
const box = (x, y, z, w, h, d, taper = 1) => ({ positions: C8.flatMap(([a, b, c]) => { const k = b > 0 ? taper : 1; return [x + a * k * w / 2, y + b * h / 2, z + c * k * d / 2]; }), indices: BI, w: [0, 0, 1, 1, 0, 0, 1, 1] });
// a box without its bottom face (it stands on something): 10 triangles
const block = (...a) => { const b = box(...a); return { ...b, indices: BI.filter((_, i) => i < 12 || i > 17) }; };
// a square bar from a to b: 12 triangles
function bar(a, b, t, t2 = t) {
  const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d);
  return xf(box(0, 0, L / 2, t, t2, L), { x: a[0], y: a[1], z: a[2], rx: -Math.asin(d[1] / L), ry: Math.atan2(d[0], d[2]) });
}
// a turned shape about y; prof = [[r, y, w], ...]; bump = uneven radius
function lathe(prof, n, { turn = 0, bump = 0, seed = 1 } = {}) {
  const positions = [], w = [], indices = [], r0 = rnd(seed), k = Array.from({ length: n }, () => 1 + (r0() - 0.5) * 2 * bump);
  for (const [r, y, q] of prof) for (let i = 0; i < n; i++) { const a = turn + i / n * TAU; positions.push(r * k[i] * Math.cos(a), y, r * k[i] * Math.sin(a)); w.push(q); }
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n;
    if (prof[j][0] > 0) indices.push(a, b, d);
    if (prof[j + 1][0] > 0) indices.push(a, d, c);
  }
  return { positions, w, indices };
}
// a round limb along points [[x, y, z, r], ...], n sides, open or capped ends; w runs dark (below) → light (above)
function tube(pts, n, { caps = [false, false], bump = 0, seed = 1, wAll = null } = {}) {
  const positions = [], w = [], indices = [], q = rnd(seed), k = Array.from({ length: n }, () => 1 + (q() - 0.5) * 2 * bump);
  pts.forEach((p, j) => {
    const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)];
    let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...t); t = t.map(v => v / L);
    const ref = Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
    let u = [ref[1] * t[2] - ref[2] * t[1], ref[2] * t[0] - ref[0] * t[2], ref[0] * t[1] - ref[1] * t[0]]; const U = Math.hypot(...u); u = u.map(v => v / U);
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    for (let i = 0; i < n; i++) {
      const an = i / n * TAU, r = p[3] * k[i], c = Math.cos(an) * r, s = Math.sin(an) * r;
      positions.push(p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s);
      w.push(wAll ?? (Math.abs(t[1]) > 0.8 ? 0.15 + 0.35 * (i % 2) : 0.5 + 0.5 * (u[1] * Math.cos(an) + v[1] * Math.sin(an))));
    }
  });
  for (let j = 0; j + 1 < pts.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; indices.push(a, b, b + n, a, b + n, a + n); }
  [0, pts.length - 1].forEach((j, e) => { if (caps[e]) for (let i = 1; i + 1 < n; i++) indices.push(j * n, j * n + i, j * n + i + 1); });
  return { positions, w, indices };
}
// a soft lump: an icosahedron split once (80 tris) or plain (20), a little uneven; flat = how deep it goes below its middle
const IV = (() => { const t = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, t); return [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => v.map(c => c / l)); })();
const IF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const ICO = [false, true].map(split => {
  const v = IV.map(p => [...p]); let f = IF;
  if (split) { const m = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!(k in m)) { const q = v[a].map((c, i) => c + v[b][i]), l = Math.hypot(...q); m[k] = v.push(q.map(c => c / l)) - 1; } return m[k]; }; f = f.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  return { v, f };
});
function lump(x, y, z, rx, ry, rz, seed, { split = true, rough = 0.06, flat = 1, w0 = 0, w1 = 1 } = {}) {
  const r = rnd(seed), { v, f } = ICO[split ? 1 : 0], positions = [], w = [];
  for (const p of v) { const k = 1 + (r() - 0.5) * 2 * rough; positions.push(x + p[0] * rx * k, y + p[1] * ry * k * (p[1] < 0 ? flat : 1), z + p[2] * rz * k); w.push(w0 + (w1 - w0) * (p[1] * 0.5 + 0.5)); }
  return { positions, indices: f.flat(), w };
}



// ─────────────── paints ───────────────
const WOOD = (p, w = null) => P(p, 'dark', 'wood', w), DARK = p => P(p, 'dark'), RED = p => P(p, 'red'), WHITE = p => P(p, 'white'), GLASS = p => P(p, 'glass');
const ROOF = (p, w = null) => P(p, 'roof', 'white', w === null ? 0.12 : w), STONE = (p, w = null) => P(p, 'rockLow', 'rock', w), HAY = (p, w = null) => P(p, 'hayLow', 'hay', w), GOLD = p => P(p, 'gold'), STEEL = p => P(p, 'steel', 'white', 0.35);
// shade by height: dark foot → light head
const rise = p => { let lo = Infinity, hi = -Infinity; for (let i = 1; i < p.positions.length; i += 3) { lo = Math.min(lo, p.positions[i]); hi = Math.max(hi, p.positions[i]); } return { ...p, w: p.w.map((_, i) => Math.min(1, Math.max(0, (p.positions[i * 3 + 1] - lo) / (hi - lo)))) }; };
// split a shape: faces that look up get their own colour (moss or pale stone), the rest is rock, light above, dark below
function rocky(p, { cap = 'moss', at = 0.8, minY = 1, vary = 0.16 } = {}) {
  const shade = rnd(p.indices.length + Math.round(Math.abs(p.positions[0]) * 10)); // every face its own tone, so it reads as cut stone
  const side = { positions: [], indices: [], w: [] }, top = { positions: [], indices: [], w: [] }, q = rise(p);
  for (let i = 0; i < p.indices.length; i += 3) {
    const v = [0, 1, 2].map(k => { const j = p.indices[i + k]; return [...p.positions.slice(j * 3, j * 3 + 3), q.w[j]]; });
    const a = v[1].map((c, k) => c - v[0][k]), b = v[2].map((c, k) => c - v[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const up = Math.abs(n[1]) / (Math.hypot(...n) || 1), o = cap && up > at && (v[0][1] + v[1][1] + v[2][1]) / 3 > minY ? top : side;
    const tone = (shade() - 0.5) * 2 * vary;
    for (const c of v) { o.indices.push(o.positions.length / 3); o.positions.push(c[0], c[1], c[2]); o.w.push(o === top ? (cap === 'moss' ? 0.75 : 0.4) + tone : Math.max(0, Math.min(1, 0.08 + 0.72 * c[3] + tone))); }
  }
  return [P(side, 'rockLow', 'rock'), ...(top.w.length ? [P(top, cap === 'moss' ? 'mossLow' : 'rock', cap)] : [])];
}
const gable = (x, y, z, w, h, d) => xf({ positions: [-w / 2, 0, -d / 2, w / 2, 0, -d / 2, 0, h, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2, 0, h, d / 2], indices: [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4], w: [0, 0, 1, 0, 0, 1] }, { x, y, z });
const roofs = (x, y, z, w, h, d, o, t) => { const a = Math.atan2(h, w / 2), L = (w / 2 + o) / Math.cos(a); return [-1, 1].map(s => xf(box(0, -t / 2, 0, L, t, d + 2 * o), { rz: -s * a, x: x + s * L / 2 * Math.cos(a), y: y + h - L / 2 * Math.sin(a) + t * 0.6, z })); };
// a drum lying along z (a wheel seen from the front)
const disc = (x, y, z, r, t, n = 12) => xf(lathe([[0, -t / 2, 0], [r, -t / 2, 0], [r, t / 2, 1], [0, t / 2, 1]], n), { x, y, z, rx: Math.PI / 2 });

// ─────────────── 1. The cableway: station (cable leaves toward +z), pylon (cables at x ± arm), cabin (hangs from y 0) ───────────────
// where the cables hang: [half the gap between the two cables, height, z]
export const HANG = { A: { station: [2.6, 10, 9], pylon: [5, 25.5, 0], cabin: 1 }, B: { station: [3.4, 10.2, 9], pylon: [5.6, 27, 0], cabin: 1 }, C: { station: [2.9, 10.6, 8], pylon: [5, 25, 0], cabin: 1 } };
const flowerbox = (x, y, z, w) => [P(box(x, y, z, w, 0.5, 0.7), 'mossLow', 'moss'), RED(box(x, y + 0.45, z, w * 0.9, 0.4, 0.6))];
const cable = {
  // A · timber and stone: like the chalets
  stationA: () => [STONE(box(0, 2, 0, 15, 4.6, 17), 0.75), ...[-6.4, 6.4].map(x => WOOD(box(x, 8, 0, 1.4, 7.6, 16))), WOOD(box(0, 8, -7.4, 13, 7.6, 1.2)), DARK(box(0, 8, -6.6, 11.6, 7.4, 0.3)), WOOD(gable(0, 11.7, -7.6, 14.4, 4.4, 0.8), 0.8), WOOD(gable(0, 11.7, 6.4, 14.4, 4.4, 0.8), 0.8), WOOD(box(0, 11.9, 7.4, 15, 1, 1)),
    ...roofs(0, 11.7, 0, 14.4, 4.6, 16, 2, 0.8).map(p => ROOF(p)), RED(disc(0, 8.8, 3.4, 3, 0.7)), WHITE(disc(0, 8.8, 3.9, 1.9, 0.3)), RED(disc(0, 8.8, 4.2, 0.8, 0.5, 8)), WHITE(disc(0, 14.1, 7, 1.15, 0.3, 10)), RED(disc(0, 14.1, 7.25, 0.65, 0.2, 8)),
    ...[-1, 1].flatMap(s => [GLASS(box(s * 7.15, 8, -2, 0.2, 2.4, 3)), GLASS(box(s * 7.15, 8, 3.6, 0.2, 2.4, 3)), ...flowerbox(0, 0, 0, 3.4).map(p => xf(p, { ry: Math.PI / 2, x: s * 7.4, y: 6.4, z: -2 }))])],
  pylonA: () => [STONE(box(0, 0.4, 0, 9.5, 2.4, 5, 0.86), 0.7), ...[-1, 1].map(s => WOOD(bar([s * 4, 1, 0], [s * 1.9, 24.5, 0], 1.35, 1.5))), ...[8, 15.5].map(y => WOOD(box(0, y, 0, 8.4 - y * 0.2, 1, 1), 0.9)), WOOD(bar([-3.2, 8, 0], [2.3, 15.5, 0], 0.75), 0.6), WOOD(box(0, 24.2, 0, 13, 1.3, 1.5), 0.9), ...[-1, 1].flatMap(s => [RED(box(s * 5, 25.2, 0, 1.2, 1, 3.4)), WOOD(bar([s * 2.3, 20, 0], [s * 5, 24, 0], 0.7))]), ...roofs(0, 26.4, 0, 12, 1.8, 2.6, 0.8, 0.5).map(p => ROOF(p)), WOOD(box(0, 25.8, 0, 0.9, 2.6, 0.9))],
  cabinA: () => [STEEL(box(0, 0.1, 0, 0.7, 0.7, 2.6)), STEEL(bar([0, 0, 0], [0, -2.7, 0], 0.5)), RED(box(0, -6.6, 0, 4, 1.9, 5.8)), GLASS(box(0, -4.7, 0, 3.7, 2.1, 5.5)), ...[-1, 1].flatMap(s => [-1, 1].map(q => RED(box(s * 1.75, -4.7, q * 2.65, 0.55, 2.1, 0.55)))), ...[-1, 1].map(s => RED(box(s * 1.85, -4.7, 0, 0.35, 2.1, 0.5))), WHITE(box(0, -3.3, 0, 4.5, 0.8, 6.3, 0.72)), WHITE(box(0, -6.4, 0, 4.12, 0.5, 5.92)), DARK(box(0, -7.75, 0, 3.4, 0.5, 5))],
  // B · clean and modern: white column, big wheel in the open
  stationB: () => [STONE(box(0, 1.8, 0, 15, 4.4, 17), 0.75), WHITE(box(0, 6.4, -4.4, 14, 5, 7.6)), GLASS(box(0, 6.6, -0.5, 12.4, 3, 0.4)), ...[-7.06, 7.06].map(x => GLASS(box(x, 6.6, -4.4, 0.2, 2.6, 5.6))), RED(xf(box(0, 0, 0, 17, 1.1, 20), { y: 13, z: 0.6, rx: 0.12 })), WHITE(xf(box(0, 0, 0, 16, 0.6, 19), { y: 12.2, z: 0.6, rx: 0.12 })), ...[-6.6, 6.6].map(x => STEEL(box(x, 8, 7, 1.1, 8.4, 1.1))), WHITE(box(0, 10.4, -4.4, 14, 3.4, 7.6)),
    xf([RED(lathe([[3.6, -0.4, 0], [3.6, 0.4, 1], [2.8, 0.4, 1], [2.8, -0.4, 0], [3.6, -0.4, 0]], 14)), ...[0, 1, 2].map(k => STEEL(xf(box(0, 0, 0, 6.2, 0.4, 0.6), { ry: k * TAU / 6 })))], { y: 10, z: 4.4 }), STEEL(box(0, 6.9, 4.4, 1.3, 6, 1.3))],
  pylonB: () => [STONE(lathe([[4.2, -0.8, 0], [3.8, 1.6, 1], [0, 1.6, 1]], 8), 0.7), P(lathe([[2.1, 1, 0], [1.25, 25.5, 1], [0, 25.6, 1]], 8), 'steel', 'white', 0.8), RED(lathe([[1.62, 17, 0], [1.5, 20.4, 1]].map(([r, y, w]) => [r + 0.08, y, w]), 8)), RED(box(0, 26, 0, 14, 1.4, 1.9)), ...[-1, 1].map(s => STEEL(box(s * 5.6, 26.9, 0, 1.3, 0.8, 4.6)))],
  cabinB: () => [STEEL(box(0, 0.1, 0, 0.7, 0.7, 3)), STEEL(bar([0, 0, 0], [0, -2.6, 0], 0.5)), ...[[-7.4, -6.9, 0.8, 0.95], [-6.9, -5.4, 0.95, 1], [-3.2, -2.5, 0.98, 0.7]].map(([a, b, r, q], i) => (i === 2 ? WHITE : RED)(xf(lathe([[0, a, 0], [r, a, 0], [q, b, 1], [0, b, 1]], 8, { turn: TAU / 16 }), { sx: 2.5, sz: 3.9 }))), GLASS(xf(lathe([[0.94, -5.4, 0], [0.9, -3.2, 1]], 8, { turn: TAU / 16 }), { sx: 2.5, sz: 3.9 })), WHITE(xf(lathe([[1.02, -5.7, 0], [1.02, -5.2, 1]], 8, { turn: TAU / 16 }), { sx: 2.5, sz: 3.9 }))],
  // C · toy gondolas: a round stone tower, a lattice mast, little egg cabins
  stationC: () => [STONE(lathe([[7.6, -1, 0], [7, 5, 0.6], [6.8, 7, 1], [0, 7, 1]], 10)), WOOD(lathe([[5.4, 7, 0], [5.4, 12.6, 1]], 10)), DARK(box(0, 9.7, 4.4, 8.6, 5, 2.6)), RED(lathe([[8.6, 12.2, 0], [5.2, 15, 1], [0, 21, 1]], 10)), WOOD(lathe([[8.6, 12.2, 0], [0, 12.4, 0]], 10)), GOLD(bar([0, 20.6, 0], [0, 23.4, 0], 0.4)), WOOD(box(0, 6.7, 7, 10, 0.8, 7)), ...[-1, 1].map(s => WOOD(bar([s * 4.2, -1, 9.6], [s * 4.2, 13, 8], 0.8))), WOOD(box(0, 12.2, 8.1, 10.4, 0.9, 0.9)), ...[-1, 1].map(s => GLASS(xf(box(0, 0, 5.4, 1.8, 2.2, 0.4), { ry: s * 1.35, y: 9.8 })))],
  pylonC: () => [STONE(box(0, 0.3, 0, 8.4, 2, 7.4, 0.9), 0.7), ...[-1, 1].flatMap(a => [-1, 1].map(b => STEEL(bar([a * 3.1, 1, b * 2.6], [a * 0.9, 24, b * 0.8], 0.8)))), ...[7, 13, 18.5].map(y => { const k = 1 - (y - 1) / 23 * 0.72; return RED(box(0, y, 0, 6.6 * k + 0.6, 0.8, 5.6 * k + 0.6)); }), RED(box(0, 24.3, 0, 12.6, 1.2, 2.2)), ...[-1, 1].map(s => STEEL(box(s * 5, 25, 0, 1.1, 0.8, 3.6)))],
  cabinC: () => [STEEL(box(0, 0.1, 0, 0.6, 0.6, 1.8)), STEEL(bar([0, 0, 0], [0, -2.2, 0], 0.45)), RED(lathe([[0, -7.2, 0], [1.5, -6.9, 0], [2.3, -5.6, 0.6], [2.35, -4.9, 1]], 9)), GLASS(lathe([[2.35, -4.9, 0], [2.1, -3.3, 1]], 9)), WHITE(lathe([[2.35, -3.4, 0], [1.6, -2.4, 0.7], [0, -2, 1]], 9)), WHITE(lathe([[2.42, -5.1, 0], [2.42, -4.7, 1]], 9))],
};

// ─────────────── 2. Rocks: boulder, slab, needle, cliff (24 m long, 15 m high, its face to +z) ───────────────
const stone = (x, z, r, seed, o) => rocky(lump(x, r * 0.45, z, r, r * 0.95, r, seed, { split: false, rough: 0.08 }), { cap: null, ...o });
const crag = (x, y, z, rx, ry, rz, seed, o = {}) => rocky(lump(x, y, z, rx, ry, rz, seed, { rough: 0.24, ...o }), o);
const slabBox = (x, y, z, w, h, d, k, o = {}) => rocky(xf(box(0, 0, 0, w, h, d, k), { x, y, z, ...o }), { at: 0.75, ...o });
const plates = (list, n, seed, o = {}) => list.flatMap(([x, y, z, r, h, sx = 1, sz = 1, k = 0.94], i) => rocky(xf(lathe([[0, y, 0], [r * k, y, 0], [r, y + h * 0.35, 0.5], [r * k, y + h, 1], [0, y + h, 1]], n, { turn: i * 0.7, bump: 0.08, seed: seed + i }), { x, z, sx, sz }), { at: 0.95, cap: i === list.length - 1 ? 'moss' : 'pale', ...o }));
const rocks = {
  // A · round and fat: close to the round solids the game already has
  boulderA: () => [rocky(lump(0, 3.4, 0, 6.4, 6.2, 6.2, 3, { rough: 0.08 }), { at: 0.74, minY: 6.6 }), stone(7, 2.6, 2.5, 5), stone(-6, 3.6, 1.8, 9)].flat(),
  slabA: () => rocky(xf(lathe([[6.2, -1, 0], [6.6, 1.2, 0.5], [6, 2.4, 1], [0, 2.5, 1]], 9, { bump: 0.06, seed: 4 }), { sx: 1.3 }), { cap: 'pale', at: 0.9 }),
  needleA: () => [rocky(lathe([[4, -1, 0], [3.7, 4, 0.3], [3.3, 10, 0.6], [2.9, 16, 0.8], [1.9, 18.6, 1], [0, 19.4, 1]], 8, { bump: 0.07, seed: 6 }), { at: 0.7, minY: 15 }), rocky(lathe([[2.8, -1, 0], [2.6, 5, 0.6], [1.7, 8, 1], [0, 8.6, 1]], 7, { bump: 0.07, seed: 8 }), { at: 0.7, minY: 5 }).map(p => xf(p, { x: 5, z: 1.4 }))].flat(),
  cliffA: () => [[-8.6, 13, 4.4, 0], [-1.6, 16, 5, -0.6], [6.4, 14, 4.8, 0.4], [-5.4, 7, 3.2, 3.6], [3, 8.4, 3.4, 4], [10.4, 6, 2.8, 3]].flatMap(([x, h, r, z], i) => rocky(lathe([[r * 0.95, -2, 0], [r * 1.12, h * 0.3, 0.4], [r, h * 0.62, 0.7], [r * 0.86, h * 0.88, 0.9], [r * 0.5, h, 1], [0, h + 0.2, 1]], 8, { bump: 0.1, seed: i + 3, turn: i }), { at: 0.62, minY: h * 0.8 }).map(p => xf(p, { x, z }))),
  // B · sharp and cut: broken blocks with clean faces
  boulderB: () => [slabBox(-0.6, 3.6, 0, 10.5, 9.6, 9, 0.66, { rz: 0.16, ry: 0.5, rx: -0.08 }), slabBox(5.6, 2, 2, 5.6, 5.6, 5, 0.7, { rz: -0.35, ry: 0.2 }), slabBox(-6, 0.7, 4, 3.2, 2.8, 3, 0.7, { rz: 0.3, ry: 1 })].flat(),
  slabB: () => [rocky(xf(lathe([[7.6, -1.2, 0], [8, 1.4, 0.7], [7.3, 2, 1], [0, 2, 1]], 6, { bump: 0.12, seed: 7, turn: 0.4 }), { sx: 1.1, sz: 0.75, rx: 0.17, rz: 0.04, y: 0.4 }), { cap: 'pale' }), slabBox(-7.6, 1, -3.4, 4, 4, 3.6, 0.7, { rz: 0.2, ry: 0.4 })].flat(),
  needleB: () => [[0, 0, 7, 21, 0.06, 0.2], [4, 1.2, 5, 13, -0.2, 0.9], [-3.8, 1.4, 4.4, 9, 0.22, 0.5]].flatMap(([x, z, w, h, rz, ry]) => slabBox(x, h / 2 - 1.2, z, w, h, w * 0.85, 0.18, { rz, ry, at: 0.5 })),
  cliffB: () => [[-9, 14, 7, 6, 0], [-3.4, 16.4, 6.6, 7, 1.4], [3, 13.6, 7, 6, 0.4], [9, 15.4, 6.8, 7, 1.2], [-6.4, 6.5, 6, 6, 3.4], [0.6, 8, 5, 6, 4], [6.6, 5.4, 6.4, 6, 3.8]].flatMap(([x, h, w, d, z], i) => slabBox(x, h / 2 - 1.2, z, w, h, d, 0.86, { ry: [0.12, -0.16, 0.2, -0.1, -0.2, 0.15, 0.1][i], rz: [0.03, -0.04, 0.03, 0.05, 0, -0.05, 0.04][i] })),
  // C · stacked layers: flat plates, dark seams between them
  boulderC: () => [...plates([[0, -1, 0, 6.4, 3.8, 1.08], [0.5, 2.8, -0.2, 6.9, 3, 1.05], [-0.4, 5.8, 0.2, 5.6, 2.8, 1.05]], 9, 3), ...plates([[7.4, -1, 2.6, 2.6, 2.6], [7.2, 1.6, 2.6, 2.2, 1.5]], 7, 9, { cap: 'pale' })],
  slabC: () => plates([[0, -1, 0, 6.6, 2, 1.35], [0.7, 1, -0.2, 5.8, 1.5, 1.35]], 9, 5, { cap: 'pale' }),
  needleC: () => plates([[0, -1, 0, 4.4, 4.4], [0.3, 3.4, 0, 3.4, 3.8], [-0.2, 7.2, 0.1, 2.9, 3.6], [0.3, 10.8, 0, 2.3, 3.2], [0, 14, 0, 4, 3.4]], 8, 6),
  cliffC: () => [[-1, 5, 25, 11, 3.4, 0.95], [4, 4.2, 24, 9, 2, 0.95], [8.2, 4, 23, 7.6, 0.8, 0.95], [12.2, 3.6, 21.6, 6.4, 0, 0.93]].flatMap(([y, h, w, d, z, k], i) => rocky(xf(lathe([[0.95, 0, 0], [1, 0.35, 0.5], [k, 1, 1], [0, 1, 1]], 12, { bump: 0.07, seed: i + 2 }), { sx: w / 1.95, sy: h, sz: d / 1.95, y, z }), { at: 0.95, cap: 'moss' })),
};

// ─────────────── 3. Mountain huts ───────────────
const logs = (x, y, z, w, d, n, h = 1) => Array.from({ length: n }, (_, i) => WOOD(box(x, y + (i + 0.5) * h, z, w - (i % 2) * 0.5, h * 0.92, d - ((i + 1) % 2) * 0.5), 0.25 + (i % 2) * 0.55));
const flagPole = (x, z, h) => [WOOD(bar([x, 0, z], [x, h, z], 0.35), 0.8), RED(box(x + 1.7, h - 1.2, z, 3.2, 2.2, 0.15)), WHITE(box(x + 1.7, h - 1.2, z, 1.5, 0.45, 0.25)), WHITE(box(x + 1.7, h - 1.2, z, 0.45, 1.5, 0.25))];
const roofStones = (y, w, d) => [[-w, d], [w * 0.9, -d], [w, d * 0.8], [-w * 0.9, -d * 0.9]].map(([x, z], i) => STONE(lump(x, y, z, 0.7, 0.45, 0.7, i + 2, { split: false }), 0.8));
const drape = (x, y, z, w, h, d, s) => HAY(lump(x, y, z, w, h, d, s, { split: false, rough: 0.1 }));
const huts = {
  // A · low and broad: stone feet, wide shingle roofs, a pointed spire
  shelterA: () => [STONE(box(0, 1.9, 0, 11, 4.6, 8.6), 0.7), STONE(gable(0, 4.2, 0, 11, 2.8, 8.6), 0.85), ...[[-3.8, 1, 2, 1.1], [3.7, 0.8, 1.9, 1], [-3.9, 3.2, 1.7, 0.9], [0.4, 5.1, 2, 0.9], [4, 3.1, 1.6, 0.9]].map(([x, y, w, h], i) => STONE(box(x, y, 4.32, w, h, 0.2), (i % 3) * 0.2)), ...roofs(0, 4.2, 0, 11, 2.9, 8.6, 1.1, 0.7).map(p => ROOF(p)), WOOD(box(0.1, 1.7, 4.4, 2, 3.6, 0.3)), GLASS(box(-2.5, 2.7, 4.4, 1.2, 1.2, 0.25)), STONE(box(3.4, 7.6, -1.6, 1.5, 2.8, 1.5), 0.9), ...flagPole(7.2, 3.2, 10.5)],
  hayHutA: () => [...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [STONE(xf(lathe([[1, -0.8, 0], [0.62, 1.6, 0.6]], 6), { x: a * 3.4, z: b * 2.8 })), STONE(xf(lathe([[0, 1.6, 0], [1.5, 1.6, 0.6], [1.3, 2.05, 1], [0, 2.05, 1]], 7), { x: a * 3.4, z: b * 2.8 }))])), ...logs(0, 2.05, 0, 9, 7.8, 5, 1), WOOD(gable(0, 7, 0, 8.6, 3.2, 7.4), 0.4), ...roofs(0, 7, 0, 8.6, 3.2, 7.4, 1.4, 0.65).map(p => ROOF(p)), DARK(box(0, 4.6, 3.95, 3, 3.6, 0.2)), drape(0, 3.8, 4, 1.7, 1.3, 0.9, 3), ...roofStones(8.9, 2.9, 2.6)],
  rackA: () => [...[-6, 0, 6].map(x => WOOD(bar([x, -0.6, 0], [x, 7, 0], 0.55))), ...[-6, 0, 6].map(x => WOOD(bar([x, 0, 2.2], [x, 5, 0], 0.4))), ...[1.7, 3.3, 4.9].map(y => WOOD(box(0, y + 0.6, 0, 14.4, 0.3, 0.3))), ...[1.5, 3.1, 4.7].flatMap((y, k) => [-3, 3].map((x, i) => drape(x, y, 0.1, 2.9, 1.05, 1.1, k * 3 + i))), ...roofs(0, 6.8, 0, 2.2, 1.1, 14, 0.6, 0.35).map(p => xf(ROOF(p), { ry: Math.PI / 2 }))],
  chapelA: () => [STONE(box(0, 0.4, 0, 12, 1.8, 19), 0.7), WHITE(box(0, 5.1, -1.2, 10.4, 8, 15)), WHITE(gable(0, 9.1, -1.2, 10.4, 5.4, 15)), ...roofs(0, 9.1, -1.2, 10.4, 5.4, 15, 0.9, 0.6).map(p => ROOF(p)), WHITE(box(0, 9, 6.4, 5.4, 16, 5.4)), DARK(box(0, 14.6, 6.4, 5.6, 2.8, 2.6)), DARK(box(0, 14.6, 6.4, 2.6, 2.8, 5.6)), GOLD(xf(lathe([[1.1, -1.1, 0], [0.8, 0.2, 1], [0, 1, 1]], 8), { y: 14.6, z: 9.1 })), RED(xf(lathe([[4.7, 17, 0], [1.9, 20, 0.5], [0, 30, 1]], 4, { turn: TAU / 8 }), { z: 6.4 })), GOLD(bar([0, 29.6, 6.4], [0, 32.6, 6.4], 0.35)), GOLD(box(0, 31.6, 6.4, 1.5, 0.35, 0.35)), WOOD(box(0, 3.1, 9.2, 2.4, 4.2, 0.3)), GLASS(disc(0, 9.2, 9.2, 1.1, 0.25, 8)), ...[-1, 1].flatMap(s => [-5.4, -1, 3].map(z => GLASS(box(s * 5.25, 5.4, z - 0.6, 0.2, 3.4, 1.5))))],
  // B · tall and steep: log walls, roofs nearly to the ground, an onion dome
  shelterB: () => [STONE(box(0, 0.3, 0, 11, 2, 9.4), 0.7), WOOD(gable(0, 1.2, 0, 9.6, 10, 8.4), 0.7), ...roofs(0, 1.2, 0, 9.6, 10, 8.4, 0.9, 0.7).map(p => ROOF(p)), DARK(box(0, 3, 4.3, 2.2, 3.6, 0.2)), GLASS(box(0, 7, 4.3, 1.5, 1.5, 0.2)), ...flowerbox(0, 5.7, 4.6, 2.4), ...flagPole(7.4, 3, 11)],
  hayHutB: () => [...[-1, 1].flatMap(a => [-1, 1].map(b => WOOD(bar([a * 3.5, -0.8, b * 2.8], [a * 2.7, 4, b * 2.3], 0.8)))), WOOD(box(0, 3.8, 0, 8.2, 0.6, 7), 0.9), ...logs(0, 4.1, 0, 7, 6, 4, 1.1), WOOD(gable(0, 8.5, 0, 6.8, 5, 5.8), 0.5), ...roofs(0, 8.5, 0, 6.8, 5, 5.8, 1.1, 0.6).map(p => ROOF(p)), DARK(box(0, 6.4, 3.06, 2.4, 3.2, 0.2)), drape(0, 5.6, 3.2, 1.5, 1.1, 0.8, 4), ...[-0.7, 0.7].map(x => WOOD(bar([x, -0.4, 6.4], [x, 4.4, 3.3], 0.3), 1)), ...[0.8, 1.9, 3].map(y => WOOD(box(0, y, 6.4 - (y + 0.4) * 0.65, 1.6, 0.25, 0.3), 1))],
  rackB: () => [-6, 0, 6].flatMap((x, i) => [WOOD(bar([x, -0.5, 0], [x + 0.2, 8.4, 0], 0.5), 0.8), ...[-1, 1].map(s => WOOD(box(x, 1.1, 0, s > 0 ? 3.4 : 0.35, 0.35, s > 0 ? 0.35 : 3.4), 0.8)), HAY(xf(lathe([[1.5, 1.3, 0], [2.3, 2.1, 0.2], [2, 4, 0.5], [1.1, 6.2, 0.8], [0.3, 7.6, 1], [0, 7.7, 1]], 8, { bump: 0.07, seed: i + 2 }), { x, z: (i % 2) * 1.6 }))]),
  chapelB: () => [STONE(box(0, 0.4, 0, 12, 1.8, 18), 0.7), WHITE(box(0, 4.6, -1.4, 10, 7, 14)), WHITE(gable(0, 8.1, -1.4, 10, 7, 14)), ...roofs(0, 8.1, -1.4, 10, 7, 14, 0.8, 0.6).map(p => ROOF(p)), WHITE(box(0, 9.8, 6, 5.8, 17.6, 5.8)), DARK(box(0, 15.6, 6, 6, 2.8, 2.4)), DARK(box(0, 15.6, 6, 2.4, 2.8, 6)), P(xf(lathe([[4.4, 18.4, 0], [3, 19.4, 0.3], [2.6, 20.2, 0.3], [3.6, 21.8, 0.7], [3.1, 23.6, 0.8], [1.2, 25.4, 0.9], [0.5, 27.4, 1], [0, 28, 1]], 8, { turn: TAU / 16 }), { z: 6 }), 'red'), GOLD(bar([0, 27.6, 6], [0, 30.6, 6], 0.35)), GOLD(box(0, 29.6, 6, 1.5, 0.35, 0.35)), WOOD(box(0, 3, 9, 2.4, 4.2, 0.3)), GOLD(disc(0, 11.4, 9, 1.4, 0.25, 10)), WHITE(disc(0, 11.4, 9.15, 1.1, 0.2, 10)), ...[-1, 1].flatMap(s => [-5, -0.6].map(z => GLASS(box(s * 5.05, 5, z, 0.2, 3.2, 1.6))))],
  // C · all stone: round hut, turf roofs, an open bell wall
  shelterC: () => [STONE(lathe([[5.8, -0.8, 0], [5.5, 1.6, 0.4], [5.3, 1.7, 0.1], [4.8, 3.8, 0.6], [4.5, 3.9, 0.2], [3.5, 6, 0.8], [3.2, 6.1, 0.3], [1.5, 7.8, 1], [0, 8, 1]], 11, { bump: 0.04, seed: 3 })), DARK(box(0, 1.6, 5, 2.2, 4, 1.4)), STONE(box(0, 4, 5.1, 3.8, 0.9, 1.8), 1), ...flagPole(7, 2.4, 10.5)],
  hayHutC: () => [STONE(box(0, 1.4, 0, 10, 4.6, 8), 0.7), ...logs(0, 3.7, 0, 9.4, 7.4, 3, 1), WOOD(gable(0, 6.7, 0, 9.2, 2.4, 7.2), 0.5), ...roofs(0, 6.7, 0, 9.2, 2.4, 7.2, 1.2, 1.1).map(p => P(p, 'mossLow', 'moss')), DARK(box(0, 3.6, 4.05, 3.2, 4.8, 0.2)), drape(0, 2.4, 4.3, 2.2, 1.9, 1.1, 3)],
  rackC: () => [STONE(box(-6.4, 3, 0, 1.6, 7.6, 2.4, 0.86), 0.7), STONE(box(6.4, 3, 0, 1.6, 7.6, 2.4, 0.86), 0.7), ...[2, 4, 6].map(y => WOOD(box(0, y, 0, 12, 0.45, 0.45), 0.9)), ...[1.4, 3.4, 5.4].flatMap((y, k) => [-3.7, 0, 3.7].map((x, i) => drape(x, y, 0, 1.9, 1.2, 1, k * 3 + i)))],
  chapelC: () => [STONE(box(0, 0.2, 0, 11, 1.6, 17), 0.6), STONE(box(0, 4.4, 0, 9.6, 7.2, 15), 0.85), STONE(gable(0, 8, 0, 9.6, 4.4, 15), 0.9), ...roofs(0, 8, 0, 9.6, 4.4, 14, 0.7, 0.6).map(p => ROOF(p)), WHITE(box(0, 8, 7.6, 10.6, 14.4, 1.6)), ...[-1, 1].map(s => WHITE(box(s * 2.5, 17.4, 7.6, 1.5, 4.6, 1.6))), RED(xf(lathe([[5.2, 19.6, 0], [0, 23.4, 1]], 4, { turn: TAU / 8 }), { z: 7.6, sz: 0.5 })), GOLD(xf(lathe([[1.4, -1.4, 0], [1, 0.2, 1], [0, 1.2, 1]], 8), { y: 17.4, z: 7.6 })), GOLD(bar([0, 23, 7.6], [0, 26, 7.6], 0.35)), GOLD(box(0, 25, 7.6, 1.5, 0.35, 0.35)), WOOD(box(0, 2.9, 8.5, 2.6, 4.4, 0.3)), GLASS(disc(0, 8.6, 8.5, 1.4, 0.25, 8))],
};

const SLOTS = { wood: 'wood', dark: 'trunk', red: 'accent', white: 'propSnow', glass: 'glass', roof: 'roof', rockLow: 'bank', rock: 'path', pale: 'propSnow', mossLow: 'leaf', moss: 'leafTop', hay: 'hay', hayLow: 'hayLow', gold: 'subAccent', steel: 'roof' };
export const PIECES = Object.fromEntries(Object.entries({ ...cable, ...rocks, ...huts }).map(([id, f]) => [id, () => ({ body: f().flat(9) })]));
export const trisOf = id => Object.values(PIECES[id]()).flat().reduce((n, p) => n + p.indices.length / 3, 0);
const slotsOf = id => { const s = {}; for (const p of Object.values(PIECES[id]()).flat()) { s[p.lo] = SLOTS[p.lo]; s[p.hi] = SLOTS[p.hi]; } return s; };
// what the picture rig slips into the game
export const PROPS = PIECES;
export const LIB = Object.fromEntries(Object.keys(PIECES).map(id => [id, { desc: id, slots: slotsOf(id), scale: [0.3, 4], size: 1, tris: trisOf(id) }]));
