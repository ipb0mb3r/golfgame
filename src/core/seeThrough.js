// VP2: a natural piece in play (the great oak, the stump, the log) is never left undrawn like a side prop (nearProps.js):
// it stops the ball, so the player must know it is there. When it would hide what the player needs, it is drawn half
// see-through instead (DESIGN §4 "The great oak, the stump and the log"). This says when. Pure (no Three.js, no DOM),
// tested in tests/naturals.test.js; numbers config SEE_THROUGH. Looks only: nothing here moves the camera or the ball.
// A piece goes see-through when, from where the camera is now,
//   - the camera is inside it (its solid, or the oak's crown) or close to it, or
//   - its drawing covers the ball (read with rays against its real triangles, so the ball in front of it, beside it or
//     seen under its belly leaves it solid), or
//   - it stands near the ball and covers the aim mark (the ball right behind the log: the log blocks the shot, and through
//     it the player sees where the shot would go).
// Each comes back at wider limits, so a camera or an aim resting on one never flickers.
import { SEE_THROUGH, BALL_R } from './config.js';
import { solidGap, solidsOf } from './obstacles.js';

// Where the segment from → to first crosses the triangles (tris = [x, y, z, …], 9 numbers each, in the world): the share of
// it, or Infinity. Both sides of a triangle count (as drawn).
export function segmentHit(tris, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  let best = Infinity;
  for (let i = 0; i < tris.length; i += 9) {
    const ax = tris[i], ay = tris[i + 1], az = tris[i + 2];
    const ux = tris[i + 3] - ax, uy = tris[i + 4] - ay, uz = tris[i + 5] - az, vx = tris[i + 6] - ax, vy = tris[i + 7] - ay, vz = tris[i + 8] - az;
    const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
    if (Math.abs(det) < 1e-12) continue;
    const sx = from.x - ax, sy = from.y - ay, sz = from.z - az, u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (vx * qx + vy * qy + vz * qz) / det;
    if (t >= 0 && t < best) best = t;
  }
  return best <= 1 ? best : Infinity;
}
// A placed piece (naturals.js placeNatural) → its triangles in the world, and a ball round them
export function pieceTriangles({ x, y, z, radius, body: { positions: p, indices } }) {
  const tris = new Float32Array(indices.length * 3);
  indices.forEach((q, i) => { tris[i * 3] = x + p[q * 3]; tris[i * 3 + 1] = y + p[q * 3 + 1]; tris[i * 3 + 2] = z + p[q * 3 + 2]; });
  return { tris, x, y, z, radius };
}
// Is the camera in the piece's solid, against it, or in the oak's crown? Then its faces fill the screen, so it is drawn
// lighter still (SEE_THROUGH.inside).
export function cameraIn({ solid: c }, pos, was = false) {
  const k = was ? 1 : 0;
  const near = SEE_THROUGH.touch[k], gap = q => solidGap(q, { x: pos.x, y: pos.y - BALL_R, z: pos.z }) + BALL_R;
  if (c.type === 'rock') return c.stones.some(q => gap(q) < near); // MP2
  if ((gap(c) < near && !(c.top !== undefined && pos.y > c.top + near)) || c.roots?.some(q => gap(q) < near)) return true;
  const q = c.canopy;
  return !!q && Math.hypot((pos.x - q.x) / q.rx, (pos.y - q.y) / q.ry, (pos.z - q.z) / q.rx) < SEE_THROUGH.crown[k];
}
// Should this piece be see-through now? piece = { solid (its collider), mesh (pieceTriangles) }, view = { pos, right, up }
// (unit vectors), at = what the player must see (the ball's lowest point, or in the landing view the aim mark), mark = the
// aim mark on the ground { x, y, z } or null, moving = the ball is on its way, was = it is see-through now.
export function seeThrough({ solid, mesh }, view, at, { mark = null, moving = false, was = false } = {}) {
  const S = SEE_THROUGH, from = view.pos;
  if (cameraIn({ solid }, from, was)) return true;
  // the ball: its middle and four points round it
  const ball = { x: at.x, y: at.y + BALL_R, z: at.z }, reach = to => {
    if (awayFrom(mesh, from, to) > mesh.radius) return Infinity;
    return segmentHit(mesh.tris, from, to) * Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  };
  const sight = moving ? S.sight : Infinity, r = BALL_R * S.ball;
  let covered = 0;
  for (const [i, [a, b]] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].entries()) {
    const p = { x: ball.x + (view.right.x * a + view.up.x * b) * r, y: ball.y + (view.right.y * a + view.up.y * b) * r, z: ball.z + (view.right.z * a + view.up.z * b) * r };
    if (reach(p) < sight) covered += i ? 1 : 2; // (hidden: the middle, or two of the four)
  }
  if (covered >= (was ? 1 : 2)) return true;
  // the aim mark, behind a piece the ball is close to
  if (!mark || Math.min(...solidsOf(solid).map(q => solidGap(q, at))) > S.ahead) return false;
  const dx = mark.x - from.x, dz = mark.z - from.z;
  return (was ? [0, S.markSide, -S.markSide] : [0]).some(a => {
    const c = Math.cos(a), s = Math.sin(a);
    return reach({ x: from.x + dx * c - dz * s, y: mark.y + S.mark, z: from.z + dx * s + dz * c }) < Infinity;
  });
}
// m from the middle of the mesh to the segment (a quick no)
function awayFrom(m, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((m.x - a.x) * dx + (m.y - a.y) * dy + (m.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - m.x, a.y + dy * t - m.y, a.z + dz * t - m.z);
}
// How see-through it is after dt s: k 0 (solid) … 1 (see-through), eased over SEE_THROUGH.fade s, at once with Reduce motion
export const fadeTo = (k, on, dt, reduced) => (reduced ? (on ? 1 : 0) : on ? Math.min(1, k + dt / SEE_THROUGH.fade) : Math.max(0, k - dt / SEE_THROUGH.fade));
