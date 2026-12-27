// X74: the following flight camera goes over the tall natural pieces (the mountain's boulder, crag and cliff, the great
// oak's crown), never through them (DESIGN §4 "Camera"). Pure: no Three.js, no DOM, tested in tests/flight-avoid.test.js.
// game/camera.js follows the ball as before and only adds a LIFT (m up) on top. The lift is planned once per shot
// (planLift): the ball's way is known (play.flightTrack), so the camera's own way is too, and it can start to rise in
// good time. A shot whose camera comes near no piece has no plan, so its camera is exactly as before. Where rising
// wouldn't help (the ball behind a rock at address, or under the oak's leaves) X72's cut-away / see-through stays.
import { CAM, SEE_THROUGH } from './config.js';
import { rockStones } from './rocks.js';
import { flightHolds } from './views.js';

// Where the chase camera wants to stand: behind the ball along the shot, over the ground under the ball (as before X74)
export function chaseSpot(heightAt, ball, dir, putt) {
  const c = putt ? CAM.chase.putt : CAM.chase.full, gy = heightAt(ball.x, ball.z);
  const x = ball.x - dir.x * c.back, z = ball.z - dir.z * c.back;
  return { x, y: Math.max(gy + Math.max((ball.y - gy) * 0.6, 0) + c.up, heightAt(x, z) + c.clear), z };
}

// The tall pieces of a hole, from its colliders (core/obstacles.js): upright round things { x, z, r, top, under }
// (under = the height of its underside: the oak's crown; -Infinity = it stands on the ground)
export function tallPieces(obstacles = []) {
  const out = [];
  for (const c of obstacles) {
    if (c.type === 'rock' && c.top - c.y0 > SEE_THROUGH.tall) {
      const stones = rockStones(c.look);
      c.stones.forEach((s, j) => {
        const r = Math.max(...stones[j].verts.map(v => Math.hypot(v[0] - stones[j].x, v[2] - stones[j].z))) * c.scale;
        out.push({ x: s.x, z: s.z, r, top: s.top, under: -Infinity });
      });
    } else if (c.canopy && c.roots) { // the great oak (the only tree with roots)
      const q = c.canopy;
      out.push({ x: q.x, z: q.z, r: q.rx, top: q.y + q.ry, under: q.y - q.ry });
    }
  }
  return out;
}

const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = v => { const t = clamp01(v); return t * t * (3 - 2 * t); };

// How high (m over cam.y) the camera has to be where it is.
export function needAt(pieces, cam) {
  const c = CAM.avoid;
  let need = 0;
  for (const p of pieces) {
    const gap = Math.max(0, Math.hypot(cam.x - p.x, cam.z - p.z) - p.r - c.side);
    need = Math.max(need, p.top + c.over - cam.y - gap * c.fall);
  }
  return need;
}
const inside = (pieces, p, lift) => pieces.some(q => Math.hypot(p.x - q.x, p.z - q.z) < q.r && p.y + lift < q.top && p.y + lift > q.under);

// A quick no, before anything is simulated: could the shot (from, dir, reach from play.flightReach) come near a piece?
export const canMeet = (pieces, { from, reach }, dir) => pieces.some(p => {
  const c = CAM.avoid, dx = p.x - from.x, dz = p.z - from.z, along = dx * dir.x + dz * dir.z, lat = Math.abs(dx * dir.z - dz * dir.x);
  const back = CAM.chase.full.back + p.r + 2 * c.side;
  return along > -back && along < reach + p.r && lat < p.r + c.wide + c.spread * Math.max(0, along);
});

// The camera's way over the shot, as game/camera.js will follow it. → [{ cam, standing (a standing flight camera) }]
export function followFrames(heightAt, { track, start, flight, putt, dir }) {
  const c = CAM.avoid, ease = putt ? CAM.chase.putt.ease : CAM.chase.full.ease, dt = c.dt;
  const cam = { ...start }, frames = [], last = track.length + Math.ceil(c.rest / dt);
  let want = cam, k = 0, dropped = false;
  for (let i = 0; i < last; i++) {
    const f = track[Math.min(i, track.length - 1)], moving = i < track.length && f.phase !== 'rest', t = (i + 1) * dt;
    let standing = false;
    if (moving) {
      if (flight.kind === 'side' && f.landed) dropped = true;
      if (flight.kind === 'landing' && (f.pos.x - flight.spot.x) * dir.x + (f.pos.z - flight.spot.z) * dir.z > CAM.landingCam.passBy) dropped = true;
      if (flightHolds({ putt, kind: flight.kind, t, landed: f.landed })) { want = cam; k = 0; }
      else if (flight.spot && !dropped) { standing = true; Object.assign(cam, flight.spot); want = cam; k = 0; }
      else { want = chaseSpot(heightAt, f.pos, dir, putt); k = ease; }
    } else k = 1.5; // drifting on to the last goal
    const a = 1 - Math.exp(-k * dt);
    if (want !== cam) for (const q of ['x', 'y', 'z']) cam[q] += (want[q] - cam[q]) * a;
    cam.y = Math.max(cam.y, heightAt(cam.x, cam.z) + 0.5);
    frames.push({ cam: { ...cam }, standing });
  }
  return frames;
}

