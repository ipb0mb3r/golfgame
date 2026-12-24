// Buttercup Meadows props, ROUND 1 OPTIONS (kept for history; the chosen, final shapes are in pieces.js). Plain data in the game's
// big-prop format (src/core/bigPropShapes.js): PIECES[id]() → { <part>: [ { positions, indices, w, lo, hi } ] }, metres,
// y up, foot centre at the origin, front facing +z; lo / hi = slot names, vertex colour = mix(lo, hi, w).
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
const squareBale = (w = 2.4, h = 1.1, d = 1.2) => [HAY(box(0, h / 2, 0, w, h, d)), ...[-0.27, 0.27].map(k => P(box(w * k, h / 2, 0, 0.12, h + 0.05, d + 0.05), 'twine'))];
// a cart wheel in the x–y plane
const wheel = (x, y, z, r) => xf([WOOD(lathe([[r, -0.12, 0], [r, 0.12, 0.3], [r * 0.76, 0.12, 0.3], [r * 0.76, -0.12, 0]], 10), 0.05), ...[0, 1, 2].map(k => WOOD(xf(box(0, 0, 0, r * 1.7, 0.12, 0.18), { ry: k * TAU / 6 }), 0.8)), RED(lathe([[0.22, -0.18, 0], [0.22, 0.18, 0], [0, 0.2, 0]], 6))], { x, y, z, rx: Math.PI / 2 });
const pitchfork = (x, y, z, rz) => xf([WOOD(box(0, 1.2, 0, 0.12, 2.4, 0.12), 0.9), DARK(box(0, 2.4, 0, 0.62, 0.1, 0.1)), ...[-0.27, 0, 0.27].map(k => DARK(box(k, 2.72, 0, 0.08, 0.6, 0.08)))], { x, y, z, rz });
// a wagon bed with ladder ends
const wagon = (L = 5, W = 2.1) => [WOOD(box(0, 1.25, 0, L, 0.24, W)), ...[-1, 1].flatMap(s => [WOOD(box(0, 1.75, s * (W / 2 + 0.05), L, 0.3, 0.14), 0.9), wheel(-L * 0.32, 0.82, s * (W / 2 + 0.22), 0.82), wheel(L * 0.32, 0.82, s * (W / 2 + 0.22), 0.82), WOOD(bar([s * L / 2, 1.2, -W * 0.38], [s * (L / 2 + 0.45), 3.2, -W * 0.38], 0.16)), WOOD(bar([s * L / 2, 1.2, W * 0.38], [s * (L / 2 + 0.45), 3.2, W * 0.38], 0.16)), WOOD(box(s * (L / 2 + 0.28), 2.5, 0, 0.12, 0.18, W * 0.95), 0.9)]).flat(9)];

