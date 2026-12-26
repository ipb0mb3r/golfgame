// Buttercup Meadows props: the FINAL shapes (owner picks 2026-12-23: hay A, walls A, oak and stump A, trunk C). Build spec:
// SPEC.md beside this file. The round 1 alternatives are in options.js. Same form as docs/art/big-props/pieces.js:
//   PIECES[id].build() → { <part>: [ { positions, indices, w, lo, hi } ] }: metres at 1×, y up, foot centre at the origin,
//   front facing +z; a vertex colour = mix(slot lo, slot hi, w) in sRGB. PIECES[id].slots = slot → palette key,
//   .size = the drawn size, .pivot = where a moving part's own origin sits (greatOak's swing).
//   WALL = the wall as a FENCE LOOK (post + span, x 0 → 1, src/core/fenceShapes.js): SPEC §4.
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


// ─────────────── 1. Haymaking ───────────────
const HAY = (p, w = null) => P(p, 'hayLow', 'hay', w), WOOD = (p, w = null) => P(p, 'dark', 'wood', w), DARK = p => P(p, 'dark'), RED = p => P(p, 'red');
// a round bale lying along x, its foot at y 0: rounded rim, swirl on both ends, two bands of twine
function roundBale({ r = 1.25, len = 1.9, n = 12, bands = true, swirl = true } = {}) {
  const h = len / 2, side = { rz: Math.PI / 2, y: r }, out = [HAY(xf(lathe([[r * 0.88, -h, 0.35], [r, -h + 0.16, 0.6], [r, h - 0.16, 0.6], [r * 0.88, h, 0.35]], n, { turn: TAU / n / 2 }), side))];
  // paint by height: dark belly, light back
  out[0].w = out[0].w.map((_, i) => 0.2 + 0.8 * Math.max(0, Math.min(1, out[0].positions[i * 3 + 1] / (2 * r))));
  for (const s of [-1, 1]) {
    out.push(HAY(xf(lathe([[r * 0.88, 0, 0.75], [r * 0.6, 0, 0.75]], n, { turn: TAU / n / 2 }), { ...side, x: s * h }), 0.8));
    if (swirl) out.push(HAY(xf(lathe([[r * 0.6, 0, 0], [r * 0.3, 0, 0]], n), { ...side, x: s * (h + 0.0) }), 0.05), HAY(xf(lathe([[r * 0.3, 0, 1], [0, 0, 1]], n), { ...side, x: s * (h + 0.02) }), 0.9));
    else out.push(HAY(xf(lathe([[r * 0.6, 0, 0], [0, 0, 0]], n), { ...side, x: s * h }), 0.1));
  }
  if (bands) for (const x of [-0.42, 0.42]) out.push(P(xf(lathe([[r + 0.025, -0.07, 0], [r + 0.025, 0.07, 0]], n, { turn: TAU / n / 2 }), { ...side, x }), 'twine'));
  return out;
}
// a cart wheel in the x–y plane
const wheel = (x, y, z, r) => xf([WOOD(lathe([[r, -0.12, 0], [r, 0.12, 0.3], [r * 0.76, 0.12, 0.3], [r * 0.76, -0.12, 0]], 10), 0.05), ...[0, 1, 2].map(k => WOOD(xf(box(0, 0, 0, r * 1.7, 0.12, 0.18), { ry: k * TAU / 6 }), 0.8)), RED(lathe([[0.22, -0.18, 0], [0.22, 0.18, 0], [0, 0.2, 0]], 6))], { x, y, z, rx: Math.PI / 2 });
const pitchfork = (x, y, z, rz) => xf([WOOD(box(0, 1.2, 0, 0.12, 2.4, 0.12), 0.9), DARK(box(0, 2.4, 0, 0.62, 0.1, 0.1)), ...[-0.27, 0, 0.27].map(k => DARK(box(k, 2.72, 0, 0.08, 0.6, 0.08)))], { x, y, z, rz });
// a wagon bed with ladder ends
const wagon = (L = 5, W = 2.1) => [WOOD(box(0, 1.25, 0, L, 0.24, W)), ...[-1, 1].flatMap(s => [WOOD(box(0, 1.75, s * (W / 2 + 0.05), L, 0.3, 0.14), 0.9), wheel(-L * 0.32, 0.82, s * (W / 2 + 0.22), 0.82), wheel(L * 0.32, 0.82, s * (W / 2 + 0.22), 0.82), WOOD(bar([s * L / 2, 1.2, -W * 0.38], [s * (L / 2 + 0.45), 3.2, -W * 0.38], 0.16)), WOOD(bar([s * L / 2, 1.2, W * 0.38], [s * (L / 2 + 0.45), 3.2, W * 0.38], 0.16)), WOOD(box(s * (L / 2 + 0.28), 2.5, 0, 0.12, 0.18, W * 0.95), 0.9)]).flat(9)];


