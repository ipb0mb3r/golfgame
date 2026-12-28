// X79: a weak shot that falls over a steep edge stays in sight (core/edgeCamera.js, DESIGN §4 "Camera"), filmed with the
// game's own camera rig (tests/flight-camera.js) on Edelweiss 6: the ball behind the ground or a rock for a second at most,
// the camera never in either, one cut at most, a sensible way back to the aiming view, and other shots filmed as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filmShot, gapTo } from './flight-camera.js';
import { FULL } from './helpers.js';
import { ballInSight, planOver, wayClear } from '../src/core/edgeCamera.js';
import { createHolePlay } from '../src/core/play.js';
import { edgeTilt } from '../src/core/views.js';
import { TIMING } from '../src/core/config.js';
import { DEV_HOLES, HOLES, readyHole } from '../src/holes/sets.js';
import { SCENARIOS } from '../src/holes/scenarios.js';

const FPS = 30, BALL = 0.1; // m over the ball's lowest point
const SPOTS = { 'alp-06': 'alp6-cliff-tee', 'dev-steep-tee': null, 'dev-steep-tee-25': null }; // the holes with a tee above a steep edge
const tee = (id = 'alp-06', wind = { x: 0, z: 0 }) => {
  const p = createHolePlay(HOLES[id] ?? readyHole(DEV_HOLES[id]), { seed: 3604 }), name = SPOTS[id];
  p.reset({ id: name ?? id, ...(name ? SCENARIOS[name] : { seed: 3604 }), wind });
  return p;
};
const clubOf = (p, name) => p.bag.findIndex(c => c.name === name);
// Is the ball behind the ground or a rock? Worked out here on its own, not with the code under test
function hidden(p, f) {
  const b = { x: f.ball.x, y: f.ball.y + BALL, z: f.ball.z }, D = Math.hypot(f.pos.x - b.x, f.pos.y - b.y, f.pos.z - b.z);
  for (let s = 0.4; s < D; s += 0.4) {
    const k = s / D, q = { x: b.x + (f.pos.x - b.x) * k, y: b.y + (f.pos.y - b.y) * k, z: b.z + (f.pos.z - b.z) * k };
    if (q.y < p.terrain.heightAt(q.x, q.z) || gapTo(p.obstacles, q) < 0) return true;
  }
  return false;
}
function film(club, power, deg, { hole, wind, ...opts } = {}) {
  const p = tee(hole, wind), c = clubOf(p, club);
  p.setClub(c); p.aim += deg * Math.PI / 180;
  const all = filmShot(p, c, power, { fps: FPS, back: true, ...opts }), shot = all.filter(f => !f.back);
  const rest = shot.length ? shot.at(-1).t - 2 : 0; // filmShot goes on for 2 s, the game for TIMING.afterStop
  return { p, shot: shot.filter(f => f.t <= rest + TIMING.afterStop / 1000), back: all.filter(f => f.back) };
}