const hay = {
  // A · round and soft: rounded tiers like the game's trees
  hayA_cock: () => [HAY(lathe([[1.55, 0, 0], [1.95, 0.35, 0], [1.85, 0.95, 0.35], [1.25, 1.55, 0.6], [1.0, 1.6, 0.1]], 10, { bump: 0.05 })), HAY(lathe([[1.05, 1.4, 0.05], [1.4, 1.65, 0.1], [1.25, 2.2, 0.6], [0.7, 2.8, 0.95], [0, 3.0, 1]], 10, { bump: 0.05, seed: 2, turn: 0.3 }))],
  hayA_bale: () => roundBale(),
  hayA_stack: () => [[-2.55, 0], [0, 0], [2.55, 0], [-1.28, 2.18], [1.28, 2.18], [0, 4.36]].map(([z, y]) => xf(roundBale({ n: 10, bands: false }), { z, y, ry: 0 })).map(p => xf(p, { ry: Math.PI / 2 })),
  hayA_cart: () => [wagon(), HAY(lump(0, 2.35, 0, 3.0, 1.55, 1.75, 4, { flat: 0.55, w0: 0.1 })), HAY(lump(0.2, 3.45, 0, 1.8, 0.95, 1.15, 8, { w0: 0.3 })), pitchfork(-1.2, 3.1, 0.2, 0.5)],
  // B · tall and shaggy: old-style stacks with a point and layered skirts
  hayB_cock: () => [...[[0, 1.75, 1.0, 1.35], [0.95, 1.5, 0.75, 1.25], [1.95, 1.15, 0.3, 1.35]].map(([y, r, rt, h], k) => HAY(lathe([[r * 0.8, y, 0], [r, y + 0.12, 0], [r * 0.93, y + 0.4, 0.55 + k * 0.1], [rt, y + h, 0.75 + k * 0.12]], 9, { bump: 0.09, seed: k + 3, turn: k * 0.4 }))), WOOD(box(0, 3.75, 0, 0.17, 1.3, 0.17), 0.4)],
  hayB_bale: () => [...roundBale({ r: 1.35, len: 1.5, bands: false }), RED(xf(lathe([[1.38, -0.24, 0], [1.38, 0.24, 0]], 12, { turn: TAU / 24 }), { rz: Math.PI / 2, y: 1.35 }))],
  hayB_stack: () => { const S = [[-3.4, 0.86], [-2.6, 1], [0, 1.05], [2.6, 1], [3.4, 0.86]], prof = [[1.75, 0, 0], [2.15, 1.9, 0.5], [2.45, 2.0, 0.05], [2.2, 2.6, 0.7], [1.2, 3.8, 0.85], [0, 4.5, 1]], ring = prof.length * 2 - 1, positions = [], w = [], indices = [];
    for (const [x, k] of S) for (let i = 0; i < ring; i++) { const m = i < prof.length ? prof[i] : prof[ring - 1 - i], s = i < prof.length ? 1 : -1; positions.push(x * (1 + (m[1] === 2 ? 0.05 : 0)), m[1] * (0.86 + 0.14 * k), s * m[0] * k); w.push(m[2]); }
    for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i + 1 < ring; i++) { const a = j * ring + i; indices.push(a, a + 1, a + ring + 1, a, a + ring + 1, a + ring); }
    for (const j of [0, S.length - 1]) for (let i = 0; i < prof.length - 1; i++) { const a = j * ring + i, b = j * ring + ring - 1 - i; indices.push(a, a + 1, b - 1, a, b - 1, b); }
    return [HAY({ positions, w, indices }), ...[-0.4, 0.4].map(x => WOOD(bar([1.6 + x, 0, 3.7], [1.6 + x, 3.9, 1.75], 0.16), 0.9)), ...[0.7, 1.5, 2.3, 3.1].map(y => WOOD(box(1.6, y, 3.7 - y * 0.5, 0.9, 0.14, 0.14), 0.9))]; },
  hayB_cart: () => [WOOD(box(0, 1.35, 0, 3.6, 0.24, 2)), ...[-1, 1].flatMap(s => [WOOD(box(0, 1.8, s * 1.05, 3.6, 0.3, 0.14), 0.9), wheel(-0.2, 1.15, s * 1.3, 1.15), WOOD(bar([1.7, 1.35, s * 0.6], [4.6, 0.35, s * 0.5], 0.18), 0.6)]).flat(9), HAY(lathe([[1.5, 1.45, 0], [2.0, 2.1, 0.1], [1.75, 2.9, 0.5], [1.55, 3.0, 0.1], [1.1, 4.1, 0.8], [0, 4.9, 1]], 9, { bump: 0.08 })), pitchfork(0.9, 2.9, 0.9, -0.55)],
  // C · square and stacked: blocks and bundles
  hayC_cock: () => [0, 1, 2, 3, 4].map(k => xf(xf([HAY(lathe([[0.75, 0, 0], [0.36, 1.75, 0.5], [0.66, 2.8, 1], [0, 2.85, 1]], 6)), P(lathe([[0.42, 1.6, 0], [0.42, 1.9, 0]], 6), 'twine')], { rx: -0.3, z: 1.0 }), { ry: k / 5 * TAU })),
  hayC_bale: () => squareBale(2.6, 1.3, 1.4),
  hayC_stack: () => { const b = (x, y, z, ry = 0) => xf(squareBale(), { x, y, z, ry }); return [b(-2.5, 0, 0), b(0, 0, 0), b(2.5, 0, 0), b(-2.5, 0, 1.3), b(0, 0, 1.3), b(2.5, 0, 1.3), b(-1.25, 1.1, 0.3), b(1.25, 1.1, 0.3), b(-1.25, 1.1, 1.3 - 2.2), b(1.25, 1.1, 1.3 - 2.2), b(0, 2.2, 0.1, 0.12), b(3.6, 0, 3.1, 0.7)]; },
  hayC_cart: () => { const b = (x, y, z, ry = 0) => xf(squareBale(2.2, 0.95, 1.05), { x, y, z, ry }); return [wagon(), b(-1.15, 1.37, -0.55), b(1.15, 1.37, -0.55), b(-1.15, 1.37, 0.55), b(1.15, 1.37, 0.55), b(-1.15, 2.32, -0.4), b(1.15, 2.32, -0.5), b(-1.1, 2.32, 0.6), b(1.15, 2.32, 0.6), b(-0.1, 3.27, 0, 0.1)]; },
};

