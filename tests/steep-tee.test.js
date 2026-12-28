// MP4: the cameras above a steep edge (DESIGN §4 "Camera"), on the dev holes with a 19 m and a 25 m drop right in front of
// the tee (src/holes/dev/dev-steep-tee.js): the aiming view looks out over the edge, the flyover keeps its limits, the
// flight camera stays out of the rock and the ground and keeps the falling ball in the picture. No other real hole's view moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aimView, ballOnScreen, edgeTilt, flyoverPath, flyoverRoute, landingView, lineClear, project } from '../src/core/views.js';
import { CAM } from '../src/core/config.js';
import { createHolePlay } from '../src/core/play.js';
import { DEV_HOLES, HOLES, readyHole } from '../src/holes/sets.js';
import { DEV_SCENARIOS, SCENARIOS } from '../src/holes/scenarios.js';
import { DEV_STEEP_TEE_ID, DEV_STEEP_TEE_25_ID } from '../src/holes/dev/dev-steep-tee.js';
import { dirFromAim } from '../src/core/vec.js';
import { validateHole } from '../src/core/validate.js';
import { filmShot, gapTo, seen } from './flight-camera.js';
import { FULL, sampledHole } from './helpers.js';

const STEEP = [DEV_STEEP_TEE_ID, DEV_STEEP_TEE_25_ID];
const REAL = ['alp-06']; // MP4b: the real holes whose tee stands above a steep edge
const holeOf = id => DEV_HOLES[id] ?? HOLES[id];
// The free band as the game measured it on this hole (window.__golf.camFrame)
const FRAMES = {
  phone: { aspect: 390 / 844, fov: 55, top: 0.125, bottom: 0.815, clear: 0.758 },
  landscape: { aspect: 844 / 390, fov: 55, top: 0, bottom: 0.636 },
  desktop: { aspect: 1280 / 720, fov: 55, top: 0, bottom: 0.783 },
};
const pitch = v => Math.atan2(v.pos.y - v.look.y, Math.hypot(v.look.x - v.pos.x, v.look.z - v.pos.z)) * 180 / Math.PI;
const playOf = id => { const p = createHolePlay(readyHole(holeOf(id)), { seed: 5 }); p.reset(); return p; };
const fullClubs = p => p.bag.map((c, i) => i).filter(i => !p.bag[i].putter);
const spot = (p, id) => { p.reset({ id, ...DEV_SCENARIOS[id] }); return p; };

test('MP4: on the steep tee every club shows the ball, the aim mark, the green and the sky, on a phone, in landscape and on a desktop', () => {
  for (const id of [...STEEP, ...REAL]) {
    const p = playOf(id), h = p.terrain.heightAt, ball = p.ball.pos;
    validateHole(readyHole(holeOf(id)));
    for (const c of fullClubs(p)) for (const at of [p.cup, { x: -10, z: -165 }]) { // at the flag, and a lay-up on the apron
      p.setClub(c); p.aim = Math.atan2(at.x - ball.x, -(at.z - ball.z));
      const dir = dirFromAim(p.aim), mark = p.aimMarks();
      assert.ok(Math.abs(dir.x * (at.z - ball.z) - dir.z * (at.x - ball.x)) < 1e-6, 'aimed there');
      for (const [name, f] of Object.entries(FRAMES)) {
        const v = aimView(h, { ball, dir }, f), why = `${id} ${p.club.name} ${name}`;
        const b = ballOnScreen(v, ball, f);
        assert.ok(b.y + b.r <= (f.clear ?? f.bottom) + 1e-9 && b.y > 0.5, `${why}: the ball at ${b.y.toFixed(2)}`);
        const m = project(v, mark, f), g = project(v, { ...p.cup, y: h(p.cup.x, p.cup.z) }, f);
        for (const [what, s] of [['mark', m], ['green', g]]) assert.ok(s.front && Math.abs(s.x) < 1 && (1 - s.y) / 2 > f.top && (1 - s.y) / 2 < b.y, `${why}: the ${what} at ${s.x.toFixed(2)}, ${s.y.toFixed(2)}`);
        const sky = (1 - project(v, { x: v.pos.x + dir.x * 1e5, y: v.pos.y, z: v.pos.z + dir.z * 1e5 }, f).y) / 2;
        assert.ok(sky > 0.2 && sky < 0.5, `${why}: the horizon at ${sky.toFixed(2)} of the height`);
        assert.ok(lineClear(h, v.pos, { ...p.cup, y: h(p.cup.x, p.cup.z) + 0.3 }), `${why}: the edge doesn't hide the green`);
      }
    }
  }
});

