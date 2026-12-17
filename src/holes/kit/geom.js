// The course kit's geometry helpers (L3, from mtn-course.js): lines, blobs, outlines, greens. Pure maths, no
// hole data. The sketch tool uses these too (through src/holes/kit/index.js).
import { ell } from '../../core/terrain.js';
// ---- geometry helpers ----
// Distance from (x, z) to a polyline of points { x, z, w? }. Returns { d, w, t } where w is the
// half-width interpolated along the line (points without w use `w0`) and t = 0..1 along the whole line.
export function polyDist(x, z, pts, w0 = 0) {
  let best = { d: Infinity, w: w0, t: 0 };
  let run = 0, total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, L = Math.sqrt(L2);
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / L2));
    const d = Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u));
    if (d < best.d) {
      const wa = a.w ?? w0, wb = b.w ?? w0;
      best = { d, w: wa + (wb - wa) * u, t: (run + L * u) / total };
    }
    run += L;
  }
  return best;
}
// Smooth minimum (k = blend distance in m): unions of shapes get rounded joints instead of sharp
// inside corners (playtest 1, L4: "no sharp angles", fairways flow like blobs)
export function smin(a, b, k) {
  if (!(k > 0)) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
// A blob (playtest 1, L4/L5): a main ellipse plus optional lobes, rotated by `rot` (rad), its edge
// wobbling by `wob` (0..0.3). Returns a "radius" like sqrt(ell): < 1 inside, 1 on the edge.
//   { cx, cz, rx, rz, rot?, wob?, seed?, blend?, lobes?: [{ cx, cz, rx, rz }] }  (lobes in world coordinates;
//   blend 0.3–0.6 joins them in one smooth shape, no waist between two circles)
export function blobR(x, z, b) {
  // quick reject: far outside the blob's bounding circle (the painter calls this millions of times)
  const q = b._q ?? blobPrep(b);
  const ddx = x - b.cx, ddz = z - b.cz;
  if (ddx * ddx + ddz * ddz > q.R2x9) return 3;
  // X20: the same sums as before in the same order (so the same bits), with cos / sin of the turn
  // worked out once per blob instead of on every call, and no closure per call
  const c = q.c, sn = q.sn;
  let u = (ddx * c + ddz * sn) / b.rx, v = (-ddx * sn + ddz * c) / b.rz;
  let r = Math.sqrt(u * u + v * v);
  for (const l of q.lobes) {
    const dx = x - l.cx, dz = z - l.cz;
    u = (dx * c + dz * sn) / l.rx; v = (-dx * sn + dz * c) / l.rz;
    // b.blend (owner, 2026-11-24): the lobes melt into ONE smooth shape instead of touching circles; without it
    // the plain minimum, exactly as before (the Mountain 9 holes)
    r = q.k > 0 ? smin(r, Math.sqrt(u * u + v * v), q.k) : Math.min(r, Math.sqrt(u * u + v * v));
  }
  if (b.wob) {
    const a = Math.atan2(z - b.cz, x - b.cx), k = b.seed ?? 1;
    r *= 1 + b.wob * (0.6 * Math.sin(3 * a + k) + 0.4 * Math.sin(5 * a + 2.3 * k));
  }
  return r;
}
// X20: true when blobR(x, z, b) is surely >= edge (so a smoothstep ending at `edge` gives exactly 1
// and the blob adds exactly nothing). A cheap lower bound: an ellipse's "radius" is at least the
// distance to its centre over its larger radius, and the wobble shrinks it by at most (1 - wob).
// The 1e-6 margin is far above the rounding of blobR's own sums.
export function blobBeyond(x, z, b, edge) {
  const wob = b.wob ?? 0;
  if (!(wob < 0.9)) return false;
  const q0 = b._q ?? blobPrep(b);
  // a blended blob (b.blend) reads at most blend / 4 lower per lobe than the plain minimum
  const q = q0, k = (edge + 0.25 * q0.k * q0.lobes.length) * (1 + 1e-6) / (1 - wob);
  let dx = x - b.cx, dz = z - b.cz;
  if (dx * dx + dz * dz < k * k * q.M2) return false;
  for (const l of q.lobes) {
    dx = x - l.cx; dz = z - l.cz;
    if (dx * dx + dz * dz < k * k * l.M2) return false;
  }
  return true;
}
// ---- L3: bounding boxes (the course kit's early-outs) ----
// An axis-aligned box { x0, x1, z0, z1 }: a point outside it is surely outside the feature, so heightAt and
// surfaceAt skip the feature with no maths at all and give exactly the values they gave without the box (the
// skip only happens where the full test would have added nothing / said no; tests/terrain-exact.test.js).
// The 1e-9 margins are far above the rounding of the sums involved. EVERYWHERE = a box nothing is outside of.
export const EVERYWHERE = Object.freeze({ x0: -Infinity, x1: Infinity, z0: -Infinity, z1: Infinity });
export const outsideBox = (q, x, z) => x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1;
const pad = r => r * (1 + 1e-9) + 1e-9;
// Outside it, blobBeyond(x, z, b, edge) is true (so blobR(x, z, b) >= edge): the box around blobBeyond's discs
export function blobBox(b, edge) {
  const wob = b.wob ?? 0;
  if (!(wob < 0.9)) return EVERYWHERE;
  const q = b._q ?? blobPrep(b);
  const k = (edge + 0.25 * q.k * q.lobes.length) * (1 + 1e-6) / (1 - wob); // blobBeyond's own k
  if (!(k > 0)) return EVERYWHERE;
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const c of [{ cx: b.cx, cz: b.cz, M2: q.M2 }, ...q.lobes]) {
    const r = pad(k * Math.sqrt(c.M2));
    box.x0 = Math.min(box.x0, c.cx - r); box.x1 = Math.max(box.x1, c.cx + r);
    box.z0 = Math.min(box.z0, c.cz - r); box.z1 = Math.max(box.z1, c.cz + r);
  }
  return box;
}
// Outside it, ell(x, z, e, grow) >= s * s (an ellipse scaled by s, grown by grow)
export function ellBox(e, s = 1, grow = 0) {
  const rx = pad((e.rx + grow) * s), rz = pad((e.rz + grow) * s);
  return { x0: e.cx - rx, x1: e.cx + rx, z0: e.cz - rz, z1: e.cz + rz };
}
// A rock outcrop's ellipse, turned by its rot (radians) the way blobR turns a blob: rx runs along (cos rot, sin rot).
// Without a rot (or rot 0) this is ell() itself, so a rock without one keeps every bit of its old heights.
export function rockEll(x, z, r) {
  if (!r.rot) return ell(x, z, r);
  const c = Math.cos(r.rot), sn = Math.sin(r.rot), dx = x - r.cx, dz = z - r.cz;
  const u = (dx * c + dz * sn) / r.rx, v = (-dx * sn + dz * c) / r.rz;
  return u * u + v * v;
}
// Outside it, rockEll(x, z, r) >= s * s: the box around the turned ellipse scaled by s (ellBox when it is not turned)
export function rockBox(r, s = 1) {
  if (!r.rot) return ellBox(r, s);
  const c = Math.cos(r.rot), sn = Math.sin(r.rot);
  const hx = pad(Math.hypot(r.rx * c, r.rz * sn) * s), hz = pad(Math.hypot(r.rx * sn, r.rz * c) * s);
  return { x0: r.cx - hx, x1: r.cx + hx, z0: r.cz - hz, z1: r.cz + hz };
}
// Outside it, the distance to the polyline pts ({ x, z }) is more than w (the line lies inside its points' box)
export function lineBox(pts, w) {
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }, r = pad(w);
  for (const p of pts) {
    box.x0 = Math.min(box.x0, p.x - r); box.x1 = Math.max(box.x1, p.x + r);
    box.z0 = Math.min(box.z0, p.z - r); box.z1 = Math.max(box.z1, p.z + r);
  }
  return box;
}
// Per-blob constants, worked out once (not enumerable, so the hole data looks the same)
function blobPrep(b) {
  let R = Math.hypot(b.rx, b.rz);
  for (const l of b.lobes ?? []) R = Math.max(R, Math.hypot(l.cx - b.cx, l.cz - b.cz) + Math.hypot(l.rx, l.rz));
  const R1 = R * (1 + (b.wob ?? 0));
  const q = {
    R2x9: 9 * R1 * R1, k: b.blend ?? 0, c: Math.cos(b.rot ?? 0), sn: Math.sin(b.rot ?? 0), M2: Math.max(b.rx, b.rz) ** 2,
    lobes: (b.lobes ?? []).map(l => ({ cx: l.cx, cz: l.cz, rx: l.rx, rz: l.rz, M2: Math.max(l.rx, l.rz) ** 2 })),
  };
  Object.defineProperty(b, '_q', { value: q, enumerable: false });
  return q;
}
// Chaikin corner cutting: a polyline (with optional half-widths w) becomes a smooth curve with the
// same end points, so creeks and fairway spines bend instead of kinking (L4, L8)
export function smoothLine(pts, rounds = 3) {
  let a = pts;
  for (let r = 0; r < rounds; r++) {
    const b = [a[0]];
    for (let i = 0; i < a.length - 1; i++) {
      const p = a[i], q = a[i + 1], mix = (t) => ({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, ...(p.w !== undefined ? { w: p.w + (q.w - p.w) * t } : {}) });
      b.push(mix(0.25), mix(0.75));
    }
    b.push(a[a.length - 1]);
    a = b;
  }
  return a;
}
// A meandering creek (playtest 1, L8/L10): resample the smoothed line every ~3 m, push it sideways
// in gentle S-bends (amp m, wavelength len m) and let its width breathe (wvar, 0..0.5). The ends stay put.
export function meander(pts, { amp = 4, len = 70, wvar = 0.3, seed = 1 } = {}) {
  const out = [], total = polyLen(pts);
  let run = 0;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
    const n = Math.max(1, Math.round(L / 3));
    for (let i = (k === 1 ? 0 : 1); i <= n; i++) {
      const t = i / n, s = run + L * t, fade = Math.min(1, s / 25, (total - s) / 25);
      const off = amp * fade * (Math.sin(s / len * 2 * Math.PI + seed) + 0.35 * Math.sin(s / len * 5.1 + 2 * seed));
      const w = (a.w ?? 0) + ((b.w ?? 0) - (a.w ?? 0)) * t;
      out.push({ x: a.x + (b.x - a.x) * t + nx * off, z: a.z + (b.z - a.z) * t + nz * off, w: w * (1 + wvar * Math.sin(s / (len * 0.6) + 3 * seed)) });
    }
    run += L;
  }
  return out;
}
// Map study (owner, 2026-11-24, docs/course/MAP_STUDY.md): shapes drawn as OUTLINES. A closed outline through
// hand-placed points [{ x, z }] (or [x, z]) is rounded by closed Chaikin corner cutting, so a few points make a
// smooth blob that can pinch, swell, lean and bend (a fairway, the playable land).
export function smoothClosed(pts0, rounds = 4) {
  let a = pts0.map(p => (Array.isArray(p) ? { x: p[0], z: p[1] } : p));
  for (let r = 0; r < rounds; r++) {
    const b = [];
    for (let i = 0; i < a.length; i++) {
      const p = a[i], q = a[(i + 1) % a.length];
      b.push({ x: p.x * 0.75 + q.x * 0.25, z: p.z * 0.75 + q.z * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, z: p.z * 0.25 + q.z * 0.75 });
    }
    a = b;
  }
  return a;
}
// Signed distance to a closed outline (< 0 inside, metres)
export function outlineGap(x, z, poly) {
  let d2 = Infinity, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i], dx = b.x - a.x, dz = b.z - a.z;
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1e-9)));
    const px = a.x + dx * u - x, pz = a.z + dz * u - z;
    d2 = Math.min(d2, px * px + pz * pz);
    if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) / (b.z - a.z) * dx) inside = !inside;
  }
  return inside ? -Math.sqrt(d2) : Math.sqrt(d2);
}

