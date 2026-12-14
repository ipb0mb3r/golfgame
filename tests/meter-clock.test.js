// S16 (Gate A C3): the meter reads the real click time, not the last frame. The same click times
// give the same swing at any frame rate. Plus the missed-click constants the PM asked to pin
// (PR #24): POWER_GRACE, the grace edge (<=) and MISSED_POWER_FRACTION.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { scriptedSwing } from './helpers.js';
import { createMeter, pressMeterAt, tickMeterTo, tickMeter, pressMeter } from '../src/core/swing.js';
import { TUNABLES, TUNE, MAX_METER_DT, METER_MIN } from '../src/core/config.js';
import { applyTune, resetAllTunables } from '../src/core/tune.js';

afterEach(() => resetAllTunables());

const FPS = [30, 60, 144];
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('S16: the same click times give the same swing at 30, 60 and 144 fps (default meter speed)', () => {
  // Gate A C3's example (0, 0.9 s, 1.84 s), a few others, and a first click between two frames
  const swings = [[0.9, 1.84], [0.55, 1.07], [0.3, 0.61], [0.75, 1.5]];
  for (const clicks of swings) {
    for (const start of [0, 0.0123, 0.031]) {
      const results = FPS.map(f => scriptedSwing(clicks, { dt: 1 / f, start, speed: null }).result);
      for (const r of results) {
        assert.equal(r.outcome, results[0].outcome);
        assert.ok(near(r.power, results[0].power), `power ${r.power} vs ${results[0].power} (clicks ${clicks}, start ${start})`);
        assert.ok(near(r.acc, results[0].acc), `acc ${r.acc} vs ${results[0].acc} (clicks ${clicks}, start ${start})`);
      }
    }
  }
});

test('S16: the meter is read at the moment of the click (METER_SPEED 1: C3 example = power 0.9, acc −0.04)', () => {
  applyTune('METER_SPEED:1,METER_RUN_ON:0'); // Gate A C3's example was timed for the meter before SW1
  for (const f of FPS) {
    const r = scriptedSwing([0.9, 1.84], { dt: 1 / f, start: 0.007 }).result;
    assert.ok(near(r.power, 0.9), `${f} fps: power ${r.power}`);
    assert.ok(near(r.acc, -0.04), `${f} fps: acc ${r.acc}`); // before S16: −0.067 at 30 fps, −0.035 at 144 fps
  }
  // at the default speed the marker moves METER_SPEED units per second
  resetAllTunables();
  const r2 = scriptedSwing([0.5, 1.0], { dt: 1 / 144, speed: null }).result;
  assert.ok(near(r2.power, 0.5 * TUNE.METER_SPEED), `power ${r2.power}`);
});

test('S16: grace and no-power windows are timed from the click too, at any frame rate', () => {
  for (const f of FPS) {
    assert.equal(scriptedSwing([1 + TUNE.POWER_GRACE - 0.002, 2], { dt: 1 / f, start: 0.01 }).result.power, 1, `${f} fps: inside the grace window`);
    assert.equal(scriptedSwing([1 + TUNE.POWER_GRACE + 0.002], { dt: 1 / f, start: 0.01 }).result.outcome, 'topped', `${f} fps: just after it`);
  }
});

test('S16: a click after the marker already reached the end between two frames does nothing more', () => {
  applyTune('METER_SPEED:1');
  const m = createMeter();
  const frames = to => { for (let t = Math.ceil(m.t * 100) / 100; t <= to + 1e-9; t += 0.01) tickMeterTo(m, t); };
  pressMeterAt(m, 10);           // start
  frames(10.5); pressMeterAt(m, 10.5); // power 0.5; SW1: the marker runs on to 1 at 11, then comes back
  frames(12.15);                 // marker at −0.15
  assert.equal(m.phase, 'accuracy');
  const r = pressMeterAt(m, 12.22); // the marker passed METER_MIN (−0.2) at 12.2: a shank, not an accuracy click
  assert.equal(r.outcome, 'shank');
  assert.equal(r.acc, METER_MIN);
  assert.ok(near(r.power, 0.5));
});