test('MP4: turning all the way round, and walking up to the edge, the view never jumps', () => {
  for (const id of STEEP) {
    const p = playOf(id), h = p.terrain.heightAt;
    for (const [name, f] of Object.entries(FRAMES)) {
      let last = null, most = 0;
      for (let a = 0; a <= 720; a++) {
        const v = pitch(aimView(h, { ball: p.ball.pos, dir: dirFromAim(a / 720 * 2 * Math.PI) }, f));
        if (last !== null) most = Math.max(most, Math.abs(v - last));
        last = v;
      }
      assert.ok(most < 0.6, `${id} ${name}: ${most.toFixed(2)}° for half a degree of turn`);
      last = null; most = 0;
      for (let z = 0; z >= -14; z -= 0.1) {
        const v = pitch(aimView(h, { ball: { x: 0, y: h(0, z), z }, dir: { x: 0, z: -1 } }, f));
        if (last !== null) most = Math.max(most, Math.abs(v - last));
        last = v;
      }
      assert.ok(most < 1.5, `${id} ${name}: ${most.toFixed(2)}° for 10 cm`);
    }
  }
});

test('MP4: from the edge, the foot and the face the ball is in the picture and the camera over the ground; 🔍 Landing sees the mark', () => {
  for (const [id, pre] of [[STEEP[0], 'st'], [STEEP[1], 'st25']]) {
    const p = playOf(id), h = p.terrain.heightAt;
    const check = (why, ball, turn) => {
      const dir = dirFromAim(p.aim + turn);
      for (const [name, f] of Object.entries(FRAMES)) {
        const v = aimView(h, { ball, dir }, f), b = ballOnScreen(v, ball, f);
        assert.ok(b.front && b.y > 0 && b.y + b.r <= (f.clear ?? f.bottom) + 1e-9, `${why} ${name}: the ball at ${b.y.toFixed(2)}`);
        assert.ok(v.pos.y >= h(v.pos.x, v.pos.z) + 1, `${why} ${name}: the camera in the ground`);
      }
    };
    for (const s of ['tee', 'edge', 'foot-up', 'foot-green']) {
      spot(p, `${pre}-${s}`);
      for (const turn of [0, -1, 1, Math.PI]) check(`${pre}-${s}`, { ...p.ball.pos }, turn);
      for (const c of fullClubs(p)) {
        p.setClub(c);
        const mark = p.aimMarks(), dir = dirFromAim(p.aim), f = FRAMES.phone, v = landingView(h, { ball: p.ball.pos, dir, mark }, f), m = project(v, mark, f);
        assert.ok(m.front && Math.abs(m.y) < 1 && lineClear(h, v.pos, { ...mark, y: mark.y + 0.3 }), `${pre}-${s} ${p.club.name}: the landing view`);
      }
    }
    for (let z = -12; z >= -36; z -= 3) for (const turn of [0, 1.5, Math.PI]) check(`${id} on the face at ${z}`, { x: 4, y: h(4, z), z }, turn);
  }
});

test('MP4: the flyover over a steep edge keeps its limits (9 m/s up or down) and still ends above the green', () => {
  const dt = 1 / 30;
  for (const id of [...STEEP, ...REAL]) {
    const p = playOf(id), h = p.terrain.heightAt, path = flyoverPath(h, flyoverRoute(p.hole ?? holeOf(id), p.target));
    let fall = 0, turn = 0;
    const dir = v => { const d = { x: v.look.x - v.pos.x, y: v.look.y - v.pos.y, z: v.look.z - v.pos.z }, l = Math.hypot(d.x, d.y, d.z); return [d.x / l, d.y / l, d.z / l]; };
    for (let t = 0; t + dt < path.travel; t += dt) {
      const a = path.at(t), b = path.at(t + dt), u = dir(a), w = dir(b);
      fall = Math.max(fall, Math.abs(b.pos.y - a.pos.y) / dt);
      turn = Math.max(turn, Math.acos(Math.min(1, u[0] * w[0] + u[1] * w[1] + u[2] * w[2])) * 180 / Math.PI / dt);
      assert.ok(b.pos.y > h(b.pos.x, b.pos.z) + CAM.flyover.minClear - 0.5, `${id}: ${(b.pos.y - h(b.pos.x, b.pos.z)).toFixed(1)} m over the ground`);
      assert.ok(gapTo(p.obstacles, b.pos) > 2, `${id}: clear of the rocks`);
    }
    assert.ok(fall <= CAM.flyover.vertical, `${id}: ${fall.toFixed(2)} m/s`);
    assert.ok(turn <= 60, `${id}: the look turns ${turn.toFixed(0)}°/s`);
    const end = path.at(path.travel), over = end.pos.y - end.look.y;
    assert.ok(over > 14 && over < 22 && path.travel < 7, `${id}: ends ${over.toFixed(1)} m over the cup after ${path.travel.toFixed(1)} s`);
  }
});

