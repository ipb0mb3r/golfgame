// VP1: a big prop or a fence never blocks the shot (DESIGN §8b "Side props", "Never a blind shot"). The aiming camera
// stands 7 m behind the ball, so beside a wall or a gate it can end up inside one. This says which pieces to leave
// undrawn from where the camera is now. Pure (no Three.js, no DOM), tested in tests/near-props.test.js; the drawing side
// is src/game/bigProps.js, cows.js and fences.js. Looks only: nothing here moves the camera or the ball.
//
// A piece (or one segment of a fence) is a box turned about y:
//   { x, z, turn, x0, x1, y0, y1, z0, z1 (m from (x, z), before the turn; y = world height), open }
// It is hidden when (numbers: config/props.js NEAR_PROPS)
//   - the camera is inside it or within `touch` m of it, or
//   - (not an open fence, which one sees through) it crosses the line from the camera to the ball, or it covers `share`
//     of the picture nearer than the ball. What stands beyond the ball is never hidden: it can't block the shot.
// Every limit has a second, wider one to come back at, so a camera resting right on a limit never makes it flicker.
import { NEAR_PROPS } from './config.js';

// (x, y, z) in the box's own frame, relative to its (x, z)
function local(b, x, z) { const c = Math.cos(b.turn), s = Math.sin(b.turn); return [x * c - z * s, x * s + z * c]; }
// m from the point p to the box (0 inside)
export function toBoxDistance(b, p) {
  const [x, z] = local(b, p.x - b.x, p.z - b.z);
  return Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1), Math.max(b.z0 - z, 0, z - b.z1));
}
// Where the ray from p along d enters the box grown by `grow` m (in lengths of d; 0 = starts inside), or Infinity
export function rayBox(b, p, d, grow = 0) {
  const [ox, oz] = local(b, p.x - b.x, p.z - b.z), [dx, dz] = local(b, d.x, d.z);
  let t0 = 0, t1 = Infinity;
  for (const [o, v, lo, hi] of [[ox, dx, b.x0, b.x1], [p.y, d.y, b.y0, b.y1], [oz, dz, b.z0, b.z1]]) {
    if (Math.abs(v) < 1e-9) { if (o < lo - grow || o > hi + grow) return Infinity; continue; }
    const a = (lo - grow - o) / v, c = (hi + grow - o) / v;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
    if (t0 > t1) return Infinity;
  }
  return t0;
}
// The share (0..1) of the picture the box covers nearer than `reach` m, read on a grid of rays.
// view = { pos, right, up, forward (unit vectors), tanX, tanY (half the view's width / height at 1 m) }
export function viewShare(b, view, reach) {
  const [nx, ny] = NEAR_PROPS.grid;
  let hits = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const u = ((i + 0.5) / nx * 2 - 1) * view.tanX, v = ((j + 0.5) / ny * 2 - 1) * view.tanY, L = Math.hypot(1, u, v), d = {};
    for (const k of ['x', 'y', 'z']) d[k] = (view.forward[k] + view.right[k] * u + view.up[k] * v) / L;
    if (rayBox(b, view.pos, d) < reach) hits++;
  }
  return hits / (nx * ny);
}
// Should this box be hidden from this view? was = it is hidden now (then the wider limits hold). ball = its position.
export function blocksView(b, view, ball, was = false) {
  const N = NEAR_PROPS, k = was ? 1 : 0, away = toBoxDistance(b, view.pos);
  if (away > N.sight) return false;
  if (away < (b.open ? N.touchOpen : N.touch)[k]) return true;
  if (b.open) return false;
  const line = { x: ball.x - view.pos.x, y: ball.y - view.pos.y, z: ball.z - view.pos.z }, L = Math.hypot(line.x, line.y, line.z);
  if (rayBox(b, view.pos, line, N.beside[k]) * L < Math.min(L, N.sight)) return true;
  const reach = Math.min(N.reach, L) + (was ? N.reachMore : 0);
  return away < reach && viewShare(b, view, reach) > N.share[k];
}
// The hidden pieces of a hole, kept from frame to frame. set(i, on) draws or undraws boxes[i], only when it changes.
export function createNearProps(boxes, set) {
  const hidden = boxes.map(() => false);
  return {
    hidden,
    update(view, ball) {
      for (const [i, b] of boxes.entries()) {
        const on = blocksView(b, view, ball, hidden[i]);
        if (on !== hidden[i]) { hidden[i] = on; set(i, on); }
      }
    },
  };
}