test('S16: the meter clock never runs backwards and each move is capped at MAX_METER_DT', () => {
  applyTune('METER_SPEED:1');
  const m = createMeter();
  pressMeterAt(m, 5);
  tickMeterTo(m, 5.05);
  assert.ok(near(m.value, 0.05));
  tickMeterTo(m, 5.01); // an earlier time: nothing moves
  assert.ok(near(m.value, 0.05));
  assert.equal(m.t, 5.05);
  tickMeterTo(m, 9); // a 4 s stall moves the marker only MAX_METER_DT
  assert.ok(near(m.value, 0.05 + MAX_METER_DT));
});

// ---- Pinned missed-click constants (PM on PR #24). These numbers are the designer's S8 feel: a
// change here must be a decision, so the test names the value instead of reading it from config.
test('pinned: POWER_GRACE = 0.15 s and MISSED_POWER_FRACTION = 0.15 by default', () => {
  assert.equal(TUNABLES.POWER_GRACE.def, 0.15);
  assert.equal(TUNABLES.MISSED_POWER_FRACTION.def, 0.15);
  assert.equal(TUNE.POWER_GRACE, 0.15);
  assert.equal(TUNE.MISSED_POWER_FRACTION, 0.15);
  // the mini shot really uses it
  applyTune('METER_SPEED:1');
  assert.equal(scriptedSwing([1.3]).result.power, 0.15);
});

test('pinned: the grace edge is inclusive (a click exactly POWER_GRACE after the top still counts)', () => {
  // Exact binary numbers so the edge is hit exactly: METER_SPEED 1, POWER_GRACE 0.25
  applyTune('METER_SPEED:1,POWER_GRACE:0.25');
  // the meter reaches the top on one tick, then ticks exactly POWER_GRACE more
  let m = createMeter(); pressMeter(m);
  tickMeter(m, 1); assert.equal(m.phase, 'grace');
  tickMeter(m, 0.25); assert.equal(m.phase, 'grace', 'graceT == POWER_GRACE is still inside');
  pressMeter(m); assert.equal(m.power, 1);
  // one long tick that skips past the top by exactly POWER_GRACE
  m = createMeter(); pressMeter(m);
  tickMeter(m, 1.25); assert.equal(m.phase, 'grace', 'overshoot == POWER_GRACE is still inside');
  // a hair later is outside
  m = createMeter(); pressMeter(m);
  tickMeter(m, 1); tickMeter(m, 0.25 + 2 ** -20); assert.equal(m.phase, 'nopower');
  m = createMeter(); pressMeter(m);
  tickMeter(m, 1.25 + 2 ** -20); assert.equal(m.phase, 'nopower');
});

// ---- SW1 (owner 2026-12-14): after the power click the marker runs on to the top, then comes back.
test('SW1: the run-on keeps S16: the same click times give the same swing at 30, 60 and 144 fps', () => {
  // accuracy clicks before, inside and after the window, a power click near the top, a run-on click
  // just before the turn (ignored) and a capped lie (the run-on turns at the cap)
  const swings = [[0.3, 1.74], [0.55, 1.75], [0.9, 1.6], [0.98, 1.8], [0.5, 0.86, 1.74], [0.4, 1.9]];
  for (const cap of [1, 0.85]) for (const clicks of swings) {
    for (const start of [0, 0.0123, 0.031]) {
      const results = FPS.map(f => scriptedSwing(clicks, { dt: 1 / f, start, speed: null, cap }).result);
      for (const r of results) {
        assert.equal(r.outcome, results[0].outcome);
        assert.ok(near(r.power, results[0].power), `power ${r.power} vs ${results[0].power} (clicks ${clicks}, start ${start}, cap ${cap})`);
        assert.ok(near(r.acc, results[0].acc), `acc ${r.acc} vs ${results[0].acc} (clicks ${clicks}, start ${start}, cap ${cap})`);
      }
    }
  }
});

