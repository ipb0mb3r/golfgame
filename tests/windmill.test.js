// AP7j: the windmill's turning sails (DESIGN §8b "Big props", docs/art/big-props/SPEC.md §9).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES, TUNE } from '../src/core/config.js';
import { bigPropShape } from '../src/core/bigPropShapes.js';
import { WINDMILL_HUB, aboutHub, windmillStart, windmillAngle, turnSeconds } from '../src/core/windmills.js';

const TAU = Math.PI * 2;
// a part's vertices turned by `a` rad about +z through the origin (what the instance matrix does)
const turned = (part, a) => {
  const c = Math.cos(a), s = Math.sin(a), out = [];
  for (let i = 0; i < part.positions.length; i += 3) { const x = part.positions[i], y = part.positions[i + 1]; out.push(x * c - y * s, x * s + y * c, part.positions[i + 2]); }
  return out;
};

test('WINDMILL_TURN: seconds per turn, default 14, range 4-30, 0 = still', () => {
  assert.equal(TUNABLES.WINDMILL_TURN.def, 14); assert.equal(TUNE.WINDMILL_TURN, 14);
  assert.equal(TUNABLES.WINDMILL_TURN.max, 30);
  assert.equal(turnSeconds(0), null); assert.equal(turnSeconds(9), 9);
  assert.equal(turnSeconds(2), 4); assert.equal(turnSeconds(99), 30);
});

test('the sails part about the hub: still 328 triangles in all, nothing lost', () => {
  const sh = bigPropShape('windmill');
  assert.equal(sh.tris, 328);
  const sails = sh.parts.sails, about = aboutHub(sails);
  assert.equal(about.positions.length, sails.positions.length);
  assert.deepEqual(about.indices, sails.indices);
  const r = [];
  for (let i = 0; i < about.positions.length; i += 3) r.push(Math.hypot(about.positions[i], about.positions[i + 1]));
  assert.ok(Math.min(...r) < 1e-9, 'the hub centre line is the z axis');
});

test('a turn keeps every sails vertex at its distance from the hub axis and its z', () => {
  const about = aboutHub(bigPropShape('windmill').parts.sails);
  for (const a of [0.3, -1.7, 4, 123.4]) {
    const t = turned(about, a);
    for (let i = 0; i < t.length; i += 3) {
      assert.ok(Math.abs(Math.hypot(t[i], t[i + 1]) - Math.hypot(about.positions[i], about.positions[i + 1])) < 1e-9);
      assert.equal(t[i + 2], about.positions[i + 2]);
    }
  }
});

test('the tower, cap and gallery (the body part) are not touched', () => {
  const before = JSON.stringify(bigPropShape('windmill').parts.body.positions);
  aboutHub(bigPropShape('windmill').parts.sails); windmillAngle(5, 1, 9);
  assert.equal(JSON.stringify(bigPropShape('windmill').parts.body.positions), before);
  assert.deepEqual([...WINDMILL_HUB], [0, 10.7, 2.0]);
});

test('steady and clockwise from the front: one turn per WINDMILL_TURN s, no easing', () => {
  const a0 = windmillAngle(0, 1, 9), a1 = windmillAngle(1, 1, 9), a2 = windmillAngle(5, 1, 9);
  assert.ok(a1 < a0, 'clockwise seen from +z is a negative turn about +z');
  assert.ok(Math.abs((a0 - a1) - TAU / 9) < 1e-12);
  assert.ok(Math.abs((a0 - a2) - 5 * TAU / 9) < 1e-12);
  assert.ok(Math.abs((windmillAngle(0, 1, 9) - windmillAngle(9, 1, 9)) - TAU) < 1e-12);
  assert.ok(Math.abs((windmillAngle(0, 1, 6) - windmillAngle(6, 1, 6)) - TAU) < 1e-12);
});

test('0 = still: the same angle at every time', () => {
  assert.equal(windmillAngle(0, 2, 0), windmillAngle(100, 2, 0));
});

test('two windmills start at different angles (by index and by position), the same one always the same', () => {
  const a = { x: -28, z: -318 }, b = { x: 32, z: -330 };
  assert.notEqual(windmillStart(0, a), windmillStart(1, b));
  assert.notEqual(windmillStart(0, a), windmillStart(1, a));
  assert.notEqual(windmillStart(0, a), windmillStart(0, b));
  assert.equal(windmillStart(0, a), windmillStart(0, a));
  for (const s of [windmillStart(0, a), windmillStart(1, b), windmillStart(3, { x: 10, z: -450 })]) assert.ok(s >= 0 && s < TAU);
  assert.ok(Math.abs(windmillAngle(3, windmillStart(0, a), 9) - windmillAngle(3, windmillStart(1, b), 9)) > 1e-3);
});
