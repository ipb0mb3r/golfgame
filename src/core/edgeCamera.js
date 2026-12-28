// X79: a weak shot that falls over a steep edge (DESIGN §4 "Camera"). The following camera stays above the edge and the
// ground there hides the ball for seconds. For such a shot the camera cuts, once, to a standing spot that sees the ball the
// rest of the way: usually up over the edge, looking down. Pure: no Three.js, no DOM, tested in tests/edge-camera.test.js.
// game/camera.js plans it right after the hit, a little per drawn frame. A shot that stays in sight has no plan and is
// filmed exactly as before.
import { CAM } from './config.js';
import { firstHit } from './obstacles.js';
import { inPiece } from './flightAvoid.js';

// Is the ball in sight from `eye`: no ground and nothing in play (wood, leaves, rock) on the line between them? world = { heightAt, obstacles }. graze:
// how steeply (m per m) the line must leave the ground under it at the ball, so a ball it only skims to counts as hidden
export function ballInSight({ heightAt, obstacles = [] }, eye, ball, graze = 0) {
  const c = CAM.over, D = Math.hypot(eye.x - ball.x, eye.y - ball.y, eye.z - ball.z);
  if (D < c.step) return true;
  const ux = (eye.x - ball.x) / D, uy = (eye.y - ball.y) / D, uz = (eye.z - ball.z) / D, by = ball.y + c.lift;
  for (let s = c.step; s < D; s += c.step) if (by + (uy - graze) * s < heightAt(ball.x + ux * s, ball.z + uz * s)) return false;
  const near = { x: ball.x + ux * c.step, y: by + uy * c.step, z: ball.z + uz * c.step }; // off the rock it rolls along
  return !firstHit(obstacles, eye, near);
}

// The longest time in a row (s) the ball is hidden, and when the first run longer than CAM.over.hidden starts, over samples [{ t, dt, ball, eye? }] (eye: where the
// camera is then, else the fixed `spot`). enough: stop looking once it is longer than this.
export function hiddenRun(world, samples, spot = null, enough = Infinity) {
  let run = 0, most = 0, at = null, from = 0;
  for (const s of samples) {
    if (ballInSight(world, spot ?? s.eye, s.ball, CAM.over.graze[spot ? 1 : 0])) { run = 0; continue; }
    if (!run) from = s.t;
    run += s.dt;
    most = Math.max(most, run);
    if (at === null && run > CAM.over.hidden) at = from;
    if (most > enough) break;
  }
  return { most, at };
}

// The ball's way after `from` s, thinned to a sample every CAM.over.every m, each standing for the time until the next one
export function thinned(track, dt, from) {
  const out = [];
  let last = null;
  track.forEach((f, i) => {
    const t = (i + 1) * dt, p = f.pos;
    if (t < from) return;
    if (last && Math.hypot(p.x - last.ball.x, p.y - last.ball.y, p.z - last.ball.z) < CAM.over.every) { last.dt += dt; return; }
    out.push(last = { t, dt, ball: p });
  });
  if (track.length) out.push({ t: track.length * dt, dt: CAM.over.stay, ball: track[track.length - 1].pos }); // where it stops counts too: never empty
  return out;
}

// The spots tried, the nicest first: behind the ball rather than beside it, not too far, not higher than needed.
function spotsRound(way, dir, top) {
  const c = CAM.over, mid = way[Math.floor(way.length / 2)].ball, end = way[way.length - 1].ball, out = [];
  for (const [j, a] of [{ x: (mid.x + end.x) / 2, z: (mid.z + end.z) / 2 }, mid, end].entries()) for (const r of c.away) for (let i = 0; i < c.dirs; i++) {
    const turn = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2 * Math.PI / c.dirs, cs = Math.cos(turn), sn = Math.sin(turn);
    const x = a.x - (dir.x * cs - dir.z * sn) * r, z = a.z - (dir.z * cs + dir.x * sn) * r;
    for (const up of c.up) out.push({ x, y: top + up, z, cost: Math.abs(turn) * c.turnCost + up * c.upCost + Math.abs(r - c.away[0]) * c.awayCost + j * c.midCost });
  }
  return out.sort((p, q) => p.cost - q.cost);
}

// Would the picture whip round from this spot: the ball passes close by or right under it, or crosses it too fast?
function whips(s, way) {
  const c = CAM.over;
  let last = null;
  return way.some(q => {
    const x = q.ball.x - s.x, z = q.ball.z - s.z, h = s.y - q.ball.y, flat = Math.hypot(x, z), p = last;
    last = { x, z, t: q.t };
    if (Math.hypot(flat, h) < c.near || flat < c.under * h) return true;
    return !!p && q.t > p.t && Math.abs(Math.atan2(p.x * z - p.z * x, p.x * x + p.z * z)) > c.turn * (q.t - p.t);
  });
}

// The plan of one shot. world = { heightAt, obstacles, inBounds?(x, z) }, shot = { track (flightTrack(dt).frames), dt, eyes
// (where the camera would be on each of them, and a while after), dir }. → { more(n): looks at up to n spots, true when done; plan: null (the
// ball stays in sight, or no spot is better) or { at (s after the hit: cut there), spot } }
export function planOver(world, { track, dt, eyes, dir }) {
  const c = CAM.over, job = { plan: null, more: () => true };
  if (!track.length) return job;
  const end = track[track.length - 1].pos, out = world.inBounds && !world.inBounds(end.x, end.z); // out: it isn't played from there
  const seen = eyes.slice(0, track.length + (out ? 0 : Math.round(c.stay / dt))).map((eye, i) => ({ t: (i + 1) * dt, dt, ball: track[Math.min(i, track.length - 1)].pos, eye })), now = hiddenRun(world, seen);
  if (now.most <= c.hidden) return job;
  // X81: hidden only near or after the stop: the cut still comes while the ball moves (game/camera.js cuts no later)
  const at = Math.max(0, Math.min(now.at, track.length * dt - c.lead)), way = thinned(track, dt, at), spots = spotsRound(way, dir, track[0].pos.y);
  let i = 0, best = now.most, calm = true; // calm: first only spots from which the picture doesn't whip round
  job.more = (n = Infinity) => {
    for (; n > 0 && i < spots.length; i++) {
      const { cost, ...s } = spots[i];
      if (s.y < world.heightAt(s.x, s.z) + c.clear || inPiece(world.obstacles, s) || (world.inBounds && !world.inBounds(s.x, s.z))
        || (calm && whips(s, way))) continue;
      n--;
      const h = hiddenRun(world, way, s, best).most;
      if (h < best) { best = h; job.plan = { at, spot: s, hidden: h }; }
      if (best <= c.good) { i = spots.length; break; }
    }
    if (i >= spots.length && calm && best > c.hidden) { calm = false; i = 0; return false; } // none: a quick turn is better than no ball
    return i >= spots.length;
  };
  return job;
}

// May the camera glide straight from a to b (back to the aiming view), or would it go through the ground or a tall piece?
export function wayClear({ heightAt, obstacles = [] }, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / CAM.over.step) || 1;
  for (let k = 0; k <= n; k++) {
    const s = k / n, p = { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, z: a.z + (b.z - a.z) * s };
    if (p.y < heightAt(p.x, p.z) + 1 || inPiece(obstacles, p)) return false;
  }
  return true;
}
