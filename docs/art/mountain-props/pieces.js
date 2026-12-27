// Edelweiss Peaks props: the FINAL shapes. Owner's pick for the cableway: A, timber and stone, with moving cabins (2026-12-26).
// Rocks: A, round and fat. Huts: mix 2, no hay. Round 1 alternatives: options.js.
//   PIECES[id].build() → { body: [ { positions, indices, w, lo, hi } ] }: metres AS DRAWN (size 1), y up, foot centre at the
//   origin, front facing +z (a station's cables leave there); a vertex colour = mix(slot lo, slot hi, w) in sRGB.
//   The cabin hangs: its origin is the point on the cable. HANG = where the two cables pass: [half the gap, height, z].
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
const ROOF = (p, w = null) => P(p, 'roof', 'white', w === null ? 0.12 : w), STONE = (p, w = null) => P(p, 'rockLow', 'rock', w), GOLD = p => P(p, 'gold'), STEEL = p => P(p, 'steel', 'white', 0.35);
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

const flowerbox = (x, y, z, w) => [P(box(x, y, z, w, 0.5, 0.7), 'mossLow', 'moss'), RED(box(x, y + 0.45, z, w * 0.9, 0.4, 0.6))];

// Rocks may be in play. Each stone is convex (no dents), and the ball hits its drawn faces themselves (MP2): SOLIDS below is the
// plan the stones are cut from. Every rock is round seen from above.
// Changed in MP2 (dev): every flat top rises a little to one point (`lean`), which on a ledge is on the side of the taller
// stone behind it, so a ball that lands on a rock always finds a way down and never lies in a corner. The slab's rim is lower
// and its middle higher, for the same reason.
// a ball-shaped stone of radius r whose middle is `up` m above the ground
const ball = (x, z, r, up, seed, o = {}) => rocky(lump(x, up, z, r * 1.03, r * 1.03, r * 1.03, seed, { rough: 0.025 }), { at: 0.76, minY: up + r * 0.5, ...o });
const domed = (p, n, [dx, dz]) => ({ ...p, positions: p.positions.map((v, i) => (i < p.positions.length - n * 3 ? v : i % 3 === 0 ? v + dx : i % 3 === 2 ? v + dz : v)) });
// an upright rock with nearly straight sides, r wide and h high; lean = [dx, dz]: where the top's highest point is
const post = (x, z, r, h, seed, n = 10, lean = [0, 0]) => rocky(domed(lathe([[r * 1.04, -2.5, 0], [r * 1.05, h * 0.3, 0.4], [r * 1.02, h * 0.7, 0.7], [r, h - r * 0.22, 0.9], [r * 0.78, h, 1], [0, h + r * 0.1, 1]], n, { bump: 0.035, seed, turn: seed }), n, lean), { at: 0.55, minY: h - r * 0.6 }).map(p => xf(p, { x, z }));
const CRAG = [[0, 0, 5, 4.6], [-1, -0.6, 3.9, 8.4], [-0.3, -1.2, 2.8, 11.8], [-1.2, -1.4, 1.7, 14.4], [4.6, 1.8, 3, 2.8], [-4.8, 2.4, 2.4, 2]];
const CLIFF = [[-8.8, 0, 4.4, 13], [-1.4, -0.6, 4.8, 16], [6.8, 0.2, 4.6, 14], [-5.2, 4, 3.1, 7], [2.8, 4.1, 3.3, 8.4], [10.6, 3.4, 2.8, 6]];
// toward the taller stones that stand against this one, 0.6 r (well inside the rim)
const leanOf = (list, i) => {
  const [x, z, r, h] = list[i];
  let dx = 0, dz = 0;
  for (const [X, Z, R, H] of list) { const l = Math.hypot(X - x, Z - z); if (H > h && l < R + r) { dx += (X - x) / l; dz += (Z - z) / l; } }
  const l = Math.hypot(dx, dz);
  return l ? [dx / l * r * 0.6, dz / l * r * 0.6] : [0, 0];
};
// what the ball hits, m as drawn: [x, z, radius, height of the middle] for a ball, [x, z, radius, height of the rim] for a post
export const SOLIDS = { boulder: { balls: [[0, 0, 6.2, 4], [7.2, 2.8, 2.5, 1.6], [-6.4, 3.4, 1.8, 1.1]] }, slab: { posts: [[0, 0, 7, 2]] }, crag: { posts: CRAG }, cliff: { posts: CLIFF } };
const logs = (x, y, z, w, d, n, h = 1) => Array.from({ length: n }, (_, i) => WOOD(box(x, y + (i + 0.5) * h, z, w - (i % 2) * 0.5, h * 0.92, d - ((i + 1) % 2) * 0.5), 0.25 + (i % 2) * 0.55));
const flagPole = (x, z, h) => [WOOD(bar([x, 0, z], [x, h, z], 0.35), 0.8), RED(box(x + 1.7, h - 1.2, z, 3.2, 2.2, 0.15)), WHITE(box(x + 1.7, h - 1.2, z, 1.5, 0.45, 0.25)), WHITE(box(x + 1.7, h - 1.2, z, 0.45, 1.5, 0.25))];
const roofStones = (y, w, d) => [[-w, d], [w * 0.9, -d], [w, d * 0.8], [-w * 0.9, -d * 0.9]].map(([x, z], i) => STONE(lump(x, y, z, 0.7, 0.45, 0.7, i + 2, { split: false }), 0.8));

