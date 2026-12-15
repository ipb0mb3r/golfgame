// Edelweiss Peaks (Alpine, course designer): the plan's key shots as scripted shots (no wind, straight unless said).
// Plan: docs/COURSE_PLAN_ALPINE.md; par / length / difficulty: src/holes/alpine/plan.js (tests/course-plan.test.js).
// — Agent: course-designer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLES } from '../src/holes/sets.js';
import ALPINE from '../src/holes/alpine/index.js';
import { shot, startAt } from './course-shots.js';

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
