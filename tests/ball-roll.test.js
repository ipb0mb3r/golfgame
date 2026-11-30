// X53: the rolling maths (looks only)
import test from 'node:test';
import assert from 'node:assert/strict';
import { rollStep, decayRate, backspinRate, groundBlend } from '../src/game/ballRoll.js';
import { TUNE, TUNABLES, BALL_R } from '../src/core/config.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test('X53: rolling turns by distance / radius about up x direction', () => {
  const r = rollStep({ x: 0, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }, BALL_R);
  near(r.angle, 0.3 / BALL_R);
  near(r.axis.x, 0); near(r.axis.y, 0); near(r.axis.z, -1); // up (0,1,0) x +x = -z
  const f = rollStep({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -2 }, 1);
  near(f.angle, 2); near(f.axis.x, -1); near(f.axis.z, 0); // toward -z: about -x
});

test('X53: the axis is a horizontal unit vector, the slope counts in the distance', () => {
  const r = rollStep({ x: 1, y: 0, z: 1 }, { x: 4, y: 4, z: 5 }, 0.5);
  near(Math.hypot(r.axis.x, r.axis.y, r.axis.z), 1); near(r.axis.y, 0);
  near(r.angle, Math.hypot(3, 4, 4) / 0.5);
});

test('X53: no move or a jump gives no roll; the spin decays', () => {
  assert.equal(rollStep({ x: 1, y: 0, z: 1 }, { x: 1, y: 2, z: 1 }, 0.09), null);
  assert.equal(rollStep({ x: 0, y: 0, z: 0 }, { x: 30, y: 0, z: 0 }, 0.09, 4), null);
  near(decayRate(10, 0, 0.8), 10); near(decayRate(10, 1, 0), 10);
  assert.ok(decayRate(10, 1, 0.8) < 10 && decayRate(10, 1, 0.8) > 0);
});

test('X53: BALL_LOOK is a tunable 0..3', () => {
  assert.ok(TUNABLES.BALL_LOOK.min === 0 && TUNABLES.BALL_LOOK.max === 3);
  assert.ok(Number.isInteger(TUNE.BALL_LOOK));
});

test('X53c: backspin grows with loft and power, turns against the roll, 0 = off', () => {
  const sw = backspinRate(4, 46, 46), dr = backspinRate(4, 12, 46), pw = backspinRate(4, 46, 46, 0, 0.5);
  near(sw, -4 * 2 * Math.PI); // S Wedge, full power: BALL_AIR_SPIN rev/s, negative = against a forward roll
  assert.ok(Math.abs(dr) < Math.abs(sw) && dr < 0, 'Driver spins less than the wedge');
  near(pw, sw / 2); // power 0 keeps powerMin of it
  assert.equal(backspinRate(0, 46, 46), 0); assert.equal(backspinRate(4, 0, 46), 0); // off / putter
});

test('X53c: the landing blend runs 0..1 over its duration', () => {
  near(groundBlend(0, 0.15), 0); near(groundBlend(0.075, 0.15), 0.5); near(groundBlend(1, 0.15), 1); near(groundBlend(0, 0), 1);
  assert.ok(TUNABLES.BALL_AIR_SPIN && TUNE.BALL_AIR_SPIN === TUNABLES.BALL_AIR_SPIN.def);
});