// ─────────────── 2. Field walls (4 m panels along x) ───────────────
const STONE = (p, w) => P(p, 'stone', 'stoneTop', w);
function dryPanel(seed, { len = 4, drop = 0, caps = true } = {}) { // two courses of big stones, leaning cap stones
  const r = rnd(seed), out = [], topAt = x => 1.5 - drop * Math.max(0, (x + len / 2) / len);
  for (let j = 0; j < 2; j++) { let x = -len / 2; const y = 0.27 + j * 0.5; while (x < len / 2 - 0.05) { let L = 0.75 + r() * 0.5; if (len / 2 - x - L < 0.5) L = len / 2 - x; if (y + 0.2 < topAt(x + L / 2)) out.push(STONE(xf(block(0, 0, 0, L - 0.05, 0.53, 0.95 - j * 0.12 + r() * 0.14, 0.94), { x: x + L / 2, y, rz: (r() - 0.5) * 0.08 }), 0.1 + r() * 0.45)); x += L; } }
  if (caps) for (let x = -len / 2 + 0.25; x < len / 2; x += 0.5) if (topAt(x) > 1.35) out.push(STONE(xf(block(0, 0, 0, 0.36, 0.55 + r() * 0.16, 0.8, 0.8), { x, y: 1.25, rz: 0.2 + r() * 0.12 }), 0.45 + r() * 0.35));
  return out;
}
const rubble = seed => { const r = rnd(seed); return [[2.4, 0.4], [2.8, -0.4], [1.9, 0.95], [1.5, -0.95], [3.2, 0.25]].map(([x, z], i) => STONE(xf(box(0, 0, 0, 0.6, 0.38, 0.5, 0.9), { x, y: 0.17, z, ry: i * 1.1, rz: 0.1 }), 0.2 + r() * 0.5)); };
const stepsWood = () => [-1, 1].flatMap(s => [WOOD(box(0, 0.5, s * 1.05, 1.3, 0.16, 0.55), 0.9), WOOD(box(0, 1.0, s * 0.72, 1.3, 0.16, 0.5), 0.9), ...[-0.5, 0.5].map(x => WOOD(box(x, 0.45, s * 0.95, 0.16, 0.95, 0.16), 0.3))]).concat([WOOD(box(0.75, 1.2, 0.75, 0.2, 2.4, 0.2), 0.7)]);
const buttercup = (x, y, z, r) => [P(xf(lathe([[0, 0.1, 0], [r, 0.03, 0], [r * 0.8, -0.05, 0]], 5), { rx: Math.PI / 2, x, y, z }), 'sun')];

// ─────────────── 3. Old giants ───────────────
const LEAF = (p, lift = 0) => ({ ...P(p, 'leafLow', 'leafTop'), w: p.w.map(v => Math.max(0, Math.min(1, v * 0.8 + lift))) });
const BARK = p => P(p, 'dark', 'wood');
const swingPart = len => [DARK(box(-0.6, -len / 2, 0, 0.12, len, 0.12)), DARK(box(0.6, -len / 2, 0, 0.12, len, 0.12)), RED(box(0, -len, 0, 1.7, 0.2, 0.65))];
// flared roots round a foot of radius r
// roots: round bars from (`from` out, high up) sloping down into the ground (deep under it), at = [[angle, out], ...]. What the
// ball hits is the same bars (config NATURALS.roots = these numbers × the drawn size), so change the two together
const roots = (r, from, high, deep, at) => at.map(([a, out], i) => BARK(tube([[Math.cos(a) * from, high, Math.sin(a) * from, r * 1.06], [Math.cos(a) * out, -deep, Math.sin(a) * out, r * 1.06]], 6, { wAll: 0.14 + 0.09 * (i % 4) })));
// the pale ring between the ends (end 0 = first, 1 = last) of two tubes of n sides
const rim = (outer, inner, n, end) => {
  const cut = p => p.positions.slice(end ? -3 * n : 0, end ? undefined : 3 * n), indices = [];
  for (let i = 0; i < n; i++) { const b = (i + 1) % n; indices.push(i, b, b + n, i, b + n, i + n); }
  return P({ positions: [...cut(outer), ...cut(inner)], w: Array(2 * n).fill(0.9), indices }, 'cut');
};
const moss = (x, y, z, rx, ry, rz, s) => P(lump(x, y, z, rx, ry, rz, s, { split: false }), 'leafLow', 'leafTop');

