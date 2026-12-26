// Ball simulation (DESIGN.md §4): flight, bounce, roll, cup and penalties.
// step(dt) advances one fixed physics step and returns an event (or null):
//   { type: 'landed', surface, first, speed, rolling }  ball touched the ground and bounced or started rolling
//                                         (TL3, presentation only: speed = m/s into the ground, rolling = it rolls from here)
//   { type: 'lippedOut' }                 too fast over the cup, deflected
//   { type: 'holed', how: 'fly' | 'roll' }
//   { type: 'stopped', surface, reason }  reason (P10): 'still'   slow and nothing pulls it (the normal rest rule)
//                                                       'settled' slower than STOP_SPEED for STOP_TIME (a slope
//                                                                 that only just beats the grass would creep forever),
//                                                                 or stopped by the grass after a long crawl (CRAWL_TIME)
//                                                       'timeout' the ROLL_TIMEOUT safety net (never on a real hole)
//   { type: 'penalty', surface }          water or out of bounds
//   { type: 'hitObstacle', kind, index }  K2: bounced off a tree trunk (kind 'trunk') or a boulder ('boulder'); VP2: a 'stump' or a 'log'; MP2: a 'rock'
//   { type: 'hitLeaves', index }          K3: flew into a tree's leaves: slowed down and turned a little
//   { type: 'hitFlag', rolling }          FL1: hit the flagstick (in the air, or rolling): it drops dead by the pole
// After holed / stopped / penalty the ball is at rest (phase 'rest').
import {
  G, ROLL_G, TUNE, STATIC, CREEP, STOP_SPEED, ROLL_TIMEOUT, BOUNCE_TO_ROLL, BOUNCE_LIFT,
  CUP_R, CUP_FLY_IN, LIP_OUT, STOP_TIME, CRAWL_TIME, OBSTACLE_SLIDE, OBSTACLE_EVENT_SPEED, BALL_R, ROCKS,
} from './config.js';
import { v3, copy, set, dot, dist2D, degToRad } from './vec.js';
import { stoneFar } from './rocks.js';
import { firstHit, solidNormal, solidGap, poleHit, rollOff, wedges, freeOf } from './obstacles.js';

