// K4 / VP2: the red marker where the aimed shot would hit something, kept to a sensible size on screen and off the ball.
// Pure (no Three.js), tested in tests/naturals.test.js; numbers config WARN_MARK, drawn by game/props.js. From normal
// distances it is as it always was: a ball of radius `r` × (1 + dist / grow) m at the place of the hit, a ring under it.
// Close up (the camera near the hit):
//   - it is at most `max` × its distance from the camera, so it never fills the picture;
//   - where it would cover the ball it moves up until it is clear of it (its pole grows with it);
//   - the ring goes round the ball or stays short of it, never across it.
// X72: a hit within `near` m of the ball (it is right in front of it): at most `nearMax`, `nearClear` above the ball, and
// no pole (it would be drawn down into the ball).
import { WARN_MARK, BALL_R } from './config.js';

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
// warn = { x, y, z (the ball's lowest point at the hit), dist }, ball = the ball's lowest point, view = { pos, right, up,
// forward } (the camera). → { k (the marker's size: × WARN_MARK.r), y (its middle), ring (the ring's size: × its own),
// pole (draw it) }
export function warnMarkFit(warn, ball, view) {
  const M = WARN_MARK, near = warn.dist < M.near, full = 1 + warn.dist / M.grow, from = p => ({ x: p.x - view.pos.x, y: p.y - view.pos.y, z: p.z - view.pos.z });
  const at = from({ x: warn.x, y: warn.y + BALL_R, z: warn.z }), depth = dot(at, view.forward);
  const k = depth > 0 ? Math.min(full, (near ? M.nearMax : M.max) * depth / M.r) : full;
  let y = warn.y + BALL_R;
  const b = from({ x: ball.x, y: ball.y + BALL_R, z: ball.z }), bd = dot(b, view.forward);
  if (depth > 0 && bd > 0) {
    const bx = dot(b, view.right) / bd, by = dot(b, view.up) / bd, br = BALL_R / bd;
    for (let i = 0; i < 4; i++) { // (looking down, moving it up also brings it nearer: a few rounds settle it)
      const q = from({ x: warn.x, y, z: warn.z }), d = dot(q, view.forward), clear = br * (near ? M.nearClear : M.clear) + M.r * k / d, mx = dot(q, view.right) / d - bx, my = dot(q, view.up) / d - by;
      if (d <= 0 || mx * mx + my * my >= clear * clear - 1e-9) break;
      y += (Math.sqrt(clear * clear - mx * mx) - my) * d / Math.max(0.2, view.up.y);
    }
  }
  // the ring: inside it, or outside it, but never over the ball
  const away = Math.hypot(ball.x - warn.x, ball.z - warn.z), room = M.gap + BALL_R, [inner, outer] = M.ring;
  let ring = Math.min(1, k); // (its own size far away: 1)
  if (away < outer * ring + room && away + room > inner * ring) ring = away - room > 0.4 * outer ? (away - room) / outer : (away + room) / inner;
  return { k, y, ring, pole: !near };
}