const SHAPES = {
  haycock: () => [HAY(lathe([[1.55, 0, 0], [1.95, 0.35, 0], [1.85, 0.95, 0.35], [1.25, 1.55, 0.6], [1.0, 1.6, 0.1]], 10, { bump: 0.05 })), HAY(lathe([[1.05, 1.4, 0.05], [1.4, 1.65, 0.1], [1.25, 2.2, 0.6], [0.7, 2.8, 0.95], [0, 3.0, 1]], 10, { bump: 0.05, seed: 2, turn: 0.3 }))],
  roundBale: () => roundBale(),
  baleStack: () => [[-2.55, 0], [0, 0], [2.55, 0], [-1.28, 2.18], [1.28, 2.18], [0, 4.36]].map(([z, y]) => xf(roundBale({ n: 10, bands: false }), { z, y, ry: 0 })).map(p => xf(p, { ry: Math.PI / 2 })),
  hayCart: () => [wagon(), HAY(lump(0, 2.35, 0, 3.0, 1.55, 1.75, 4, { flat: 0.55, w0: 0.1 })), HAY(lump(0.2, 3.45, 0, 1.8, 0.95, 1.15, 8, { w0: 0.3 })), pitchfork(-1.2, 3.1, 0.2, 0.5)],
  wallEnd: () => [...dryPanel(6, { drop: 1.35 }), ...rubble(4)],
  wallStile: () => [...dryPanel(9), ...stepsWood()],
  // stone pillars, timber frame, a little red roof, a sign with three buttercups
  fieldGate: () => [...[-1, 1].flatMap(s => [STONE(box(s * 3.1, 0.95, 0, 1.25, 1.9, 1.25, 0.92), 0.2), STONE(box(s * 3.1, 2.05, 0, 1.5, 0.3, 1.5), 0.85), WOOD(box(s * 3.1, 3.5, 0, 0.42, 2.8, 0.42), 0.7), WOOD(bar([s * 3.1, 3.5, 0], [s * 1.7, 4.8, 0], 0.28), 0.9)]), WOOD(box(0, 4.95, 0, 7.8, 0.45, 0.5), 0.8), ...[-1, 1].map(s => P(xf(box(0, 0, 0, 8.6, 0.24, 1.5), { rx: s * 0.62, y: 5.72, z: s * 0.55 }), 'red')), P(box(0, 4.05, 0, 2.6, 0.95, 0.2), 'stoneTop'), ...buttercup(0, 4.05, 0.16, 0.36), ...buttercup(-0.8, 4.05, 0.16, 0.24), ...buttercup(0.8, 4.05, 0.16, 0.24)],
  // low and very broad; the swing is its own part, its origin at the limb (it swings about x)
greatOak: () => ({ body: [BARK(tube([[0, -0.4, 0, 1.32], [0, 1.4, 0, 1.25], [0.1, 4.2, 0, 1.1], [0.1, 6.2, 0, 1.2]], 8, { bump: 0.03 })), ...roots(0.4, 0.8, 0.7, 0.55, [[0.2, 2.9], [1.15, 2.7], [2.35, 3], [3.3, 2.7], [4.35, 2.9], [5.35, 2.8]]), BARK(tube([[0, 4.6, 0, 0.75], [3.8, 6.4, 0.6, 0.55], [7.6, 7.0, 0.9, 0.42]], 6)), BARK(tube([[0, 4.9, 0, 0.75], [-3.6, 7, -0.4, 0.55], [-7.4, 8.6, -0.6, 0.35]], 6)), BARK(tube([[0, 5.6, 0, 0.7], [0.8, 8, -2.6, 0.5]], 6)),
    LEAF(lump(0, 11.2, 0, 6.2, 3.1, 5.2, 2, { flat: 0.6 }), 0.25), LEAF(lump(-7.0, 9.6, -0.6, 4.8, 2.7, 4.2, 3, { flat: 0.6 }), 0.1), LEAF(lump(7.4, 9.2, 0.6, 5.0, 2.6, 4.2, 4, { flat: 0.6 }), 0.08), LEAF(lump(1.6, 9.3, -6.0, 5.0, 2.5, 4.2, 5, { flat: 0.6 }), 0.05), LEAF(lump(-1.2, 9.1, 6.0, 5.0, 2.4, 4.2, 6, { flat: 0.6 }), 0.08)],
    swing: swingPart(5.2) }),
  hollowStump: () => [BARK(lathe([[1.72, -0.2, 0], [1.68, 0.8, 0.2], [1.58, 2.3, 0.7]], 10, { bump: 0.03 })), P(lathe([[1.58, 2.3, 0.9], [1.05, 2.35, 0.9]], 10, { bump: 0.03 }), 'cut'), DARK(lathe([[1.05, 2.35, 0], [0.9, 1.0, 0], [0, 1.0, 0]], 10, { bump: 0.03 })), ...roots(0.44, 1, 0.8, 0.6, [[0.15, 3.2], [1.5, 2.9], [2.65, 3.3], [3.95, 3], [5.2, 3.2]]), moss(1.1, 2.4, 0.6, 0.75, 0.4, 0.65, 3), moss(-2.2, 0.3, 1.3, 1, 0.6, 0.8, 5)],
  // lies along x, open at both ends
  hollowLog: () => { const n = 12, L = 9.5, Y = 2.0625, bark = tube([[-L, Y, 0, 2.33], [-3, Y, 0, 2.29], [3, Y, 0, 2.27], [L, Y, 0, 2.26]], n, { bump: 0.02 }), hollow = tube([[-L, Y, 0, 1.7], [L, Y, 0, 1.62]], n, { bump: 0.02, wAll: 0 }); return [BARK(bark), P(hollow, 'dark'), rim(bark, hollow, n, 0), rim(bark, hollow, n, 1), BARK(tube([[-3.4, 4, 0, 0.75], [-4.6, 6.2, 0.5, 0.5]], 6, { caps: [false, true] })), BARK(tube([[4.6, 3.6, 0.4, 0.55], [6.0, 5.2, 1.2, 0.35]], 6, { caps: [false, true] })), moss(-6.6, 4.3, 0, 2.2, 0.5, 1.3, 3), moss(1.2, 4.2, 0, 2.7, 0.5, 1.4, 4), moss(-8, 0.4, 2.6, 1.2, 0.8, 0.9, 7), moss(7, 0.3, 2.3, 1.5, 0.8, 0.9, 9)]; },
};

