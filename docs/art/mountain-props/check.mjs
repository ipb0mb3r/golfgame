// Plain Node: triangles per piece, and how far each rock's drawn surface is from the solid the ball should hit.   — Agent: artist
import { PIECES, SOLIDS } from './pieces.js';
for (const [id, p] of Object.entries(PIECES)) {
  const q = p.build().body.flatMap(b => b.positions), xs = q.filter((_, i) => i % 3 === 0), ys = q.filter((_, i) => i % 3 === 1), zs = q.filter((_, i) => i % 3 === 2), span = a => (Math.max(...a) - Math.min(...a)).toFixed(1);
  console.log(id.padEnd(16), String(p.tris).padStart(4), 'tris ', span(xs), 'x', span(zs), 'x', Math.max(...ys).toFixed(1), ' radius', Math.max(...xs.map((x, i) => Math.hypot(x, zs[i]))).toFixed(1));
}
for (const [id, s] of Object.entries(SOLIDS)) { // rays from far out toward each solid's middle: drawn surface vs solid surface
  const tris = PIECES[id].build().body.flatMap(b => { const o = []; for (let i = 0; i < b.indices.length; i += 3) o.push([0, 1, 2].map(k => b.positions.slice(b.indices[i + k] * 3, b.indices[i + k] * 3 + 3))); return o; });
  const hit = (o, d, r) => { let best = Infinity; // the drawn face nearest to the solid (a neighbour may stand behind it)
    for (const [a, b, c] of tris) { const e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), x = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], h = x(d, f), k = dot(e, h); if (Math.abs(k) < 1e-9) continue; const t0 = o.map((v, i) => v - a[i]), u = dot(t0, h) / k, qv = x(t0, e), v = dot(d, qv) / k; if (u < 0 || v < 0 || u + v > 1) continue; const t = dot(f, qv) / k; if (t > 0 && Math.abs(t - r) < Math.abs(best - r)) best = t; } return best; };
  let lo = 0, hi = 0;
  const all = [...(s.balls ?? []).map(b => ['ball', ...b]), ...(s.posts ?? []).map(b => ['post', ...b])];
  all.forEach(([kind, x, z, r, y], n) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2, el = kind === 'ball' ? j * 0.28 : 0, d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], o = [x, kind === 'ball' ? y : y * (0.1 + 0.18 * j), z];
    const px = o.map((v, k) => v + d[k] * r); if (px[1] < 0 || all.some(([, X, Z, R], m) => m !== n && Math.hypot(px[0] - X, px[2] - Z) < R * 1.25)) continue;
    const e = hit(o, d, r) - r; lo = Math.min(lo, e); hi = Math.max(hi, e); } });
  console.log('fit', id.padEnd(9), `drawn surface is ${(-lo).toFixed(2)} m inside to ${hi.toFixed(2)} m outside the solid`);
}