test('SW1: the marker turns at the top, so the accuracy click is timed from there (METER_SPEED 1)', () => {
  applyTune('METER_SPEED:1');
  for (const f of FPS) {
    // power 0.9 at 0.9 s; the marker reaches 1 at 1 s and is back at 0 at 2 s, whatever the power
    for (const [p, accAt] of [[0.9, 1.96], [0.3, 1.96], [0.6, 2.04]]) {
      const { result: r, events } = scriptedSwing([p, accAt], { dt: 1 / f, start: 0.007 });
      assert.equal(r.outcome, 'normal');
      assert.ok(near(r.power, p), `${f} fps: power ${r.power}`);
      assert.ok(near(r.acc, 2 - accAt), `${f} fps: acc ${r.acc}`);
      assert.deepEqual(events.map(e => e.event), ['turn'], 'no MAX! after a real power click');
    }
    // a capped lie (0.85): the run-on turns at the cap; back at 0 at 1.7 s
    const capped = scriptedSwing([0.5, 1.7], { dt: 1 / f, cap: 0.85 }).result;
    assert.ok(near(capped.power, 0.5) && near(capped.acc, 0), `${f} fps: capped ${JSON.stringify(capped)}`);
  }
});

test('SW1: a click during the run-on does nothing (no accuracy taken, no cancel)', () => {
  applyTune('METER_SPEED:1');
  for (const f of FPS) {
    const r = scriptedSwing([0.4, 0.7, 0.95, 2.03], { dt: 1 / f }).result; // two clicks on the way up, then the accuracy click
    assert.equal(r.outcome, 'normal');
    assert.ok(near(r.power, 0.4), `${f} fps: power ${r.power}`);
    assert.ok(near(r.acc, -0.03), `${f} fps: acc ${r.acc}`);
  }
  // only run-on clicks: the marker still comes back and reaches METER_MIN = a shank (as without SW1)
  const shank = scriptedSwing([0.4, 0.9]).result;
  assert.equal(shank.outcome, 'shank'); assert.ok(near(shank.power, 0.4));
});

test('SW1: a click landing right at the turn reads the marker on its way back', () => {
  applyTune('METER_SPEED:1');
  const m = createMeter();
  pressMeterAt(m, 0);
  for (const t of [0.1, 0.2, 0.3, 0.4, 0.5]) tickMeterTo(m, t);
  pressMeterAt(m, 0.5);
  for (const t of [0.6, 0.7, 0.8, 0.9, 0.99]) tickMeterTo(m, t);
  assert.equal(m.phase, 'runon');
  // the next frame is late; the click at 1.05 first moves the marker past the top and back to 0.95
  const r = pressMeterAt(m, 1.05);
  assert.deepEqual({ ...r, acc: Math.round(r.acc * 1e9) / 1e9 }, { power: 0.5, acc: 0.95, outcome: 'normal' });
});

test('SW1: the missed-power rules and putts are unchanged by the run-on', () => {
  applyTune('METER_SPEED:1');
  for (const runOn of [0, 1]) {
    applyTune(`METER_SPEED:1,METER_RUN_ON:${runOn}`);
    const grace = scriptedSwing([1 + TUNE.POWER_GRACE / 2, 2]);
    assert.equal(grace.result.power, 1); assert.deepEqual(grace.events.map(e => e.event), ['max']);
    assert.ok(near(grace.result.acc, 0));
    assert.equal(scriptedSwing([1.3, 1.9]).result.outcome, 'topped');
    assert.equal(scriptedSwing([]).result.outcome, 'cancel');
    assert.deepEqual(scriptedSwing([0.6], { putt: true }).result, { power: 0.6, acc: 0, outcome: 'normal' });
  }
});