const KEYS = { hay: 'hay', hayLow: 'hayLow', twine: 'trunk', wood: 'wood', dark: 'trunk', red: 'roof', stone: 'rock', stoneTop: 'propSnow', sun: 'propA', leafLow: 'leafLow', leafTop: 'leafTop', cut: 'path' };
export const NEW_KEYS = { hay: '#ffc21a', hayLow: '#c58a52' }; // two optional palette keys with fixed defaults (like cowCoat), SPEC §3
const SIZE = { haycock: 1.8, roundBale: 1.8, baleStack: 1.8, hayCart: 1.8, wallEnd: 1.5, wallStile: 1.5, fieldGate: 1.6, greatOak: 1.5, hollowStump: 0.9, hollowLog: 0.8 };
const PIVOT = { greatOak: { swing: [6.4, 6.7, 0.8] } };
const parts = v => (Array.isArray(v) ? { body: v.flat(9) } : Object.fromEntries(Object.entries(v).map(([k, p]) => [k, p.flat(9)])));
const slotsOf = list => Object.fromEntries([...new Set(list.flatMap(p => [p.lo, p.hi]))].map(s => [s, KEYS[s]]));
export const trisOf = list => list.reduce((n, p) => n + p.indices.length / 3, 0);
export const PIECES = Object.fromEntries(Object.entries(SHAPES).map(([id, f]) => {
  const build = () => parts(f()), all = Object.values(build()).flat();
  return [id, { build, slots: slotsOf(all), size: SIZE[id], tris: trisOf(all), ...(PIVOT[id] && { pivot: PIVOT[id] }) }];
}));
// the wall as a fence look: a taller joint stone as the `post`, one 4 m panel as the `span` (x 0 → 1)
export const WALL = {
  spacing: 4,
  post: () => [STONE(block(0, 0.8, 0, 0.5, 1.6, 1.08, 0.86), 0.55)],
  span: () => dryPanel(3).map(p => xf(p, { x: 0.5, sx: 0.25 })),
};
// only for the picture rig: the moving part put in place, a 4 m panel, the shapes under the game's own names
export const RIG = { ...SHAPES, stoneWall: () => [...WALL.post().map(p => xf(p, { x: -2 })), ...dryPanel(3)] };
export const MEADOW_PROPS = Object.fromEntries(Object.entries(RIG).map(([id, f]) => [id, () => { const v = parts(f()); for (const [k, [x, y, z]] of Object.entries(PIVOT[id] ?? {})) v[k] = xf(v[k], { x, y, z }); return v; }]));
export const MEADOW_LIB = Object.fromEntries(Object.entries(MEADOW_PROPS).map(([id, f]) => { const all = Object.values(f()).flat(); return [id, { desc: id, slots: slotsOf(all), scale: [0.3, 4], size: SIZE[id] ?? 1.5, tris: trisOf(all) }]; }));