const station = () => [STONE(box(0, 0.55, 0, 11.2, 1.7, 17), 0.75), ...[-6.55, 6.55].map(x => STONE(box(x, 2, 0, 1.9, 4.6, 17), 0.75)), ...[-6.4, 6.4].map(x => WOOD(box(x, 8, 0, 1.4, 7.6, 16))), WOOD(box(0, 8, -7.4, 13, 7.6, 1.2)), P(box(0, 6.6, 2.5, 11.6, 10.6, 0.3), 'inside'), WOOD(gable(0, 11.7, -7.6, 14.4, 4.4, 0.8), 0.8), WOOD(gable(0, 11.7, 6.4, 14.4, 4.4, 0.8), 0.8), WOOD(box(0, 11.9, 7.4, 15, 1, 1)),
    ...roofs(0, 11.7, 0, 14.4, 4.6, 16, 2, 0.8).map(p => ROOF(p)), RED(disc(0, 10.1, 3.4, 2.8, 0.7)), WHITE(disc(0, 10.1, 3.9, 1.75, 0.3)), RED(disc(0, 10.1, 4.2, 0.75, 0.5, 8)), WHITE(disc(0, 14.1, 7, 1.15, 0.3, 10)), RED(disc(0, 14.1, 7.25, 0.65, 0.2, 8)),
    ...[-1, 1].flatMap(s => [GLASS(box(s * 7.15, 8, -2, 0.2, 2.4, 3)), GLASS(box(s * 7.15, 8, 3.6, 0.2, 2.4, 3)), ...flowerbox(0, 0, 0, 3.4).map(p => xf(p, { ry: Math.PI / 2, x: s * 7.4, y: 6.4, z: -2 }))])];