// A moving greatest / mean over ±w entries
const widest = (a, w) => a.map((_, i) => { let m = 0; for (let j = Math.max(0, i - w); j <= Math.min(a.length - 1, i + w); j++) m = Math.max(m, a[j]); return m; });
const mean = (a, w) => a.map((_, i) => { let n = 0; for (let j = Math.max(0, i - w); j <= i + w; j++) n += a[Math.min(a.length - 1, j)]; return n / (2 * w + 1); });

// The lift of a whole shot: { dt, lift: [m, one per frame], frames }, or null when the camera needs none. shot = { track
// (play.flightTrack(CAM.avoid.dt)'s frames, all of them), start (where the camera is when the ball is hit), flight ({ kind, spot }), putt, dir }
export function planLift(heightAt, pieces, shot) {
  if (!pieces.length || !shot.track.length) return null;
  const c = CAM.avoid, frames = followFrames(heightAt, shot);
  // the oak's crown only when the camera would fly into the leaves: one that stays under them (or beside) stays there
  const met = pieces.filter(p => p.under === -Infinity || frames.some(f => !f.standing && inside([p], f.cam, 0)));
  const need = frames.map(f => (f.standing ? 0 : needAt(met, f.cam)));
  if (!need.some(v => v > 0)) return null;
  const w = Math.round(c.smooth / c.dt), up = c.up * c.dt, down = c.down * c.dt;
  const env = widest(need, 2 * w);
  for (let i = env.length - 2; i >= 0; i--) env[i] = Math.max(env[i], env[i + 1] - up); // rise in good time
  for (let i = 1; i < env.length; i++) env[i] = Math.max(env[i], env[i - 1] - down); // and come down gently
  // it starts from nothing (at the hit, and again when a standing camera hands over): no faster than it may rise, and
  // not before the two smoothing passes can no longer make it jump
  let at = 0, since = 0;
  for (let i = 0; i < env.length; i++) {
    since = frames[i].standing ? 0 : since + 1;
    at = env[i] = frames[i].standing ? 0 : Math.min(env[i], since > 2 * w ? at + up : 0);
  }
  const lift = mean(mean(env, w), w).map((v, i) => (frames[i].standing ? 0 : v));
  // too late to get over it (it would only go through somewhere else): leave the camera alone
  const through = l => frames.reduce((n, f, i) => n + (!f.standing && inside(pieces, f.cam, l ? l[i] : 0) ? 1 : 0), 0);
  if (through(lift) > through(null)) return null;
  return { dt: c.dt, lift, frames, rest: shot.track.length * c.dt }; // rest = s after the hit the ball stops
}
// The planned lift t s after the hit
export function liftAt(plan, t) {
  const i = Math.max(0, t / plan.dt - 1), a = Math.min(plan.lift.length - 1, Math.floor(i)), b = Math.min(plan.lift.length - 1, a + 1);
  return plan.lift[a] + (plan.lift[b] - plan.lift[a]) * (i - a);
}

// What a lifted camera (at pos) looks at: the further up, the more toward the ball itself (the eased look trails it),
// but no steeper than needed to keep the ball low in the picture, so some horizon stays. No lift = look. frame = the
// screen ({ fov, bottom }, core/views.js).
export function liftLook(pos, look, ball, lift, frame) {
  const c = CAM.avoid, k = smooth(lift / c.lookFull), h = Math.hypot(ball.x - pos.x, ball.z - pos.z);
  const toBall = Math.atan2(pos.y - ball.y, h), room = Math.atan(Math.max(0, 2 * frame.bottom - 1) * c.low * Math.tan(frame.fov * Math.PI / 360));
  const down = Math.min(toBall, Math.max(c.level, toBall - room)), at = { x: ball.x, y: pos.y - h * Math.tan(down), z: ball.z };
  return { x: look.x + (at.x - look.x) * k, y: look.y + (at.y - look.y) * k, z: look.z + (at.z - look.z) * k };
}

// Is a standing flight camera's spot inside a tall piece or right against it? (core/views.js: it is not used then)
export const inPiece = (obstacles, p) => tallPieces(obstacles).some(q =>
  Math.hypot(p.x - q.x, p.z - q.z) < q.r + CAM.avoid.side && p.y < q.top + CAM.avoid.over && p.y > q.under - CAM.avoid.over);
