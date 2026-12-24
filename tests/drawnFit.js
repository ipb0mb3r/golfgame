// VP2: how well a natural piece's solid fits its drawing at the ground, measured against the drawn triangles (moss is soft and
// left out). A ball is brought in along the ground from all round; where the solid stops it, contactFit gives
//   in  = the most it is inside the drawn wood there, or passed through on the way (m, 0 = never)
//   off = the most clear air between it and the drawn wood (m), at places where the wood is what is in its way
import { makeColliders, solidGap } from '../src/core/obstacles.js';
import { naturalOf, placeNatural, naturalShape } from '../src/core/naturals.js';
import { segmentHit } from '../src/core/seeThrough.js';
import { BALL_R } from '../src/core/config.js';

export function woodTriangles(o, heightAt) {
  const [c] = makeColliders({ obstacles: [o] }, heightAt), p = placeNatural(c, o, heightAt), { positions: v, indices, lo } = p.body, tris = [];
  for (let i = 0; i < indices.length; i += 3) {
    if (lo[indices[i]] === 'leafLow') continue; // moss, leaves
    for (let k = 0; k < 3; k++) { const q = indices[i + k] * 3; tris.push(p.x + v[q], p.y + v[q + 1], p.z + v[q + 2]); }
  }
  return { c, tris, tall: naturalShape(naturalOf(o)) };
}
// distance from a point to a triangle at tris[i]
function toTriangle(t, i, p) {
  const A = [t[i], t[i + 1], t[i + 2]], B = [t[i + 3], t[i + 4], t[i + 5]], C = [t[i + 6], t[i + 7], t[i + 8]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const P = [p.x, p.y, p.z], ab = sub(B, A), ac = sub(C, A), ap = sub(P, A), n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], nn = dot(n, n);
  if (nn > 1e-14) {
    const c1 = [ap[1] * ac[2] - ap[2] * ac[1], ap[2] * ac[0] - ap[0] * ac[2], ap[0] * ac[1] - ap[1] * ac[0]], c2 = [ab[1] * ap[2] - ab[2] * ap[1], ab[2] * ap[0] - ab[0] * ap[2], ab[0] * ap[1] - ab[1] * ap[0]];
    const u = dot(c1, n) / nn, v = dot(c2, n) / nn;
    if (u >= 0 && v >= 0 && u + v <= 1) return Math.abs(dot(ap, n)) / Math.sqrt(nn);
  }
  let best = Infinity;
  for (const [a, b] of [[A, B], [B, C], [C, A]]) { const e = sub(b, a), s = Math.min(1, Math.max(0, dot(sub(P, a), e) / (dot(e, e) || 1))), q = sub(P, add(a, e, s)); best = Math.min(best, Math.hypot(...q)); }
  return best;
}
export function toWood(tris, p) { let d = Infinity; for (let i = 0; i < tris.length; i += 9) d = Math.min(d, toTriangle(tris, i, p)); return d; }

export function contactFit(o, heightAt, { from = 10, steps = 360, aims = [0, 0.25, -0.25, 0.6, -0.6] } = {}) {
  const { c, tris } = woodTriangles(o, heightAt), solids = [c, ...(c.roots ?? [])], span = c.type === 'log' ? 7 : 3, out = { in: 0, off: 0, stops: 0 };
  const gap = (x, z) => { const p = { x, y: heightAt(x, z), z }; return Math.min(...solids.map(s => solidGap(s, p))); };
  const ux = Math.cos(o.turn ?? 0), uz = -Math.sin(o.turn ?? 0);
  for (let i = 0; i < steps; i++) for (const aim of aims) {
    const a = i / steps * Math.PI * 2, dx = -Math.cos(a), dz = -Math.sin(a), side = aim * span;
    const tx = o.x + ux * side * (c.type === 'log' ? 1 : 0) + (c.type === 'log' ? 0 : -dz * side), tz = o.z + uz * side * (c.type === 'log' ? 1 : 0) + (c.type === 'log' ? 0 : dx * side);
    const at = s => ({ x: tx + dx * (s - from - 8), z: tz + dz * (s - from - 8) }), ball = s => { const q = at(s); return { ...q, y: heightAt(q.x, q.z) + BALL_R }; };
    let s = 0, passed = false, was = ball(0);
    for (; s < from + 8; s += 0.02) { // up to where the solid stops it, noting any drawn wood its middle goes through
      const q = at(s); if (gap(q.x, q.z) <= 0) break;
      const now = ball(s); if (segmentHit(tris, was, now) < Infinity) { passed = true; }
      was = now;
    }
    if (s >= from + 8) continue;
    out.stops++;
    const p = ball(s - 0.02), d = toWood(tris, p);
    if (passed) out.in = Math.max(out.in, BALL_R + d); else { out.in = Math.max(out.in, BALL_R - d); out.off = Math.max(out.off, d - BALL_R); }
  }
  return out;
}