// ─────────────── 2. Field walls (4 m panels along x) ───────────────
const STONE = (p, w) => P(p, 'stone', 'stoneTop', w);
function dryPanel(seed, { len = 4, drop = 0, caps = true } = {}) { // A: two courses of big stones, leaning cap stones
  const r = rnd(seed), out = [], topAt = x => 1.5 - drop * Math.max(0, (x + len / 2) / len);
  for (let j = 0; j < 2; j++) { let x = -len / 2; const y = 0.27 + j * 0.5; while (x < len / 2 - 0.05) { let L = 0.75 + r() * 0.5; if (len / 2 - x - L < 0.5) L = len / 2 - x; if (y + 0.2 < topAt(x + L / 2)) out.push(STONE(xf(box(0, 0, 0, L - 0.05, 0.53, 0.95 - j * 0.12 + r() * 0.14, 0.94), { x: x + L / 2, y, rz: (r() - 0.5) * 0.08 }), 0.1 + r() * 0.45)); x += L; } }
  if (caps) for (let x = -len / 2 + 0.25; x < len / 2; x += 0.5) if (topAt(x) > 1.35) out.push(STONE(xf(box(0, 0, 0, 0.36, 0.55 + r() * 0.16, 0.8, 0.8), { x, y: 1.25, rz: 0.2 + r() * 0.12 }), 0.45 + r() * 0.35));
  return out;
}
function boulderPanel(seed, { len = 4, drop = 0 } = {}) { // B: rounded field stones, two rows
  const r = rnd(seed), out = [];
  for (let i = 0; i < 4; i++) { const x = -len / 2 + (i + 0.5) * len / 4; if (!(drop && i > 2)) out.push(STONE(lump(x, 0.42, (r() - 0.5) * 0.15, 0.62, 0.55, 0.55, seed + i, { split: false, rough: 0.12 }), 0.12 + r() * 0.35)); }
  for (let i = 0; i < 4; i++) { const x = -len / 2 + (i + (i === 3 ? 0.85 : 1)) * len / 4 - (i === 3 ? 0 : 0); if (!(drop && i > 0)) out.push(STONE(lump(x - 0.02, 1.08, (r() - 0.5) * 0.12, 0.54, 0.42, 0.46, seed + i + 9, { split: false, rough: 0.12 }), 0.4 + r() * 0.4)); }
  return out;
}
function slabPanel(seed, { len = 4, drop = 0 } = {}) { // C: a smooth low wall with a flat cream coping
  const r = rnd(seed), k = drop ? 0.62 : 1, L = len * k, x0 = -len / 2, out = [STONE(box(x0 + L / 2, 0.55, 0, L, 1.1, 0.7, 0.97), 0.15)];
  for (let i = 0; i < 2; i++) out.push(P(box(x0 + (i + 0.5) * L / 2, 1.2, 0, L / 2 - 0.04, 0.24, 1.0), 'stone', 'stoneTop', 0.95));
  for (const [x, y] of [[0.14, 0.75], [0.42, 0.35], [0.66, 0.8], [0.88, 0.4]]) out.push(STONE(box(x0 + x * L, y, 0, 0.6 + r() * 0.2, 0.3, 0.8), 0.45 + r() * 0.2));
  return out;
}
const rubble = (kind, seed) => { const r = rnd(seed); return [[2.4, 0.4], [2.8, -0.4], [1.9, 0.95], [1.5, -0.95], [3.2, 0.25]].map(([x, z], i) => STONE(kind === 'B' ? lump(x, 0.25, z, 0.42, 0.34, 0.4, seed + i, { split: false, rough: 0.12 }) : xf(box(0, 0, 0, 0.6, 0.38, 0.5, 0.9), { x, y: 0.17, z, ry: i * 1.1, rz: 0.1 }), 0.2 + r() * 0.5)); };
const stepsWood = () => [-1, 1].flatMap(s => [WOOD(box(0, 0.5, s * 1.05, 1.3, 0.16, 0.55), 0.9), WOOD(box(0, 1.0, s * 0.72, 1.3, 0.16, 0.5), 0.9), ...[-0.5, 0.5].map(x => WOOD(box(x, 0.45, s * 0.95, 0.16, 0.95, 0.16), 0.3))]).concat([WOOD(box(0.75, 1.2, 0.75, 0.2, 2.4, 0.2), 0.7)]);
const stepsStone = () => [-1, 1].flatMap(s => [[-0.55, 0.35], [0, 0.72], [0.55, 1.08]].map(([x, y]) => STONE(box(x, y, s * 0.75, 0.6, 0.2, 0.8), 0.9)));
const buttercup = (x, y, z, r) => [P(xf(lathe([[0, 0.1, 0], [r, 0.03, 0], [r * 0.8, -0.05, 0]], 5), { rx: Math.PI / 2, x, y, z }), 'sun')];
const plankGate = (x, open, w = 3) => xf([...[0.35, 0.75, 1.15, 1.55].map(y => WOOD(box(w / 2, y, 0, w, 0.2, 0.12), 0.95)), ...[0.1, w - 0.1].map(q => WOOD(box(q, 0.95, 0, 0.2, 1.6, 0.18), 0.6)), WOOD(bar([0.2, 0.3, 0.08], [w - 0.2, 1.55, 0.08], 0.16), 0.8)], { x, ry: open });
const walls = {
  wallA_panel: () => dryPanel(3), wallA_end: () => [...dryPanel(6, { drop: 1.35 }), ...rubble('A', 4)], wallA_stile: () => [...dryPanel(9), ...stepsWood()],
  // A gate: stone pillars, timber frame, little red roof, sign with a buttercup
  wallA_gate: () => [...[-1, 1].flatMap(s => [STONE(box(s * 3.1, 0.95, 0, 1.25, 1.9, 1.25, 0.92), 0.2), STONE(box(s * 3.1, 2.05, 0, 1.5, 0.3, 1.5), 0.85), WOOD(box(s * 3.1, 3.5, 0, 0.42, 2.8, 0.42), 0.7), WOOD(bar([s * 3.1, 3.5, 0], [s * 1.7, 4.8, 0], 0.28), 0.9)]), WOOD(box(0, 4.95, 0, 7.8, 0.45, 0.5), 0.8), ...[-1, 1].map(s => P(xf(box(0, 0, 0, 8.6, 0.24, 1.5), { rx: s * 0.62, y: 5.72, z: s * 0.55 }), 'red')), P(box(0, 4.05, 0, 2.6, 0.95, 0.2), 'stoneTop'), ...buttercup(0, 4.05, 0.16, 0.36), ...buttercup(-0.8, 4.05, 0.16, 0.24), ...buttercup(0.8, 4.05, 0.16, 0.24)],
  wallB_panel: () => boulderPanel(3), wallB_end: () => [...boulderPanel(6, { drop: 1 }), ...rubble('B', 5)], wallB_stile: () => [...boulderPanel(11), ...stepsWood()],
  // B gate: rough round logs, a bowed top log, a field gate standing open
  wallB_gate: () => [...[-1, 1].flatMap(s => [P(tube([[s * 3, -0.2, 0, 0.42], [s * 2.95, 2.5, 0, 0.36], [s * 2.8, 4.7, 0, 0.32]], 7, { caps: [false, true] }), 'dark', 'wood'), STONE(lump(s * 3.1, 0.45, 0.35, 0.95, 0.75, 0.8, 3 + s, { split: false }), 0.3), STONE(lump(s * 3.6, 0.3, -0.5, 0.7, 0.5, 0.6, 8 + s, { split: false }), 0.6)]), P(tube([[-4.1, 4.2, 0, 0.3], [-2, 4.85, 0, 0.36], [0, 5.1, 0, 0.38], [2, 4.85, 0, 0.36], [4.1, 4.2, 0, 0.3]], 7, { caps: [true, true] }), 'dark', 'wood'), WOOD(xf(box(0, 0, 0, 2.7, 0.95, 0.2), { y: 3.9 }), 0.95), ...[-0.9, 0.9].map(x => DARK(box(x, 4.55, 0, 0.1, 0.5, 0.1))), ...buttercup(0, 3.9, 0.16, 0.36), ...buttercup(-0.8, 3.9, 0.16, 0.24), ...buttercup(0.8, 3.9, 0.16, 0.24), ...plankGate(-2.7, -1.1, 3.2)],
  wallC_panel: () => slabPanel(3), wallC_end: () => [...slabPanel(6, { drop: 1 }), ...rubble('C', 5).map(p => xf(p, { x: -0.6 }))], wallC_stile: () => [...slabPanel(9), ...stepsStone()],
  // C gate: a round stone arch with a red-tiled top
  wallC_gate: () => { const out = [], n = 9; for (const s of [-1, 1]) out.push(STONE(box(s * 2.75, 1.4, 0, 1.3, 2.8, 1.3), 0.35), STONE(box(s * 2.75, 0.2, 0, 1.6, 0.4, 1.6), 0.8), ...[0.8, 2.0].map(y => STONE(box(s * 2.75, y, 0, 1.36, 0.45, 1.36), 0.7)));
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI; out.push(STONE(xf(box(0, 0, 0, 1.3, 1.02, 1.3), { rz: a, x: 2.75 * Math.cos(a), y: 2.8 + 2.75 * Math.sin(a) }), i === 4 ? 1 : 0.35 + (i % 2) * 0.35)); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * (Math.PI - 0.5) + 0.25; out.push(P(xf(box(0, 0, 0, 0.3, 1.75, 1.8), { rz: a, x: 3.52 * Math.cos(a), y: 2.8 + 3.52 * Math.sin(a) }), 'red')); }
    return [...out, ...buttercup(0, 5.55, 0.72, 0.42), ...plankGate(-2.1, -1.2, 2)]; },
};

