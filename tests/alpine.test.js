// Edelweiss Peaks (Alpine, course designer): the plan's key shots as scripted shots (no wind, straight unless said).
// Plan: docs/COURSE_PLAN_ALPINE.md; par / length / difficulty: src/holes/alpine/plan.js (tests/course-plan.test.js).
// — Agent: course-designer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLES } from '../src/holes/sets.js';
import ALPINE from '../src/holes/alpine/index.js';
import { shot, startAt } from './course-shots.js';
import { blobR } from '../src/holes/kit/geom.js';

test('Edelweiss Peaks: the default first shot stays out of trouble, and the safe line makes par or better', () => {
  for (const h of ALPINE.holes) {
    const e = shot(startAt(h));
    assert.notEqual(e.ev, 'penalty', h.id);
    assert.ok(['fairway', 'green', 'fringe'].includes(e.surface), `${h.id}: the default tee shot ends on ${e.surface}`);
    const p = startAt(h);
    for (let k = 0; k < 8 && !p.finished; k++) shot(p);
    assert.ok(p.finished && p.finished.strokes <= h.par, `${h.id}: ${p.finished?.strokes} strokes on a par ${h.par}`);
  }
});

test('alp-01: a big drop from the tee; the creek-side Driver reaches the bend, straight on runs through, a hook is dry', () => {
  const h = HOLES['alp-01'];
  assert.ok(h.heightAt(0, 0) - h.heightAt(-4, -240) > 18, 'the tee sits about 20 m above the landing zone');
  const safe = shot(startAt(h));
  const brave = shot(startAt(h), { at: { x: -32, z: -322 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < 60 && safe.toCup > 150, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m from the cup`);
  const straight = shot(startAt(h), { at: { x: 0, z: -300 }, club: 'driver', power: 1 });
  assert.ok(!['fairway', 'green'].includes(straight.surface) && straight.ev !== 'penalty', `straight on: ${straight.surface}`);
  // a hook toward the creek: the rough by the spruce, never a penalty
  assert.notEqual(shot(startAt(h), { at: { x: -45, z: -250 }, club: 'driver', power: 1 }).ev, 'penalty');
  // the creek runs on the left of the whole hole and the green's left
  assert.equal(h.surfaceAt(-55, -150), 'water');
  assert.equal(h.surfaceAt(-86, -372), 'water');
});

test('L26: the course\'s first tee gets feather flags (owner, 2026-12-15), beside or behind the tee, never ahead of it', () => {
  const h = ALPINE.holes[0], flags = h.scenery.eventProps.filter(p => p.id === 'featherFlag');
  assert.ok(flags.length >= 3, `${h.id}: ${flags.length} flags at the tee`);
  for (const f of flags) assert.ok(Math.hypot(f.x - h.tee.x, f.z - h.tee.z) < 15 && f.z > h.tee.z - 5, `${h.id}: a flag at (${f.x}, ${f.z})`);
});

test('alp-02: uphill along a side slope; the creek-side drive is dry but near trouble; the safe side approaches over the bunker', () => {
  const h = HOLES['alp-02'];
  assert.ok(h.heightAt(-8, -356) - h.heightAt(0, 0) > 12, 'the green sits well above the tee');
  assert.ok(h.heightAt(-25, -200) - h.heightAt(25, -200) > 2, 'the ground falls from left to right');
  const brave = shot(startAt(h), { at: { x: 22, z: -250 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.notEqual(shot(startAt(h), { at: { x: 55, z: -230 }, club: 'driver', power: 1 }).ev, 'penalty', 'a push toward the creek stays in the rough');
  // the bunker sits on the line from the safe left side into the back-left cup
  let sand = false;
  for (let t = 0; t <= 1; t += 0.02) if (h.surfaceAt(-10, -216 + (-361 + 216) * t) === 'sand') sand = true;
  assert.ok(sand, 'the line in from the high left crosses the front-left bunker');
  assert.equal(h.surfaceAt(58, -200), 'water');
});

test('alp-03: the creek crosses the hole diagonally; at the flag holds, short of it can find the water, the bail-out is dry', () => {
  const h = HOLES['alp-03'];
  assert.equal(h.surfaceAt(4, -110), 'water', 'the creek crosses the line from the tee');
  assert.equal(shot(startAt(h), { at: h.cup, power: 'pin' }).surface, 'green');
  assert.equal(shot(startAt(h), { at: h.cup, power: 'pin', pk: 0.95 }).ev, 'penalty', 'a little short of the flag rolls back into the creek');
  const bail = shot(startAt(h), { at: { x: -20, z: -136 }, power: 'pin' });
  assert.equal(bail.surface, 'fairway');
  assert.notEqual(shot(startAt(h), { at: { x: -8, z: -166 }, power: 'pin', pk: 0.85 }).ev, 'penalty', 'short on the left side stays dry');
});

test('alp-04: the creek crosses at the lay-up zone; the default lays up short of it; a big drive and a 3 Wood reach in two', () => {
  const h = HOLES['alp-04'];
  assert.equal(h.surfaceAt(0, -392), 'water', 'the creek crosses the valley');
  const p = startAt(h);
  shot(p);
  const lay = shot(p);
  assert.equal(lay.surface, 'fairway');
  assert.ok(lay.z > -380, `the default second shot lays up short of the creek (z ${lay.z.toFixed(0)})`);
  const q = startAt(h);
  assert.equal(shot(q, { at: { x: 4, z: -300 }, club: 'driver', power: 1 }).surface, 'fairway');
  const two = shot(q, { at: h.cup, club: '3w', power: 1 });
  assert.ok(two.ev !== 'penalty' && two.toCup < 40, `the second reaches the green's front: ${two.surface}, ${two.toCup.toFixed(0)} m`);
  assert.equal(h.surfaceAt(-12, -508), 'water', 'the glacier pond on the green\'s left');
});

test('alp-05: a dogleg right up a hill; the corner cut is a narrow window (owner), short of it is sand or deep rough', () => {
  const h = HOLES['alp-05'];
  assert.ok(h.heightAt(90, -305) - h.heightAt(0, 0) > 8, 'the green is on a hilltop');
  const safe = shot(startAt(h));
  assert.equal(safe.surface, 'fairway');
  const brave = shot(startAt(h), { at: { x: 45, z: -240 }, club: 'driver', power: 1 });
  assert.equal(brave.surface, 'fairway');
  assert.ok(brave.toCup < 105 && safe.toCup > 130, `brave ${brave.toCup.toFixed(0)} m, safe ${safe.toCup.toFixed(0)} m`);
  // possible, not easy (owner, 2026-12-16): a little less, or a little right, misses the fairway
  assert.notEqual(shot(startAt(h), { at: { x: 45, z: -240 }, club: 'driver', power: 0.95 }).surface, 'fairway');
  assert.notEqual(shot(startAt(h), { at: { x: 62, z: -240 }, club: 'driver', power: 1 }).surface, 'fairway');
  const short = shot(startAt(h), { at: { x: 45, z: -240 }, club: 'driver', power: 0.8 });
  assert.ok(['rough', 'deepRough'].includes(short.surface) && short.ev !== 'penalty', `well short: ${short.surface}`);
  assert.notEqual(shot(startAt(h), { at: { x: 0, z: -260 }, club: 'driver', power: 1 }).ev, 'penalty');
  for (const [x, z] of [[62, -146], [32, -94], [108, -268]]) assert.equal(h.surfaceAt(x, z), 'rock', `a rock at (${x}, ${z})`);
});

// L19 (owner, 2026-11-24, again 2026-12-17 on Edelweiss 5: "one of the bunkers overlaps the green, make sure they do
// not overlap"): no bunker touches the putting surface; Alpine keeps at least 2 m between them, so the fringe stays whole
test('Edelweiss Peaks: no bunker overlaps a green (L19); at least 2 m of fringe or rough between them', () => {
  for (const h of ALPINE.holes) {
    const G = h.features.green;
    h.features.bunkers.forEach((b, i) => {
      const R = Math.max(b.rx, b.rz) + 10;
      for (let x = b.cx - R; x <= b.cx + R; x += 0.5) for (let z = b.cz - R; z <= b.cz + R; z += 0.5) {
        if (blobR(x, z, b) >= 1) continue;
        for (let a = 0; a < 6.28; a += 0.4) assert.ok(blobR(x + 2 * Math.cos(a), z + 2 * Math.sin(a), G) >= 1 && blobR(x, z, G) >= 1, `${h.id} bunker ${i} comes within 2 m of the green near (${x}, ${z})`);
      }
    });
  }
});
