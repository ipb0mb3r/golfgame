// X74: the camera that follows the ball goes over the tall natural pieces (core/flightAvoid.js), filmed with the game's
// own rig (tests/flight-camera.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filmShot, gapTo, seen, PORTRAIT, LANDSCAPE } from './flight-camera.js';
import { tallPieces, planLift } from '../src/core/flightAvoid.js';
import { createHolePlay } from '../src/core/play.js';
import { flightSpot, pickFlightView } from '../src/core/views.js';
import { createRng } from '../src/core/rng.js';
import { CAM } from '../src/core/config.js';
import { HOLES, DEV_HOLES } from '../src/holes/sets.js';
import { DEV_SCENARIOS } from '../src/holes/scenarios.js';

const FULL = !!process.env.FULL;
const play = (id, seed = 5) => { const p = createHolePlay(HOLES[id] ?? DEV_HOLES[id], { seed }); p.reset(); return p; };
// the shot filmed with and without the avoiding, from the same spot
function both(p, spot, club, share, opts = {}) {
  const film = avoid => {
    p.reset({ strokes: 1, wind: { x: 0, z: 0 }, seed: 5, ...spot });
    if (spot.turn !== undefined) p.setAim(spot.turn);
    p.setClub(club);
    return filmShot(p, club, p.lieOf(club).maxPower * share, { ...opts, avoid });
  };
  return [film(true), film(false)];
}
const inPicture = (f, frame) => { const s = seen(f, f.ball, frame); return s.front && Math.abs(s.x) <= 1 && Math.abs(s.y) <= 1; };
const turnRate = (a, b, fps) => Math.acos(Math.min(1, a.dir.x * b.dir.x + a.dir.y * b.dir.y + a.dir.z * b.dir.z)) * 180 / Math.PI * fps;

test('the shot over the rocky peak (QA: alp-02, and the rk-over-crag spot): today the camera flies through it, now it stays outside', () => {
  const cases = [['alp-02', { ball: { x: -20, z: -255 }, aimAt: { x: -17, z: -292 } }], ['dev-rocks', DEV_SCENARIOS['rk-over-crag']]];
  for (const [id, spot] of cases) for (const frame of [PORTRAIT, LANDSCAPE]) {
    const p = play(id), [now, before] = both(p, spot, 6, 1, { frame }); // the S Wedge
    assert.ok(before.some(f => gapTo(p.obstacles, f.pos) < 0), `${id}: without it the camera is inside the peak`);
    assert.ok(now.every(f => gapTo(p.obstacles, f.pos) > 1), `${id}: the camera stays clear`);
    assert.ok(now.every(f => inPicture(f, frame)), `${id}: the ball is always in the picture`);
  }
});

test('many shots at every tall piece: the camera stays out of them, moves and turns gently and keeps the ball; other shots are filmed exactly as before', () => {
  for (const id of ['dev-rocks', 'alp-02', 'mdw-13']) {
    const p = play(id, 1);
    for (const c of p.obstacles.filter(o => tallPieces([o]).length)) {
      let shots = 0, lifted = 0, insideNow = 0, insideBefore = 0, lostNow = 0, lostBefore = 0;
      for (const d of FULL ? [18, 35, 60, 100] : [35, 60]) for (let a = 0; a < 8; a += FULL ? 1 : 2) for (const club of FULL ? [1, 3, 5, 6] : [1, 6]) for (const share of FULL ? [0.6, 1] : [1]) {
        const x = c.x + Math.sin(a * Math.PI / 4) * d, z = c.z + Math.cos(a * Math.PI / 4) * d;
        if (p.surfaces[p.terrain.surfaceAt(x, z)]?.penalty) continue;
        const [now, before] = both(p, { ball: { x, z }, turn: Math.atan2(c.x - x, z - c.z) }, club, share);
        if (!now.length || gapTo(p.obstacles, before[0].pos) < 0.5) continue; // the ball right behind it: X72's cut-away
        shots++;
        const bad = f => gapTo(p.obstacles, f.pos) < 0;
        const [n, b] = [now.filter(bad).length, before.filter(bad).length];
        assert.ok(n <= b, `${id} ${d} ${a} ${club} ${share}: more frames inside than before`);
        insideNow += n; insideBefore += b;
        let moved = false;
        for (let i = 0; i < now.length; i++) {
          const f = now[i], up = f.pos.y - before[i].pos.y;
          assert.ok(up > -1e-9 && Math.hypot(f.pos.x - before[i].pos.x, f.pos.z - before[i].pos.z) < 1e-9, 'only ever higher');
          if (up > 1e-9) moved = true;
          if (!inPicture(f, PORTRAIT)) lostNow++;
          if (!inPicture(before[i], PORTRAIT)) lostBefore++;
          if (!i) continue;
          const rate = Math.abs(up - (now[i - 1].pos.y - before[i - 1].pos.y)) * 60;
          assert.ok(rate <= CAM.avoid.up + 0.5, `${id} ${d} ${a} ${club} ${share}: the lift moves ${rate.toFixed(1)} m/s`);
          if (up > 0.01) assert.ok(turnRate(now[i - 1], f, 60) <= Math.max(turnRate(before[i - 1], before[i], 60), 40) + 90, `${id} ${d} ${a} ${club} ${share}: turns too fast`);
        }
        if (moved) {
          lifted++;
          assert.ok(before.some(f => gapTo(p.obstacles, f.pos) < 8), `${id} ${d} ${a} ${club} ${share}: a camera that came near nothing was changed`);
        }
      }
      assert.ok(shots >= 8 && lifted < shots, `${id}: shots that come near nothing keep today's camera (${lifted} of ${shots} lifted)`);
      assert.ok(insideNow <= insideBefore * 0.2, `${id}: ${insideNow} frames inside, ${insideBefore} before`);
      assert.ok(lostNow <= lostBefore, `${id}: the ball leaves the picture no more than before (${lostNow} / ${lostBefore})`);
    }
  }
});