// ─────────────── 3. Old giants ───────────────
const LEAF = (p, lift = 0) => ({ ...P(p, 'leafLow', 'leafTop'), w: p.w.map(v => Math.max(0, Math.min(1, v * 0.8 + lift))) });
const BARK = p => P(p, 'dark', 'wood');
const swingPart = len => [DARK(box(-0.6, -len / 2, 0, 0.12, len, 0.12)), DARK(box(0.6, -len / 2, 0, 0.12, len, 0.12)), RED(box(0, -len, 0, 1.7, 0.2, 0.65))];
// flared roots round a foot of radius r
const roots = (r, n, seed, y = 0.9, len = 1.5) => { const q = rnd(seed); return Array.from({ length: n }, (_, k) => { const a = k / n * TAU + q() * 0.4, L = r * (len + q() * 0.4); return BARK(tube([[Math.cos(a) * r * 0.55, y, Math.sin(a) * r * 0.55, r * 0.42], [Math.cos(a) * L, -0.15, Math.sin(a) * L, r * 0.13]], 5, { wAll: 0.12 + q() * 0.3 })); }); };
const moss = (x, y, z, rx, ry, rz, s) => P(lump(x, y, z, rx, ry, rz, s, { split: false }), 'leafLow', 'leafTop');
const giants = {
  // A · the wide umbrella: low, very broad, limbs in view, swing on the long arm
  oakA: () => ({ body: [BARK(tube([[0, -0.4, 0, 1.75], [0, 1.4, 0, 1.25], [0.1, 4.2, 0, 1.1], [0.1, 6.2, 0, 1.2]], 8, { bump: 0.08 })), ...roots(1.75, 6, 3), BARK(tube([[0, 4.6, 0, 0.75], [3.8, 6.4, 0.6, 0.55], [8.6, 7.1, 1, 0.38]], 6)), BARK(tube([[0, 4.9, 0, 0.75], [-3.6, 7, -0.4, 0.55], [-7.4, 8.6, -0.6, 0.35]], 6)), BARK(tube([[0, 5.6, 0, 0.7], [0.8, 8, -2.6, 0.5]], 6)),
    LEAF(lump(0, 11.2, 0, 6.2, 3.1, 5.2, 2, { flat: 0.6 }), 0.25), LEAF(lump(-7.0, 9.6, -0.6, 4.8, 2.7, 4.2, 3, { flat: 0.6 }), 0.1), LEAF(lump(7.4, 9.2, 0.6, 5.0, 2.6, 4.2, 4, { flat: 0.6 }), 0.08), LEAF(lump(1.4, 9.4, -4.8, 4.6, 2.5, 3.4, 5, { flat: 0.6 }), 0.05), LEAF(lump(-1, 9.2, 4.6, 4.8, 2.4, 3.2, 6, { flat: 0.6 }), 0.08)],
    swing: xf(swingPart(5.2), { x: 6.6, y: 6.7, z: 0.8 }) }),
  // B · the round king: a fat trunk under one great tiered dome, like the course's round trees grown huge
  oakB: () => ({ body: [BARK(tube([[0, -0.4, 0, 2.3], [0, 1.6, 0, 1.7], [0, 4.5, 0, 1.45], [0, 7, 0, 1.6]], 9, { bump: 0.07 })), ...roots(2.3, 6, 5), BARK(tube([[0, 4.3, 0, 0.85], [4.2, 5.7, 1.6, 0.6], [7.6, 5.9, 2.8, 0.42]], 6)),
    ...[0, 1, 2, 3, 4].map(k => { const a = k / 5 * TAU + 0.3; return LEAF(lump(5.0 * Math.cos(a), 8.6, 5.0 * Math.sin(a), 4.4, 3.0, 4.4, 10 + k, { flat: 0.75 }), 0); }), LEAF(lump(0, 12.6, 0, 6.6, 4.6, 6.6, 20, { flat: 0.7 }), 0.25)],
    swing: xf(swingPart(4.4), { x: 6.3, y: 5.8, z: 2.4 }) }),
  // C · the old crooked one: a leaning, forked trunk, two crowns at two heights and one bare branch
  oakC: () => ({ body: [BARK(tube([[0, -0.4, 0, 1.9], [0.3, 1.6, 0, 1.35], [1.0, 4.6, 0, 1.15]], 8, { bump: 0.08 })), ...roots(1.9, 6, 7), BARK(tube([[1, 4.2, 0, 1.05], [3.4, 7.4, 0, 0.8], [5.6, 11.5, 0, 0.55]], 7)), BARK(tube([[0.9, 4.0, 0, 0.9], [-2.6, 6.2, 0.3, 0.7], [-6.8, 7.2, 0.6, 0.45]], 7)), BARK(tube([[-0.5, 4.9, 0.1, 0.45], [-1.6, 8.6, 0.4, 0.3], [-0.9, 11.6, 0.6, 0.12]], 5)), BARK(tube([[-1.5, 8.3, 0.4, 0.26], [-3.2, 10.2, 0.6, 0.1]], 5)),
    LEAF(lump(5.8, 13.6, 0, 5.4, 3.9, 4.8, 2, { flat: 0.7 }), 0.22), LEAF(lump(8.6, 10.6, 0.6, 3.6, 2.6, 3.4, 3, { flat: 0.7 }), 0), LEAF(lump(3.2, 10.8, -1.8, 3.6, 2.6, 3.2, 9, { flat: 0.7 }), 0), LEAF(lump(-8.0, 9.3, 0.4, 4.8, 2.9, 4.2, 4, { flat: 0.65 }), 0.12), LEAF(lump(-10.6, 7.9, 1, 2.9, 1.9, 2.8, 6, { flat: 0.7 }), 0)],
    swing: xf(swingPart(4.9), { x: -4.9, y: 6.5, z: 0.5 }) }),
  // fallen trunks lie along x, roots at −x
  // A · whole: one long unbroken trunk with its root plate up in the air
  trunkA: () => [BARK(tube([[-12, 1.5, 0, 1.75], [-9, 1.45, 0, 1.45], [0, 1.25, 0.2, 1.3], [8, 1.05, -0.1, 1.05], [13, 0.9, 0.2, 0.8]], 9, { caps: [true, false], bump: 0.06 })), P(xf(lathe([[0.8, 0, 0.9], [0, 0, 0.9]], 9), { rz: Math.PI / 2, x: 13, y: 0.9, z: 0.2 }), 'cut'), P(xf(lathe([[2.5, 0, 0], [2.0, 0.8, 0], [0, 0.9, 0]], 9, { bump: 0.12 }), { rz: Math.PI / 2, x: -11.8, y: 1.9 }), 'soil'), ...Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU + 0.2, L = 3.1 + (k % 3) * 0.5; return BARK(tube([[-12.2, 1.8, 0, 0.5], [-12.9 - (k % 2) * 0.5, Math.max(0, 1.9 + L * Math.sin(a)), L * Math.cos(a), 0.14]], 5, { wAll: 0.2 + (k % 3) * 0.15 })); }), BARK(tube([[3, 1.9, 0, 0.5], [4.4, 4.2, 0.9, 0.3]], 6, { caps: [false, true] })), BARK(tube([[8, 1.6, 0, 0.42], [10, 3.9, -0.8, 0.22]], 6, { caps: [false, true] })), moss(-5, 2.55, 0, 2.6, 0.45, 1.0, 3), moss(2, 2.4, -0.2, 1.7, 0.35, 0.85, 4), moss(10.6, 4.4, -0.9, 1.3, 1.0, 1.2, 6)],
  // B · broken in two: a gap to play through, splintered ends facing each other
  trunkB: () => { const shard = (x, y, z, s, k) => P(xf(lathe([[0.42, 0, 0.4], [0, 1.5 + (k % 3) * 0.5, 1]], 4), { rz: -s * Math.PI / 2, x, y, z }), 'wood', 'cut'); const ends = (x, y, r, s) => [P(xf(lathe([[r, 0, 0.5], [0, 0, 0.5]], 9), { rz: Math.PI / 2, x, y }), 'cut'), ...[0, 1, 2, 3, 4].map(k => { const a = k / 5 * TAU + 0.5; return shard(x, y + Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, s, k); })];
    return [BARK(tube([[-15, 1.6, 0, 1.8], [-12, 1.55, 0, 1.5], [-4, 1.45, 0, 1.4]], 9, { caps: [true, false], bump: 0.06 })), ...ends(-4, 1.45, 1.4, 1), BARK(tube([[4, 1.3, 0, 1.3], [10, 1.15, 0, 1.1], [15, 0.95, 0.4, 0.8]], 9, { caps: [false, true], bump: 0.06, seed: 5 })), ...ends(4, 1.3, 1.3, -1), P(xf(lathe([[2.5, 0, 0], [2.0, 0.8, 0], [0, 0.9, 0]], 9, { bump: 0.12 }), { rz: Math.PI / 2, x: -14.8, y: 1.9 }), 'soil'), ...Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU + 0.2, L = 3.1 + (k % 3) * 0.5; return BARK(tube([[-15.2, 1.8, 0, 0.5], [-15.9 - (k % 2) * 0.5, Math.max(0, 1.9 + L * Math.sin(a)), L * Math.cos(a), 0.14]], 5, { wAll: 0.2 + (k % 3) * 0.15 })); }), BARK(tube([[10, 1.8, 0, 0.45], [11.6, 4.3, 0.8, 0.24]], 6, { caps: [false, true] })), moss(-9, 2.75, 0, 2.6, 0.45, 1.05, 3), moss(8, 2.2, 0, 1.6, 0.35, 0.85, 4), moss(12, 4.8, 0.9, 1.4, 1.1, 1.3, 6)]; },
  // C · the hollow log: shorter and much fatter, open at both ends
  trunkC: () => { const n = 10, L = 9.5, R = 2.3, r = 1.65; return [BARK(tube([[-L, R * 0.92, 0, R * 1.08], [-3, R * 0.92, 0.1, R], [3, R * 0.88, 0.1, R * 0.95], [L, R * 0.85, 0, R * 0.9]], n, { bump: 0.05 })), P(tube([[-L, R * 0.92, 0, r * 1.08], [L, R * 0.85, 0, r * 0.9]], n, { bump: 0.05, wAll: 0 }), 'dark'), ...[[-L, 0.92, 1.08], [L, 0.85, 0.9]].map(([x, y, k]) => P(xf(lathe([[R * k, 0, 0.9], [r * k, 0, 0.9]], n, { bump: 0.05 }), { rz: Math.PI / 2, x, y: R * y }), 'cut')), BARK(tube([[-3.4, 4, 0, 0.75], [-4.6, 6.2, 0.5, 0.5]], 6, { caps: [false, true] })), BARK(tube([[4.6, 3.6, 0.4, 0.55], [6.0, 5.2, 1.2, 0.35]], 6, { caps: [false, true] })), moss(-6.6, 4.3, 0, 2.2, 0.5, 1.3, 3), moss(1.2, 4.2, 0, 2.7, 0.5, 1.4, 4), moss(-8, 0.4, 2.6, 1.2, 0.8, 0.9, 7), moss(7, 0.3, 2.3, 1.5, 0.8, 0.9, 9)]; },
  stumpA: () => [BARK(lathe([[2.5, -0.2, 0], [1.75, 0.8, 0.2], [1.55, 2.3, 0.7]], 9, { bump: 0.1 })), P(lathe([[1.55, 2.3, 0.9], [1.05, 2.35, 0.9]], 9, { bump: 0.1 }), 'cut'), DARK(lathe([[1.05, 2.35, 0], [0.9, 1.0, 0], [0, 1.0, 0]], 9, { bump: 0.1 })), ...roots(2.2, 5, 4, 0.6, 1.35), moss(1.1, 2.4, 0.6, 0.75, 0.4, 0.65, 3), moss(-2.2, 0.3, 1.3, 1, 0.6, 0.8, 5)],
  stumpB: () => [BARK(lathe([[2.4, -0.2, 0], [1.6, 0.9, 0.2], [1.4, 2.6, 0.6]], 9, { bump: 0.1 })), ...Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU, h = [2.4, 1.1, 1.7, 0.8, 2.9, 1.4][k]; return P(xf(lathe([[0.72, 0, 0.1], [0, h, 1]], 4), { x: Math.cos(a) * 0.82, z: Math.sin(a) * 0.82, y: 2.5 }), 'wood', 'cut'); }), DARK(lathe([[1.4, 2.6, 0], [0, 1.6, 0]], 9, { bump: 0.1 })), ...roots(2.1, 5, 6, 0.6, 1.35), moss(-1.9, 0.4, 1.3, 1, 0.6, 0.8, 5)],
  stumpC: () => [BARK(lathe([[3.0, -0.2, 0], [2.2, 0.6, 0.25], [2.0, 1.6, 0.7]], 10, { bump: 0.08 })), P(lathe([[2.0, 1.6, 0.9], [1.45, 1.62, 0.9]], 10, { bump: 0.08 }), 'cut'), P(lathe([[1.45, 1.62, 0.2], [1.0, 1.64, 0.2]], 10), 'wood'), P(lathe([[1.0, 1.64, 0.9], [0, 1.66, 0.9]], 10), 'cut'), ...roots(2.7, 6, 4, 0.5, 1.3), moss(2.6, 0.3, 1.2, 0.9, 0.6, 0.8, 5)],
};