// Length of a polyline (m)
export const polyLen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);

// Greens (owner, 2026-11-24): a green with `lobes` (world coordinates, like a bunker's) or a `wob` is a blob,
// measured with blobR (rot, wob, seed as a bunker); otherwise a plain ellipse. Its fringe is the same blob grown by
// the fringe width. greenBox = its bounding box and the farthest reach R from its centre (an ellipse: exactly
// the old cx ± rx, cz ± rz and max(rx, rz), so the Mountain 9 holes don't move).
export const isBlobGreen = G => !!(G.lobes?.length || G.wob);
export function grownBlob(G, w) {
  return { ...G, rx: G.rx + w, rz: G.rz + w, lobes: (G.lobes ?? []).map(l => ({ ...l, rx: l.rx + w, rz: l.rz + w })) };
}
export function greenBox(G) {
  if (!isBlobGreen(G)) return { x0: G.cx - G.rx, x1: G.cx + G.rx, z0: G.cz - G.rz, z1: G.cz + G.rz, R: Math.max(G.rx, G.rz) };
  const k = 1 + (G.wob ?? 0), parts = [G, ...(G.lobes ?? [])];
  const b = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, R: 0 };
  for (const e of parts) {
    const r = Math.max(e.rx, e.rz) * k;
    b.x0 = Math.min(b.x0, e.cx - r); b.x1 = Math.max(b.x1, e.cx + r); b.z0 = Math.min(b.z0, e.cz - r); b.z1 = Math.max(b.z1, e.cz + r);
    b.R = Math.max(b.R, Math.hypot(e.cx - G.cx, e.cz - G.cz) + r);
  }
  return b;
}