test('a hole without tall pieces, and a shot that comes near none, get no plan at all', () => {
  assert.deepEqual(tallPieces(play('mdw-01').obstacles), []);
  assert.deepEqual(tallPieces(play('pl-01').obstacles), []);
  const p = play('dev-rocks');
  p.setClub(0); p.setAim(0);
  const start = { x: 0, y: 4, z: 7 };
  assert.ok(p.swing({ power: 1, acc: 0, outcome: 'normal' }));
  assert.equal(planLift(p.terrain.heightAt, tallPieces(p.obstacles), { track: p.flightTrack(CAM.avoid.dt), start, flight: { kind: 'behind', spot: null }, putt: false, dir: p.shotDir }), null);
});

test('play.flightTrack is the way the real ball then flies, and takes nothing from the game\'s random numbers', () => {
  const run = look => {
    const p = play('mdw-13', 9);
    p.reset({ strokes: 1, ball: { x: 0, z: -100 }, seed: 9 }); p.setClub(2);
    p.swing({ power: 0.9, acc: 0.1, outcome: 'normal' });
    const track = look ? p.flightTrack(1 / 60) : null;
    const way = [];
    while (p.ball.moving) { p.advance(1 / 60); way.push({ ...p.ball.pos }); }
    return { track, way };
  };
  const a = run(true), b = run(false);
  assert.deepEqual(a.way, b.way);
  assert.deepEqual(a.track.map(f => f.pos), a.way);
});

test('a standing flight camera is never set inside a tall piece; its hand-over to the following camera stays outside too', () => {
  const p = play('dev-rocks'), crag = p.obstacles.find(c => c.look === 'crag');
  const shot = { putt: false, carry: 120, apex: 20, dir: { x: 0, z: -1 }, from: { x: crag.x, y: 0, z: crag.z + 145 }, land: { x: crag.x, y: 0, z: crag.z + 25 } };
  const world = { heightAt: p.terrain.heightAt, obstacles: p.obstacles };
  const rng = createRng(3);
  for (let i = 0; i < 100; i++) { const f = pickFlightView(world, rng, [], shot); if (f.spot) assert.ok(gapTo(p.obstacles, f.spot) > 0, f.kind); }
  for (const side of [-1, 1]) {
    const s = { ball: { x: -20, z: -90 }, turn: Math.atan2(-10, 100) };
    p.reset({ strokes: 1, wind: { x: 0, z: 0 }, ...s });
    const from = { ...p.ball.pos }, land = { x: crag.x, y: 0, z: crag.z - 20 };
    const at = flightSpot(p.terrain.heightAt, 'side', { from, land, carry: 120, apex: 25, dir: { x: -10 / 100.5, z: -100 / 100.5 } }, side);
    const [now, before] = both(p, s, 2, 1, { view: { kind: 'side', spot: at } });
    const inside = frames => frames.filter(f => gapTo(p.obstacles, f.pos) < 0).length;
    assert.ok(inside(now) <= inside(before), `side ${side}`);
  }
});
