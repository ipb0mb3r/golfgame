import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMeter, pressMeter, tickMeter, resolveShot, accuracyError, shotLabel } from '../src/core/swing.js';
import { CLUBS } from '../src/core/clubs.js';
import { TUNE, METER_MIN, G, setTunable } from '../src/core/config.js';
import { resetAllTunables } from '../src/core/tune.js';

const { SWEET, CURVE_SHAPE } = TUNE; // the defaults (read once, at import)

const base = { club: CLUBS['7i'], power: 0.8, acc: 0, aim: 0.1, puttMax: 10, greenDecel: 1.1 };

test('same inputs always give the same launch', () => {
  assert.deepEqual(resolveShot({ ...base, acc: 0.07 }), resolveShot({ ...base, acc: 0.07 }));
  assert.deepEqual(resolveShot({ ...base, club: CLUBS.putter }), resolveShot({ ...base, club: CLUBS.putter }));
});

test('early and late timings curve in opposite directions (hook left, slice right)', () => {
  const aim = 0; // facing −z, so +x is right
  const hook = resolveShot({ ...base, aim, acc: 0.15 }), slice = resolveShot({ ...base, aim, acc: -0.15 });
  assert.ok(hook.curve.x < 0, 'hook curves left');
  assert.ok(slice.curve.x > 0, 'slice curves right');
  assert.ok(Math.abs(hook.curve.x + slice.curve.x) < 1e-12, 'same size for the same error');
  assert.equal(hook.label, 'Hook!'); assert.equal(slice.label, 'Slice!');
});

test('inside the sweet spot the shot is straight', () => {
  assert.equal(accuracyError(SWEET), 0);
  assert.equal(accuracyError(-SWEET), 0);
  assert.ok(resolveShot({ ...base, acc: SWEET * 0.9 }).curve.x === 0);
  assert.equal(shotLabel(1, 0), 'Perfect!');
  assert.equal(shotLabel(0.5, 0), 'Nice shot!');
});

test('power 0 and power 1 are handled without errors', () => {
  for (const club of Object.values(CLUBS)) for (const power of [0, 1]) {
    const s = resolveShot({ ...base, club, power });
    for (const v of [s.vel.x, s.vel.y, s.vel.z, s.curve.x, s.curve.z]) assert.ok(Number.isFinite(v), `${club.id} power ${power}`);
    assert.ok(Math.hypot(s.vel.x, s.vel.z) > 0, 'power 0 still moves the ball a little');
  }
});

test('a full straight shot carries the club distance on flat ground', () => {
  const s = resolveShot({ ...base, power: 1, aim: 0 });
  const t = 2 * s.vel.y / G;
  assert.ok(Math.abs(-s.vel.z * t - CLUBS['7i'].carry) < 1e-9);
});

test('a putt starts at v0 = √(2·decel·D)', () => {
  const s = resolveShot({ ...base, club: CLUBS.putter, power: 0.5, aim: 0 });
  assert.equal(s.kind, 'putt');
  assert.ok(Math.abs(Math.hypot(s.vel.x, s.vel.z) - Math.sqrt(2 * 1.1 * 5)) < 1e-12);
});

// The meter tests below read times as meter values, so they run at METER_SPEED 1 (default 1.15, S17)
const atSpeed1 = fn => () => { setTunable('METER_SPEED', 1); try { fn(); } finally { resetAllTunables(); } };

test('meter: three clicks give power then accuracy', atSpeed1(() => {
  const m = createMeter();
  assert.equal(pressMeter(m), null); assert.equal(m.phase, 'power');
  tickMeter(m, 0.6);
  // SW1: the marker runs on to the top (a click there does nothing), then turns back for accuracy
  assert.equal(pressMeter(m), null); assert.equal(m.phase, 'runon'); assert.ok(Math.abs(m.power - 0.6) < 1e-12);
  tickMeter(m, 0.3); assert.equal(m.phase, 'runon'); assert.ok(Math.abs(m.value - 0.9) < 1e-12);
  assert.equal(pressMeter(m), null); assert.equal(m.phase, 'runon', 'a run-on click does nothing');
  tickMeter(m, 0.2); assert.equal(m.phase, 'accuracy'); assert.equal(m.event, 'turn'); assert.ok(Math.abs(m.value - 0.9) < 1e-12);
  tickMeter(m, 0.85);
  const shot = pressMeter(m);
  assert.ok(Math.abs(shot.power - 0.6) < 1e-12);
  assert.ok(Math.abs(shot.acc - 0.05) < 1e-12);
}));

test('meter: METER_RUN_ON 0 turns back at the power click (before SW1)', atSpeed1(() => {
  setTunable('METER_RUN_ON', 0);
  const m = createMeter();
  pressMeter(m); tickMeter(m, 0.6);
  assert.equal(pressMeter(m), null); assert.equal(m.phase, 'accuracy');
  tickMeter(m, 0.55);
  const shot = pressMeter(m);
  assert.ok(Math.abs(shot.power - 0.6) < 1e-12);
  assert.ok(Math.abs(shot.acc - 0.05) < 1e-12);
}));

test('meter: the marker moves METER_SPEED units per second (S17: 1.15)', () => {
  const m = createMeter();
  pressMeter(m); tickMeter(m, 0.5);
  assert.ok(Math.abs(m.value - 0.575) < 1e-12);
});

test('meter: reaching the top starts the grace window (S8), a click there locks power at 1', atSpeed1(() => {
  const m = createMeter();
  pressMeter(m);
  tickMeter(m, 1.05);
  assert.equal(m.phase, 'grace'); assert.equal(m.event, 'max');
  assert.equal(pressMeter(m), null);
  assert.equal(m.phase, 'accuracy'); assert.equal(m.power, 1);
  let shot = null;
  for (let i = 0; i < 100 && !shot; i++) shot = tickMeter(m, 0.05);
  assert.deepEqual(shot, { power: 1, acc: METER_MIN, outcome: 'shank' });
}));

test('S10/S17: the sweet spot is ±SWEET and CURVE_SHAPE sets how a miss grows', () => {
  assert.equal(SWEET, 0.045, 'S17 designer tuning (was 0.05 after S10)');
  assert.equal(accuracyError(0.044), 0);
  assert.ok(accuracyError(0.046) > 0);
  assert.equal(CURVE_SHAPE, 1, 'S17: linear by default again, near-misses hurt (was 2 after PR #12)');
  try {
    assert.equal(accuracyError(0.08), 0.08, 'shape 1 = linear, error = acc');
    setTunable('CURVE_SHAPE', 2);
    assert.ok(Math.abs(accuracyError(0.08) - 0.2 * (0.08 / 0.2) ** 2) < 1e-12, 'quadratic');
    assert.ok(accuracyError(0.08) < 0.08, 'small misses curve gently');
    assert.ok(Math.abs(accuracyError(-0.2) + 0.2) < 1e-12, 'same error as linear at the end of the meter');
    assert.ok(accuracyError(-0.1) < 0 && accuracyError(0.1) > 0, 'signs kept');
  } finally { resetAllTunables(); }
});