test('MP4: the flight camera leaves the tee and drops down the face: never in the rock or the ground, the falling ball stays in the picture, back to the aim view', () => {
  const powers = FULL ? [0.05, 0.12, 0.3, 0.6, 0.8, 1] : [0.12, 0.6, 1];
  let shots = 0, lost = 0;
  for (const [id, pre] of [[STEEP[0], 'st'], [STEEP[1], 'st25']]) for (const s of ['tee', 'edge', 'foot-green']) {
    const p = playOf(id), h = p.terrain.heightAt;
    for (const c of fullClubs(p)) for (const power of powers) for (const turn of [0, -0.5, 0.5]) {
      spot(p, `${pre}-${s}`); p.setClub(c); p.aim += turn;
      const fr = filmShot(p, c, power, { fps: 30, back: true, frame: FRAMES.phone }), why = `${pre}-${s} ${p.bag[c]?.name} ${power} ${turn}`;
      if (!fr.length) continue;
      shots++;
      let off = 0, run = 0, cuts = 0;
      fr.forEach((f, i) => {
        assert.ok(gapTo(p.obstacles, f.pos) > 0 || f.back, `${why}: in the rock at ${f.t?.toFixed(1)} s`);
        assert.ok(f.pos.y - h(f.pos.x, f.pos.z) > 0.4, `${why}: in the ground at ${f.t?.toFixed(1)} s`);
        if (f.back) return;
        const q = seen(f, f.ball, FRAMES.phone);
        run = q.front && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 ? 0 : run + 1; off = Math.max(off, run);
        // X79: a ball the ground would hide is filmed from a standing spot, reached with one cut
        if (i && f.pos.distanceTo(fr[i - 1].pos) > 1 && fr[i + 1]?.pos.equals(f.pos)) { cuts++; return; }
        if (i) { const g = fr[i - 1].dir, w = Math.acos(Math.min(1, f.dir.x * g.x + f.dir.y * g.y + f.dir.z * g.z)) * 180 / Math.PI * 30; assert.ok(w < 190, `${why}: turns ${w.toFixed(0)}°/s at ${f.t.toFixed(1)} s`); }
      });
      assert.ok(cuts <= 1, `${why}: ${cuts} cuts`);
      if (off > 3) lost++; // a ball that comes back off the rock, past the camera
    }
  }
  assert.ok(shots > 300 * (FULL ? 1.5 : 0.8) && lost <= shots * 0.02, `${lost} of ${shots} shots lose the ball`);
});

test('MP4: from every tee, test spot and place in play of the real holes the aiming view is as before, except at the edge of alp-06 (MP4b)', () => {
  // the view of before MP4, written out once
  const before = (h, ball, dir) => { const c = CAM.aim, x = ball.x - dir.x * c.back, z = ball.z - dir.z * c.back, lx = ball.x + dir.x * c.ahead, lz = ball.z + dir.z * c.ahead;
    return { pos: { x, y: Math.max(h(ball.x, ball.z) + c.up, h(x, z) + c.clear), z }, look: { x: lx, y: h(lx, lz), z: lz } }; };
  let n = 0, edge = 0;
  for (const hole of Object.values(HOLES).filter(q => sampledHole(q.id))) {
    const p = createHolePlay(hole, { seed: 1 }), h = p.terrain.heightAt, m = hole.map;
    const check = (x, z) => { if (REAL.includes(hole.id) && edgeTilt(h, { x, z }) !== Infinity) { edge++; return; } for (let a = 0; a < 12; a++) { const ball = { x, y: h(x, z), z }, dir = dirFromAim(a * Math.PI / 6); assert.deepEqual(aimView(h, { ball, dir }), before(h, ball, dir), `${hole.id} (${x}, ${z})`); n++; } };
    check(hole.tee.x, hole.tee.z);
    for (const s of Object.values(SCENARIOS)) if (s.hole === hole.id) check(s.ball.x, s.ball.z);
    for (let x = m.x0; x <= m.x1; x += 12) for (let z = m.z0; z <= m.z1; z += 12) if (!p.surfaces[p.terrain.surfaceAt(x, z)]?.penalty) check(x, z);
  }
  assert.ok(n > 10000, `${n} views`);
  if (sampledHole('alp-06')) assert.ok(edge > 0, 'the tee of alp-06 stands above a steep edge');
  assert.equal(edgeTilt(() => 0, { x: 0, z: 0 }), Infinity);
});