const SLOTS = { hay: 'subAccent', hayLow: 'wood', twine: 'trunk', wood: 'wood', dark: 'trunk', red: 'roof', stone: 'rock', stoneTop: 'propSnow', sun: 'propA', leafLow: 'leafLow', leafTop: 'leafTop', cut: 'path', soil: 'bank' };
const flat = v => (Array.isArray(v) ? { body: v.flat(9) } : Object.fromEntries(Object.entries(v).map(([k, p]) => [k, p.flat(9)])));
export const PIECES = Object.fromEntries(Object.entries({ ...hay, ...walls, ...giants }).map(([id, f]) => [id, () => flat(f())]));
export const trisOf = id => Object.values(PIECES[id]()).flat().reduce((n, p) => n + p.indices.length / 3, 0);
const slotsOf = id => { const s = {}; for (const p of Object.values(PIECES[id]()).flat()) { s[p.lo] = SLOTS[p.lo]; s[p.hi] = SLOTS[p.hi]; } return s; };
const sizeOf = id => (id.startsWith('hay') ? 1.8 : id.startsWith('wall') ? 1.6 : id.startsWith('oak') ? 1.5 : id.startsWith('trunk') ? (id === 'trunkC' ? 0.8 : 1) : 1.5);
// what the picture rig slips into the game
export const MEADOW_PROPS = PIECES;
export const MEADOW_LIB = Object.fromEntries(Object.keys(PIECES).map(id => [id, { desc: id, slots: slotsOf(id), scale: [0.3, 4], size: sizeOf(id), tris: trisOf(id) }]));