// Films one shot and holds it to the rules. → the number of cuts, or null when no shot came
function rules(club, power, deg, opts = {}) {
  const { p, shot, back } = film(club, power, deg, opts), h = p.terrain.heightAt;
  const why = `${opts.hole ?? 'alp-06'} ${club} ${power} ${deg}° wind ${opts.wind ? `${opts.wind.x},${opts.wind.z}` : 'none'}`;
  if (!shot.length) return null;
  let run = 0, most = 0, jumps = 0;
  shot.forEach((f, i) => {
    run = hidden(p, f) ? run + 1 / FPS : 0; most = Math.max(most, run);
    assert.ok(f.pos.y - h(f.pos.x, f.pos.z) > 0.45, `${why}: in the ground at ${f.t.toFixed(1)} s`);
    assert.ok(gapTo(p.obstacles, f.pos) > 0, `${why}: in the rock at ${f.t.toFixed(1)} s`);
    // a cut: a jump to a spot it then stands on (the camera that follows a full drive can move over 5 m in a frame, but never stands)
    if (i && f.pos.distanceTo(shot[i - 1].pos) > 5 && (!shot[i + 1] || shot[i + 1].pos.equals(f.pos))) jumps++;
    if (i && f.t > 1.3 && f.pos.equals(shot[i - 1].pos)) { // standing: the picture turns gently, also when the ball passes below
      const a = f.dir, b = shot[i - 1].dir, turn = Math.abs(Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z)) * 180 / Math.PI * FPS;
      assert.ok(turn < 180, `${why}: whips round at ${turn.toFixed(0)}°/s, ${f.t.toFixed(1)} s`);
    }
  });
  assert.ok(most <= 1, `${why}: hidden for ${most.toFixed(1)} s`);
  assert.ok(jumps <= 1, `${why}: ${jumps} cuts`);
  // back to the aiming view: over the ground, in the rock only where the aiming view itself stands in one (cut away, X72)
  const end = back.at(-1).pos, still = gapTo(p.obstacles, end) > 0;
  for (const f of back) {
    assert.ok(f.pos.y - h(f.pos.x, f.pos.z) > 0.45, `${why}: in the ground on the way back`);
    if (still && jumps) assert.ok(gapTo(p.obstacles, f.pos) > 0, `${why}: through the rock on the way back`);
  }
  assert.ok(back[FPS * 2].pos.distanceTo(end) < 0.1, `${why}: at the aiming view within 2 s`);
  return jumps;
}

test('X79: weak shots over the cliff of mountain 6: the ball is never hidden for more than 1 s, the camera never in the ground or the rock, at most one cut', () => {
  const clubs = FULL ? ['5 Iron', 'Driver', '3 Wood', '7 Iron', '9 Iron', 'S Wedge'] : ['5 Iron', '9 Iron'];
  const powers = FULL ? [0.07, 0.09, 0.1, 0.12, 0.14, 0.17, 0.21, 0.25] : [0.07, 0.1, 0.12, 0.17], degs = FULL ? [-30, -20, -15, -6, 0, 3, 6, 15, 30] : [-20, -6, 0, 6, 25];
  let shots = 0, cuts = 0;
  const list = [['3 Wood', 0.07, -3]]; // the one that needs the longest search
  for (const club of clubs) for (const power of powers) for (const deg of degs) list.push([club, power, deg]);
  for (const [club, power, deg] of list) {
    const n = rules(club, power, deg);
    if (n === null) continue;
    shots++; cuts += n;
  }
  assert.ok(shots >= (FULL ? 400 : 35) && cuts >= shots / 6, `${cuts} of ${shots} shots cut`);
});

test('X79: the topped 5 Iron of QA (12%): the camera cuts once to a spot over the edge and stays there until the next aim', () => {
  const { p, shot } = film('5 Iron', 0.12, 0), at = shot.findIndex((f, i) => i && f.pos.distanceTo(shot[i - 1].pos) > 5);
  assert.ok(at > 0 && shot[at].t > 1.2 && shot[at].t < 3, 'the cut');
  for (const f of shot.slice(at)) assert.ok(f.pos.equals(shot[at].pos) && !hidden(p, f), `at ${f.t.toFixed(1)} s`);
  assert.ok(shot[at].pos.y > p.terrain.heightAt(0, -16), 'above the ledge');
});

test('X79: normal shots from the cliff are filmed by the following camera as before, without a cut', () => {
  for (const club of ['5 Iron', '7 Iron', 'Driver']) for (const power of [0.5, 0.75, 1]) for (const deg of [-8, 0, 8]) {
    const { shot } = film(club, power, deg);
    // the camera that follows is always 11 m behind where the ball was a moment ago: it never stands still in flight
    const after = shot.filter(f => f.t > 1.4 && !f.landed);
    after.forEach((f, i) => assert.ok(!i || f.pos.distanceTo(after[i - 1].pos) > 0.001, `${club} ${power} ${deg}°: stands still at ${f.t.toFixed(1)} s`));
  }
});