const SHAPES = {
  mountainStation: station,
  // the same house with a lower wing for waiting passengers, a clock and a bench: the end of the line
  valleyStation: () => [...station(), STONE(box(12, 1, -1.5, 9.4, 2.6, 11), 0.75), WOOD(box(11.8, 4.4, -1.5, 8.6, 4.6, 10)), ROOF(xf(box(0, 0, 0, 11.4, 0.8, 12.6), { x: 12.2, y: 7.5, z: -1.5, rz: -0.2 })), GLASS(box(12.4, 4.8, 3.6, 4, 2, 0.25)), ...flowerbox(12.4, 3.3, 3.9, 4.6),
    WOOD(bar([18, 0, 7], [18, 7.6, 7], 0.5)), WHITE(disc(18, 8.4, 7, 1.5, 0.5, 10)), DARK(box(18, 8.8, 7.32, 0.25, 1, 0.12)), DARK(box(18.35, 8.4, 7.32, 0.8, 0.25, 0.12)), WOOD(box(12, 1.6, 6, 4.6, 0.35, 1.3), 1), DARK(box(12, 0.8, 6, 3.6, 1.4, 0.6))],
  pylon: () => [STONE(box(0, 0.4, 0, 9.5, 2.4, 5, 0.86), 0.7), ...[-1, 1].map(s => WOOD(bar([s * 4, 1, 0], [s * 1.9, 24.5, 0], 1.35, 1.5))), ...[8, 15.5].map(y => WOOD(box(0, y, 0, 8.4 - y * 0.2, 1, 1), 0.9)), WOOD(bar([-3.2, 8, 0], [2.3, 15.5, 0], 0.75), 0.6), WOOD(box(0, 24.2, 0, 10, 1.3, 1.5), 0.9), ...[-1, 1].flatMap(s => [RED(box(s * 5, 25.2, 0, 0.8, 1, 3.4)), WOOD(bar([s * 2.2, 21.6, 0], [s * 4.1, 24, 0], 0.7))]), ...roofs(0, 26.4, 0, 12, 1.8, 2.6, 0.8, 0.5).map(p => ROOF(p)), WOOD(box(0, 25.8, 0, 0.9, 2.6, 0.9))],
  cabin: () => [STEEL(box(0, 0.1, 0, 0.7, 0.7, 2.6)), STEEL(bar([0, 0, 0], [0, -2.7, 0], 0.5)), RED(box(0, -6.6, 0, 4, 1.9, 5.8)), GLASS(box(0, -4.7, 0, 3.7, 2.1, 5.5)), ...[-1, 1].flatMap(s => [-1, 1].map(q => RED(box(s * 1.75, -4.7, q * 2.65, 0.55, 2.1, 0.55)))), ...[-1, 1].map(s => RED(box(s * 1.85, -4.7, 0, 0.35, 2.1, 0.5))), WHITE(box(0, -3.3, 0, 4.5, 0.8, 6.3, 0.72)), WHITE(box(0, -6.4, 0, 4.12, 0.5, 5.92)), DARK(box(0, -7.75, 0, 3.4, 0.5, 5))],
  boulder: () => SOLIDS.boulder.balls.map(([x, z, r, up], i) => ball(x, z, r, up, 3 + i, i ? { cap: null } : {})),
  slab: () => rocky(lathe([[6.9, -2, 0], [7.15, 1.1, 0.5], [6.75, 2, 1], [0, 2.45, 1]], 14, { bump: 0.02, seed: 4 }), { cap: 'pale', at: 0.9 }),
  crag: () => CRAG.map(([x, z, r, h], i) => post(x, z, r, h, 11 + i * 3, 9 - (i > 2), leanOf(CRAG, i))),
  cliff: () => CLIFF.map(([x, z, r, h], i) => post(x, z, r, h, 3 + i, 9, leanOf(CLIFF, i))),
  // huts: mix 2 (owner), the A-frame with a log hut, stacked firewood and the pointed church
  aFrame: () => [STONE(box(0, 0.3, 0, 11, 2, 9.4), 0.7), WOOD(gable(0, 1.2, 0, 9.6, 10, 8.4), 0.7), ...roofs(0, 1.2, 0, 9.6, 10, 8.4, 0.9, 0.7).map(p => ROOF(p)), DARK(box(0, 3, 4.3, 2.2, 3.6, 0.2)), GLASS(box(0, 7, 4.3, 1.5, 1.5, 0.2)), ...flowerbox(0, 5.7, 4.6, 2.4), ...flagPole(7.4, 3, 11)],
  chapel: () => [STONE(box(0, 0.4, 0, 12, 1.8, 19), 0.7), WHITE(box(0, 5.1, -1.2, 10.4, 8, 15)), WHITE(gable(0, 9.1, -1.2, 10.4, 5.4, 15)), ...roofs(0, 9.1, -1.2, 10.4, 5.4, 15, 0.9, 0.6).map(p => ROOF(p)), WHITE(box(0, 9, 6.4, 5.4, 16, 5.4)), DARK(box(0, 14.6, 6.4, 5.6, 2.8, 2.6)), DARK(box(0, 14.6, 6.4, 2.6, 2.8, 5.6)), GOLD(xf(lathe([[1.1, -1.1, 0], [0.8, 0.2, 1], [0, 1, 1]], 8), { y: 14.6, z: 9.1 })), RED(xf(lathe([[4.7, 17, 0], [1.9, 20, 0.5], [0, 30, 1]], 4, { turn: TAU / 8 }), { z: 6.4 })), GOLD(bar([0, 29.6, 6.4], [0, 32.6, 6.4], 0.35)), GOLD(box(0, 31.6, 6.4, 1.5, 0.35, 0.35)), WOOD(box(0, 3.1, 9.2, 2.4, 4.2, 0.3)), GLASS(disc(0, 9.2, 9.2, 1.1, 0.25, 8)), ...[-1, 1].flatMap(s => [-5.4, -1, 3].map(z => GLASS(box(s * 5.25, 5.4, z - 0.6, 0.2, 3.4, 1.5))))],
  logHut: () => [...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [STONE(xf(lathe([[1, -0.8, 0], [0.62, 1.6, 0.6]], 6), { x: a * 3.4, z: b * 2.8 })), STONE(xf(lathe([[0, 1.6, 0], [1.5, 1.6, 0.6], [1.3, 2.05, 1], [0, 2.05, 1]], 7), { x: a * 3.4, z: b * 2.8 }))])), ...logs(0, 2.05, 0, 9, 7.8, 5, 1), WOOD(gable(0, 7, 0, 8.6, 3.2, 7.4), 0.4), ...roofs(0, 7, 0, 8.6, 3.2, 7.4, 1.4, 0.65).map(p => ROOF(p)), WOOD(box(0, 4.2, 4, 2.4, 3.8, 0.25), 1), ...[-1, 1].flatMap(s => [GLASS(box(s * 2.9, 4.8, 3.95, 1.3, 1.4, 0.2)), ...flowerbox(s * 2.9, 3.8, 4.15, 1.7)]), WOOD(box(0, 1.4, 4.9, 2.6, 0.4, 1.4), 1), WOOD(box(0, 0.5, 6, 2.6, 0.4, 1.4), 1), ...roofStones(8.9, 2.9, 2.6)],
  woodPile: () => [...[-6, 6].flatMap(x => [-1.3, 1.3].map(z => WOOD(bar([x, -0.6, z], [x, z > 0 ? 5.6 : 4.8, z], 0.55)))), P(box(0, 2.2, 0, 11.2, 4.2, 1.8), 'dark'), ...Array.from({ length: 27 }, (_, i) => { const row = Math.floor(i / 9); return P(disc(-4.8 + (i % 9) * 1.15 + (row % 2) * 0.55, 0.9 + row * 1.25, 0, 0.6, 2.5, 6), 'wood', 'cut', i % 3 ? 0.75 : 0.45); }), ROOF(xf(box(0, 0, 0, 14.4, 0.5, 5), { y: 5.4, rx: 0.22 }))],
};
export const HANG = { mountainStation: [3.2, 10, 9], valleyStation: [3.2, 10, 9], pylon: [5.75, 25.5, 0] };

const SLOTS = { wood: 'wood', dark: 'trunk', red: 'accent', white: 'propSnow', glass: 'glass', roof: 'roof', rockLow: 'bank', rock: 'path', pale: 'propSnow', mossLow: 'leaf', moss: 'leafTop', gold: 'subAccent', steel: 'roof', cut: 'path', inside: 'indoor' };
const parts = v => ({ body: v.flat(9) });
const slotsOf = list => Object.fromEntries([...new Set(list.flatMap(p => [p.lo, p.hi]))].map(k => [k, SLOTS[k]]));
export const trisOf = list => list.reduce((n, p) => n + p.indices.length / 3, 0);
export const PIECES = Object.fromEntries(Object.entries(SHAPES).map(([id, f]) => { const all = parts(f()).body; return [id, { build: () => parts(f()), slots: slotsOf(all), size: 1, tris: trisOf(all) }]; }));
// what the picture rig slips into the game
export const PROPS = Object.fromEntries(Object.keys(PIECES).map(id => [id, PIECES[id].build]));
export const LIB = Object.fromEntries(Object.entries(PIECES).map(([id, p]) => [id, { desc: id, slots: p.slots, scale: [0.3, 4], size: 1, tris: p.tris }]));