// obstacles = colliders from obstacles.makeColliders (K2/K3); none = the ball never checks
// pole = obstacles.makePole(cup) (FL1): the flagstick; null = no pole (the ⚑'s second ball). Putts never touch it.
const CORNER = 1e-4; // m: this near a second stone counts as touching it
export function createBall({ terrain, surfaces, cup, wind, rng, obstacles = [], pole = null }) {
  const b = {
    pos: v3(), vel: v3(), curve: v3(),
    phase: 'rest',          // 'rest' | 'flight' | 'roll'
    firstBounce: true, spinFactor: 1, lipped: false, rollT: 0, slowT: 0, crawlT: 0,
    windK: 1, keepK: 1,     // Phase BC: this shot's share of the wind's push, and × the first bounce's keep (core/shape.js)
    leavesHit: new Set(),   // K3: trees whose leaves this shot already went through (once per tree per shot)
    rockT: 0,               // MP2: s this shot has slid on rocks (the safety net ROCKS.stuck)
    usePole: false,         // FL1: this shot can hit the flagstick (there is a pole and it is not a putt)
    get moving() { return b.phase === 'flight' || b.phase === 'roll'; },
    launch, step,
  };

  function launch(shot) {
    copy(b.vel, shot.vel); copy(b.curve, shot.curve);
    b.spinFactor = shot.spinFactor;
    b.windK = shot.windK ?? 1; b.keepK = shot.keepK ?? 1;
    b.firstBounce = true; b.lipped = false; b.rollT = 0; b.slowT = 0; b.crawlT = 0;
    b.leavesHit.clear(); b.rockT = 0;
    b.usePole = !!pole && shot.kind !== 'putt';
    b.phase = shot.kind === 'putt' ? 'roll' : 'flight';
  }

  const rest = ev => { set(b.vel, 0, 0, 0); b.phase = 'rest'; return ev; };
  const isPenalty = s => surfaces[s].penalty;
  const wood = wedges(obstacles); // VG5: the log, and the oak's and the stump's roots: none on most holes, then nothing below changes
  const clearOfWood = rolling => freeOf(wood, b.pos, terrain.heightAt, rolling);

  function step(dt) {
    if (b.phase === 'flight') return flight(dt);
    if (b.phase === 'roll') return roll(dt);
    return null;
  }

  const from = v3(); // where the ball was at the start of this step (obstacle checks)

  function flight(dt) {
    const { pos, vel, curve } = b;
    vel.y -= G * dt;
    vel.x += (wind.x * TUNE.WIND_K * b.windK + curve.x) * dt;
    vel.z += (wind.z * TUNE.WIND_K * b.windK + curve.z) * dt;
    copy(from, pos);
    pos.x += vel.x * dt; pos.y += vel.y * dt; pos.z += vel.z * dt;
    if (obstacles.length) {
      const hit = firstHit(obstacles, from, pos, { leaves: true, used: b.leavesHit });
      if (hit) {
        let ev = hit.kind === 'leaves' ? leaves(hit) : solid(hit, false);
        if (hit.kind === 'rock') for (const s of wood) { // MP2: in a corner between two stones it touches the other one too
          if (s !== hit.o && s.type === 'stone' && !stoneFar(s, pos.x, pos.y, pos.z, 1) && solidGap(s, pos) < CORNER) ev = solid({ t: 0, o: s, kind: 'rock' }, false) ?? ev;
        }
        if (hit.kind === 'rock' && (b.rockT += dt) > ROCKS.stuck) offRock(obstacles[hit.o.i]);
        const gh = terrain.heightAt(pos.x, pos.z);
        if (pos.y < gh) pos.y = gh; // the ground is checked on the next step
        if (wood.length) clearOfWood(false); // (the ground can push the ball back up into a log's belly)
        if (ev) return ev;
      } else if (wood.length) clearOfWood(false);
    }
    if (b.usePole) { const hp = poleHit(pole, from, pos); if (hp) { const ev = flag(hp, false); if (ev) return ev; } }
    const gh = terrain.heightAt(pos.x, pos.z);
    if (pos.y <= gh) { pos.y = gh; if (wood.length) clearOfWood(false); return land(); }
    return null;
  }

  // K3: into the leaves. The ball keeps CANOPY_SLOW of its speed and turns left or right by up to
  // CANOPY_DEFLECT (the seeded RNG, so a replay with the same seed turns it the same way), then drops.
  // It carries on from where it is: only the speed changes. Once per tree per shot.
  function leaves(hit) {
    b.leavesHit.add(hit.o.i);
    const { vel } = b;
    const a = degToRad((rng() * 2 - 1) * TUNE.CANOPY_DEFLECT), c = Math.cos(a), sn = Math.sin(a);
    const vx = vel.x, vz = vel.z, k = TUNE.CANOPY_SLOW;
    vel.x = (vx * c - vz * sn) * k; vel.z = (vx * sn + vz * c) * k; vel.y *= k;
    return { type: 'hitLeaves', index: hit.o.i };
  }

  // K2: off a trunk or a boulder. The ball goes back to where it touched, then the speed into the
  // obstacle bounces back × OBSTACLE_REST and the speed along it is kept × OBSTACLE_KEEP (like a
  // bounce on the ground). `rolling`: only the flat (x, z) part counts and the ball stays on the ground.
  // A ball that was already touching it (t = 0: sliding over a boulder) keeps this step's move and is
  // pushed back out to the surface, so it slides along instead of standing still.
  function solid(hit, rolling) {
    const { pos, vel } = b, o = hit.o;
    if (hit.t > 0) set(pos, hit.x, hit.y, hit.z);
    const n = solidNormal(o, pos, rolling);
    const gap = solidGap(o, pos);
    if (gap < 0) { pos.x -= n.x * gap; pos.z -= n.z * gap; if (!rolling) pos.y -= n.y * gap; } // started inside: push out
    if (rolling) pos.y = terrain.heightAt(pos.x, pos.z);
    const vn = dot(vel, n);
    if (vn >= 0) return null; // already moving away
    if (!rolling && o.type === 'stone' && -vn * TUNE.OBSTACLE_REST < BOUNCE_TO_ROLL) return slide(hit, n, vn);
    const keep = TUNE.OBSTACLE_KEEP, back = -vn * TUNE.OBSTACLE_REST;
    vel.x = (vel.x - n.x * vn) * keep + n.x * back;
    vel.y = (vel.y - n.y * vn) * keep + n.y * back;
    vel.z = (vel.z - n.z * vn) * keep + n.z * back;
    if (rolling) vel.y = 0;
    // A ball that has stopped bouncing on top of a boulder (or a trunk, K10, or a log or a root, VG5) can't stay balanced
    // there: nudge it off (straight out from the centre, or +x when it is dead centre). Never on a
    // real shot except a ball that drops (almost) exactly onto the top.
    if (!rolling && (o.type === 'boulder' || o.type === 'log' || o.type === 'root' || hit.cap) && back < BOUNCE_TO_ROLL) {
      const hs = Math.hypot(vel.x, vel.z);
      if (hs < OBSTACLE_SLIDE) {
        const u = rollOff(o, pos);
        vel.x += u.x * (OBSTACLE_SLIDE - hs); vel.z += u.z * (OBSTACLE_SLIDE - hs);
      }
    }
    return -vn >= OBSTACLE_EVENT_SPEED ? { type: 'hitObstacle', kind: hit.kind, index: o.i } : null;
  }

  // MP2: a ball that has stopped bouncing on a rock runs down it: it loses its speed into the stone and keeps the rest, so
  // gravity takes it over the edge (every top of a rock slopes a little, core/mountainPropShapes.js), and on a top it is never
  // slower than OBSTACLE_SLIDE. Nothing ever comes to rest up there.
  function slide(hit, n, vn) {
    const { pos, vel } = b, o = hit.o;
    vel.x -= n.x * vn; vel.y -= n.y * vn; vel.z -= n.z * vn;
    const hs = Math.hypot(vel.x, vel.z);
    if (n.y > 0 && hs < OBSTACLE_SLIDE) {
      const l = Math.hypot(n.x, n.z), u = l > 1e-3 ? { x: n.x / l, z: n.z / l } : rollOff(o, pos); // downhill
      vel.x += u.x * (OBSTACLE_SLIDE - hs); vel.z += u.z * (OBSTACLE_SLIDE - hs);
    }
    return -vn >= OBSTACLE_EVENT_SPEED ? { type: 'hitObstacle', kind: hit.kind, index: o.i } : null;
  }

  // The safety net (as ROLL_TIMEOUT for a roll): never on a real shot, tests/rocks.test.js looks for one from all sides
  function offRock(o) {
    const { pos } = b, x = pos.x - o.x, z = pos.z - o.z, l = Math.hypot(x, z) || 1;
    pos.x = o.x + (l > 1e-3 ? x / l : 1) * (o.reach + 1); pos.z = o.z + z / l * (o.reach + 1); pos.y = terrain.heightAt(pos.x, pos.z);
    set(b.vel, 0, 0, 0); b.rockT = 0;
  }

  // FL1: off the flagstick. Like a trunk (K2), but soft: the speed into the pole comes back
  // × FLAG_REST and the speed along it (a glancing hit) is kept × FLAG_KEEP, both small, so the ball
  // drops dead by the pole. The pole is vertical, so a falling ball keeps falling (a ball still
  // rising loses that too, × FLAG_KEEP). Where it then lands or rolls, the normal cup rules apply
  // (a fly-in within CUP_R × CUP_FLY_IN, a slow roll over the cup, a ball at rest over it): no auto-hole.
  function flag(hit, rolling) {
    const { pos, vel } = b;
    if (hit.t > 0) set(pos, hit.x, hit.y, hit.z);
    let nx = pos.x - pole.x, nz = pos.z - pole.z, len = Math.hypot(nx, nz);
    if (len < 1e-9) { nx = -vel.x; nz = -vel.z; len = Math.hypot(nx, nz); } // dead centre: straight back
    if (len < 1e-9) { nx = 1; nz = 0; len = 1; }
    nx /= len; nz /= len;
    const gap = Math.hypot(pos.x - pole.x, pos.z - pole.z) - (TUNE.FLAG_R + BALL_R);
    if (gap < 0) { pos.x -= nx * gap; pos.z -= nz * gap; } // started inside: push out
    if (rolling) pos.y = terrain.heightAt(pos.x, pos.z);
    const vn = vel.x * nx + vel.z * nz;
    if (vn >= 0) return null; // already moving away
    const keep = TUNE.FLAG_KEEP, back = -vn * TUNE.FLAG_REST;
    vel.x = (vel.x - nx * vn) * keep + nx * back;
    vel.z = (vel.z - nz * vn) * keep + nz * back;
    if (vel.y > 0) vel.y *= keep;
    return -vn >= OBSTACLE_EVENT_SPEED ? { type: 'hitFlag', rolling } : null;
  }

  // Bounce off a sloped surface: split the speed into "into the ground" and "along the ground".
  // The into-the-ground part bounces back up (less on soft surfaces), the along part loses some speed.
  // On a slope this is what makes the ball kick sideways or forward off a mound.
  function land() {
    const { pos, vel } = b;
    const s = terrain.surfaceAt(pos.x, pos.z);
    if (isPenalty(s)) return rest({ type: 'penalty', surface: s });
    if (dist2D(pos, cup) < CUP_R * CUP_FLY_IN) return rest({ type: 'holed', how: 'fly' }); // straight in!
    const S = surfaces[s];
    const n = terrain.normalAt(pos.x, pos.z);
    const vn = dot(vel, n);
    if (vn >= 0) return null; // already moving away from the ground
    const speed = Math.hypot(vel.x, vel.y, vel.z); // TL3: for the session events only (sound), read before the bounce
    let keep = S.keep;
    const first = b.firstBounce;
    if (first) {
      keep *= b.spinFactor; b.firstBounce = false;
      if (b.keepK !== 1) keep = Math.min(1, keep * b.keepK); // Phase BC: a top hit runs on, a bottom hit stops sooner
    }
    const up = -vn * S.rest;
    // along-the-ground part × keep, plus the bounce back along the normal
    const tx = (vel.x + n.x * -vn) * keep, ty = (vel.y + n.y * -vn) * keep, tz = (vel.z + n.z * -vn) * keep;
    vel.x = tx + n.x * up; vel.y = ty + n.y * up; vel.z = tz + n.z * up;
    pos.y += BOUNCE_LIFT;
    if (up < BOUNCE_TO_ROLL) { vel.y = 0; b.phase = 'roll'; }
    return { type: 'landed', surface: s, first, speed, rolling: b.phase === 'roll' };
  }

  function roll(dt) {
    const { pos, vel } = b;
    const s = terrain.surfaceAt(pos.x, pos.z);
    if (isPenalty(s)) return rest({ type: 'penalty', surface: s });
    const S = surfaces[s];
    // Gravity pulls the ball down the slope...
    const g = terrain.gradAt(pos.x, pos.z);
    const k = ROLL_G / (1 + g.x * g.x + g.z * g.z);
    const ax = -k * g.x, az = -k * g.z;
    const pull = Math.hypot(ax, az);
    const hold = S.decel * STATIC;   // ...but a stopped ball stays put on gentle slopes
    let sp = Math.hypot(vel.x, vel.z);
    // P10: time spent slower than STOP_SPEED, and slower than CREEP, in a row
    b.slowT = sp < STOP_SPEED ? b.slowT + dt : 0;
    b.crawlT = sp < CREEP ? b.crawlT + dt : 0;
    const still = sp < STOP_SPEED && pull <= hold;
    if (still || b.slowT >= STOP_TIME) {
      // A ball that comes to rest over the cup (possible only after a lip-out) drops in.
      if (dist2D(pos, cup) < CUP_R) return rest({ type: 'holed', how: 'roll' });
      return rest({ type: 'stopped', surface: s, reason: still ? 'still' : 'settled' });
    }
    vel.x += ax * dt; vel.z += az * dt;
    // ...and the grass slows it down (a bit less at a crawl, so it can trickle down steep slopes).
    // P10: a ball that has crawled for CRAWL_TIME settles into the grass: full friction again, so on a
    // slope the grass can hold it slows to a stop and the STOP_TIME rule above rests it.
    sp = Math.hypot(vel.x, vel.z);
    const fr = sp < CREEP && b.crawlT < CRAWL_TIME ? hold + (S.decel - hold) * sp / CREEP : S.decel;
    const ns = Math.max(0, sp - fr * dt);
    if (sp > 0) { vel.x *= ns / sp; vel.z *= ns / sp; }
    copy(from, pos);
    pos.x += vel.x * dt; pos.z += vel.z * dt;
    pos.y = terrain.heightAt(pos.x, pos.z);
    if (obstacles.length) {
      // K2: a rolling ball bounces off trunks and boulders too (never the leaves)
      const hit = firstHit(obstacles, from, pos, { leaves: false });
      const ev = hit ? solid(hit, true) : null;
      if (wood.length) clearOfWood(true);
      if (ev) return ev;
    }
    if (b.usePole) { const hp = poleHit(pole, from, pos); if (hp) { const ev = flag(hp, true); if (ev) return ev; } }
    b.rollT += dt;
    if (b.rollT > ROLL_TIMEOUT) return rest({ type: 'stopped', surface: terrain.surfaceAt(pos.x, pos.z), reason: 'timeout' }); // safety net
    const dh = dist2D(pos, cup);
    if (dh < CUP_R) {
      // After a lip-out the ball can't drop until it has left the cup (G8): it is still over the
      // cup on the next steps, slower, and used to get captured almost every time.
      if (b.lipped) return null;
      if (ns < TUNE.CUP_CAPTURE_SPEED) return rest({ type: 'holed', how: 'roll' });
      // Too fast: lip out, lose speed and get knocked sideways
      b.lipped = true;
      const a = (rng() - 0.5) * LIP_OUT.spread, c = Math.cos(a), sn = Math.sin(a);
      const vx = vel.x, vz = vel.z;
      vel.x = (vx * c - vz * sn) * LIP_OUT.keep; vel.z = (vx * sn + vz * c) * LIP_OUT.keep;
      return { type: 'lippedOut' };
    } else if (dh > CUP_R * LIP_OUT.rearm) b.lipped = false;
    return null;
  }

  return b;
}