test('X79: only shots from above a steep edge are looked at, and that is only mountain 6', () => {
  for (const hole of Object.values(HOLES)) {
    const p = createHolePlay(hole, { seed: 1 }), h = p.terrain.heightAt;
    for (const s of [hole.tee, ...Object.values(SCENARIOS).filter(q => q.hole === hole.id).map(q => q.ball)]) if (hole.id !== 'alp-06') assert.equal(edgeTilt(h, s), Infinity, hole.id);
  }
});

test('X79: planOver and its helpers on a plain step: no plan while the ball is in sight, else a spot that sees it', () => {
  const world = { heightAt: (x, z) => (z > -10 ? 0 : z < -12 ? -20 : (z + 10) * 10), obstacles: [] };
  assert.ok(ballInSight(world, { x: 0, y: 3, z: 5 }, { x: 0, y: 0, z: -5 }));
  assert.ok(!ballInSight(world, { x: 0, y: 3, z: 5 }, { x: 0, y: -20, z: -14 }));
  const dt = 1 / 30, dir = { x: 0, z: -1 }, way = z => Array.from({ length: 90 }, () => ({ pos: { x: 0, y: world.heightAt(0, z), z }, phase: 'roll' })), eyes = Array.from({ length: 150 }, () => ({ x: 0, y: 3, z: 5 }));
  const seen = planOver(world, { track: way(-5), dt, eyes, dir });
  assert.ok(seen.more() && seen.plan === null);
  const lost = planOver(world, { track: way(-14), dt, eyes, dir });
  while (!lost.more());
  assert.ok(lost.plan && ballInSight(world, lost.plan.spot, { x: 0, y: -20, z: -14 }), 'a spot that sees it');
  assert.ok(planOver(world, { track: [], dt, eyes: [], dir }).more());
  assert.ok(wayClear(world, { x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: -30 }) && !wayClear(world, { x: 0, y: 5, z: 0 }, { x: 0, y: -15, z: -20 }));
});

// X81: a ball hidden only once it has stopped left planOver with an empty way, it threw, and the game froze
test('X81: a ball that is hidden only where it stops (9 Iron, 20.5 %, 4.6° left): no crash, one cut, and it is seen where it lies', () => {
  const { p, shot } = film('9 Iron', 0.205, -4.6), at = shot.findIndex((f, i) => i && f.pos.distanceTo(shot[i - 1].pos) > 5);
  assert.ok(at > 0, 'the cut');
  for (const f of shot.slice(at)) assert.ok(f.pos.equals(shot[at].pos) && !hidden(p, f), `at ${f.t.toFixed(1)} s`);
});

// X81: a broad sweep on every hole with a tee above a steep edge, weak and normal shots, with and without wind
test('X81: sweep of weak and normal shots, still air and wind: nothing throws and the camera rules hold', () => {
  const clubs = FULL ? ['Driver', '3 Wood', '5 Iron', '7 Iron', '9 Iron', 'S Wedge'] : ['9 Iron'];
  const powers = FULL ? [0.08, 0.12, 0.17, 0.205, 0.3, 0.5, 0.75, 1] : [0.12, 0.205, 0.75];
  const degs = FULL ? [-12, -4.6, 0, 7] : [-4.6, 7];
  const winds = FULL ? [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: -4, z: 0 }, { x: 0, z: 4 }, { x: 0, z: -4 }] : [{ x: 0, z: 0 }, { x: -4, z: 3 }];
  let shots = 0;
  for (const hole of Object.keys(SPOTS)) for (const wind of winds) for (const club of clubs) for (const power of powers) for (const deg of degs)
    if (rules(club, power, deg, { hole, wind }) !== null) shots++;
  assert.ok(shots >= (FULL ? 2800 : 30), `${shots} shots`);
});
