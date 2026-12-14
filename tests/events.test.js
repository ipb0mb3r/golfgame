// TL3: the session event list (core/events.js), the contact state and the player object (core/player.js).
// The harness below plays a shot the way src/game/session.js does: meter clicks and frame ticks go
// through meterClickEvents / meterTickEvents, the swing is emitted before play.swing(), the launch after,
// every core/ball.js event through createShotEvents().ball, and play.proceed() through .proceed.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { testHole } from './helpers.js';
import { createHolePlay } from '../src/core/play.js';
import { createMeter, resetMeter, pressMeterAt, tickMeterTo, swingClicks } from '../src/core/swing.js';
import { createEmitter, createShotEvents, meterClickEvents, meterTickEvents, swingPayload, emitAll, SESSION_EVENTS } from '../src/core/events.js';
import { createPlayer, DEFAULT_PLAYER } from '../src/core/player.js';
import { GAME_STATES, isAimView, isAimingState, isAimGuide, isContact, isSwinging } from '../src/core/states.js';
import { TUNE, TUNABLES, setTunable } from '../src/core/config.js';
import { resetAllTunables } from '../src/core/tune.js';
import { getHole, readyHole } from '../src/holes/sets.js';

afterEach(() => resetAllTunables());

// A recorder: every event in order as [name, payload]
function recorder() {
  const em = createEmitter(), log = [];
  em.on('*', (name, payload) => log.push([name, payload]));
  return { em, log, names: () => log.map(([n, p]) => (n === 'roll' ? `roll:${p.phase}` : n)) };
}
// Consecutive repeats folded (a shot can bounce any number of times)
const fold = names => names.filter((n, i) => n !== names[i - 1]);

// The meter, as session.js runs it: clicks at their own times between frames, ticks every dt
function swingOnMeter(play, em, clickTimes, { dt = 1 / 1000, speed = 1 } = {}) {
  TUNE.METER_SPEED = speed;
  const meter = createMeter();
  resetMeter(meter, play.lieOf().maxPower, swingClicks(play.club) === 2);
  const clicks = [0, ...clickTimes];
  let i = 0, result = null;
  for (let k = 0; k * dt <= 10 && !result; k++) {
    const t = k * dt;
    while (!result && i < clicks.length && clicks[i] <= t + 1e-9) {
      const before = meter.phase;
      result = pressMeterAt(meter, clicks[i++]);
      emitAll(em, meterClickEvents(before, meter, result));
    }
    if (result || i === 0) continue;
    if (isSwinging(meter.phase)) { result = tickMeterTo(meter, t); emitAll(em, meterTickEvents(meter, result)); }
  }
  return result;
}

// The shot, as session.js runs it (no contact hold: it only delays the strike)
function playShot(play, em, se, result, dt = 1 / 60) {
  if (result.outcome !== 'cancel' && play.canSwing) emitAll(em, [['swing', swingPayload(play, result, 0)]]);
  const shot = play.swing(result);
  if (!shot) return null;
  emitAll(em, se.launch(play, shot, result));
  for (let k = 0; k < 1e6 && play.ball.moving; k++) for (const ev of play.advance(dt)) emitAll(em, se.ball(play, ev));
  emitAll(em, se.proceed(play, play.proceed()));
  return shot;
}

const flat = (surface = 'fairway', extra = {}) => testHole({ surfaceAt: () => surface, cup: { x: 0, z: -400 }, ...extra });
const clubIdx = (play, id) => play.bag.findIndex(c => c.id === id);

test('TL3: every event the translators emit is in SESSION_EVENTS (one documented list)', () => {
  for (const n of ['start', 'power', 'runon', 'turn', 'accuracy', 'missed', 'swing', 'launch', 'land', 'bounce', 'roll', 'hit', 'cup', 'penalty', 'rest', 'holeEnd']) {
    assert.equal(typeof SESSION_EVENTS[n], 'string', n);
  }
  assert.equal(Object.keys(SESSION_EVENTS).length, 16);
});

test('TL3: the emitter: on / off / *, unknown names throw, a failing listener never stops the others, clear()', () => {
  const errs = [], em = createEmitter({ onError: e => errs.push(e) }), got = [];
  assert.throws(() => em.on('lnad', () => {}), /Unknown session event "lnad"/);
  assert.throws(() => em.emit('nope'), /Unknown/);
  const off = em.on('land', p => got.push(['a', p.surface]));
  em.on('land', () => { throw new Error('boom'); });
  em.on('*', (n, p) => got.push(['*', n, p.surface]));
  em.emit('land', { surface: 'green' });
  assert.deepEqual(got, [['a', 'green'], ['*', 'land', 'green']]);
  assert.equal(errs.length, 1);
  off();
  em.emit('land', { surface: 'rough' });
  assert.deepEqual(got.at(-1), ['*', 'land', 'rough']);
  assert.equal(em.count, 2);
  em.clear();
  assert.equal(em.count, 0);
  em.emit('land', { surface: 'sand' }); // nothing listens: nothing happens
  assert.equal(got.length, 3);
});

test('TL3 event order: a normal full shot (three clicks, SW1 run-on) on a flat fairway', () => {
  const play = createHolePlay(flat(), { seed: 1 }); play.reset(); play.setAim(0); play.setClub(clubIdx(play, '7i'));
  const { em, log, names } = recorder(), se = createShotEvents();
  // speed 1: power click at 0.8, the marker runs on to the top (1.0), turns, and the 3rd click at 2.0 reads ≈ 0
  const result = swingOnMeter(play, em, [0.8, 2.0]);
  assert.equal(result.outcome, 'normal');
  playShot(play, em, se, result);
  assert.deepEqual(fold(names()), ['start', 'power', 'runon', 'turn', 'accuracy', 'swing', 'launch', 'land', 'bounce', 'roll:start', 'roll:stop', 'rest']);
  const get = n => log.filter(([k]) => k === n).map(([, p]) => p);
  assert.ok(Math.abs(get('power')[0].value - 0.8) < 0.01 && get('power')[0].max === false);
  assert.ok(Math.abs(get('accuracy')[0].value) < 0.01);
  assert.deepEqual(get('swing')[0], { club: '7i', power: result.power, acc: result.acc, outcome: 'normal', impact: { x: 0, y: 0 }, lie: 'fairway', putt: false, holdMs: 0 });
  assert.equal(get('launch')[0].kind, 'full');
  assert.ok(get('land')[0].speed > 10 && get('land')[0].first === true && get('land')[0].surface === 'fairway');
  assert.deepEqual(get('roll').map(r => r.phase), ['start', 'stop']);
  const rest = get('rest')[0];
  assert.equal(rest.end, 'stopped'); assert.equal(rest.next, 'aim'); assert.equal(rest.strokes, 1);
  assert.deepEqual(rest.pos, { ...play.ball.pos }, 'rest is where the ball stopped');
});

test('TL3 event order: a putt (two clicks), holed', () => {
  const play = createHolePlay(testHole({ cup: { x: 0, z: -3 } }), { seed: 1 }); play.reset(); play.setAim(0);
  assert.ok(play.club.putter);
  const { em, log, names } = recorder(), se = createShotEvents();
  // a gentle putt that reaches the cup: power from the cup's rest power
  const need = play.pinPower();
  const result = swingOnMeter(play, em, [Math.min(need * 1.15, 0.95)]);
  playShot(play, em, se, result);
  assert.deepEqual(names(), ['start', 'power', 'swing', 'launch', 'roll:start', 'roll:stop', 'cup', 'rest', 'holeEnd']);
  const p = Object.fromEntries(log);
  assert.equal(p.swing.putt, true); assert.equal(p.launch.kind, 'putt');
  assert.deepEqual(p.cup, { result: 'in', how: 'roll' });
  assert.equal(p.rest.next, 'holed');
  assert.deepEqual(p.holeEnd, { strokes: 1, holed: true, pickedUp: false, penalties: 0, par: 4 });
});

test('TL3 event order: a shot into water (penalty, back to the last spot)', () => {
  const hole = testHole({ cup: { x: 0, z: -400 }, surfaceAt: (x, z) => (z < -20 && z > -60 ? 'water' : 'fairway') });
  const play = createHolePlay(hole, { seed: 1 }); play.reset(); play.setAim(0); play.setClub(clubIdx(play, 'pw'));
  const { em, log, names } = recorder(), se = createShotEvents();
  playShot(play, em, se, { power: 0.4, acc: 0, outcome: 'normal' });
  assert.deepEqual(names(), ['swing', 'launch', 'penalty', 'rest']);
  const p = Object.fromEntries(log);
  assert.deepEqual(p.penalty, { kind: 'water', surface: 'water' });
  assert.equal(p.rest.next, 'returnToLast'); assert.equal(p.rest.strokes, 2);
});

test('TL3 event order: out of bounds is a penalty of kind ob', () => {
  const hole = testHole({ cup: { x: 0, z: -400 }, surfaceAt: (x, z) => (z < -20 ? 'ob' : 'fairway') });
  const play = createHolePlay(hole, { seed: 1 }); play.reset(); play.setAim(0); play.setClub(clubIdx(play, 'pw'));
  const { em, log } = recorder(), se = createShotEvents();
  playShot(play, em, se, { power: 0.5, acc: 0, outcome: 'normal' });
  assert.deepEqual(Object.fromEntries(log).penalty, { kind: 'ob', surface: 'ob' });
});

test('TL3 event order: a lip-out (cup lipout while rolling, then the roll goes on to rest)', () => {
  // a firm putt down a 6 % slope races over the cup (flat-green putts are never fast enough to lip out)
  const play = createHolePlay(testHole({ cup: { x: 0, z: -8 }, heightAt: (x, z) => 0.06 * z }), { seed: 1 }); play.reset(); play.setAim(0);
  const { em, log, names } = recorder(), se = createShotEvents();
  playShot(play, em, se, { power: 1, acc: 0, outcome: 'normal' });
  assert.deepEqual(names(), ['swing', 'launch', 'roll:start', 'cup', 'roll:stop', 'rest']);
  assert.deepEqual(Object.fromEntries(log).cup, { result: 'lipout', how: 'roll' });
});

test('TL3 event order: a trunk, the leaves and the flagstick are hit events with their kind', () => {
  const se = createShotEvents(), play = createHolePlay(flat(), { seed: 1 });
  assert.deepEqual(se.ball(play, { type: 'hitObstacle', kind: 'trunk', index: 2 }), [['hit', { kind: 'trunk', index: 2 }]]);
  assert.deepEqual(se.ball(play, { type: 'hitObstacle', kind: 'boulder', index: 0 }), [['hit', { kind: 'rock', index: 0 }]]);
  assert.deepEqual(se.ball(play, { type: 'hitLeaves', index: 1 }), [['hit', { kind: 'leaves', index: 1 }]]);
  assert.deepEqual(se.ball(play, { type: 'hitFlag', rolling: false }), [['hit', { kind: 'flagstick', index: null }]]);
});

test('TL3 event order: a picked-up hole (the stroke limit) ends with holeEnd pickedUp', () => {
  const play = createHolePlay(flat('fairway', { maxStrokes: 6 }), { seed: 1 }); play.reset(); play.setAim(0); play.setClub(clubIdx(play, 'pw'));
  play.strokes = 5;
  const { em, log, names } = recorder(), se = createShotEvents();
  playShot(play, em, se, { power: 0.3, acc: 0, outcome: 'normal' });
  assert.deepEqual(fold(names()).slice(-2), ['rest', 'holeEnd']);
  const p = Object.fromEntries(log);
  assert.equal(p.rest.next, 'pickedUp');
  assert.deepEqual(p.holeEnd, { strokes: 6, holed: false, pickedUp: true, penalties: 0, par: 4 });
});

test('TL3: the missed kinds (MAX!, NO POWER, topped, shank, cancel) and a grace click', () => {
  const play = () => { const p = createHolePlay(flat(), { seed: 1 }); p.reset(); p.setClub(clubIdx(p, '7i')); return p; };
  const missed = clicks => { const { em, log } = recorder(); const r = swingOnMeter(play(), em, clicks); return { r, log, kinds: log.filter(([n]) => n === 'missed').map(([, p]) => p.kind) }; };
  // a click inside the grace window: MAX!, then the power click counts as full power
  const g = missed([1.05, 2.0]);
  assert.deepEqual(g.kinds, ['max']);
  assert.deepEqual(g.log.find(([n]) => n === 'power')[1], { value: 1, max: true });
  // no power click at all: MAX!, NO POWER, then the click on the way back = a topped mini shot
  const t = missed([1.5]);
  assert.deepEqual(t.kinds, ['max', 'nopower', 'topped']); assert.equal(t.r.outcome, 'topped');
  // no 3rd click: shank
  const s = missed([0.5]);
  assert.deepEqual(s.kinds, ['shank']); assert.equal(s.r.outcome, 'shank');
  // only the start click: the meter runs out, the swing is cancelled
  const c = missed([]);
  assert.deepEqual(c.kinds, ['max', 'nopower', 'cancel']); assert.equal(c.r.outcome, 'cancel');
});

test('TL3: listeners never change a shot (same rest with and without them, incl. ones that mutate payloads)', () => {
  const shots = [['pl-03', 'driver', 1, 0.12, { x: 0.6, y: -0.3 }], ['mtn-07', '3w', 0.9, -0.08, null], ['mdw-01', 'driver', 0.95, 0, { x: -1, y: 0 }]];
  for (const [id, club, power, acc, impact] of shots) {
    const run = listen => {
      const play = createHolePlay(readyHole(getHole(id)), { seed: 7 }); play.reset();
      const em = createEmitter(), se = createShotEvents();
      if (listen) em.on('*', (n, p) => { for (const k of Object.keys(p)) p[k] = null; });
      play.setClub(clubIdx(play, club)); if (impact) play.setImpact(impact);
      playShot(play, em, se, { power, acc, outcome: 'normal' });
      return { ...play.ball.pos, strokes: play.strokes };
    };
    assert.deepEqual(run(true), run(false), id);
  }
});

test('TL3: the contact state (the contact hold) is an aim view, not an aiming state: clicks are ignored there', () => {
  assert.ok(GAME_STATES.includes('contact'));
  assert.ok(isContact('contact') && isAimView('contact') && isAimGuide('contact'));
  assert.ok(!isAimingState('contact') && !isSwinging('contact'));
  assert.deepEqual(TUNABLES.CONTACT_HOLD_MS, { def: 0, min: 0, max: 1000 }, 'default 0: the ball leaves at the click, as before');
});

test('TL3: the player object: right-handed by default, ?tune=BC_LEFTY:1 maps into it, play reads only the player', () => {
  assert.deepEqual(createPlayer(), { handed: 'right', golfer: 'default', ball: 'white' });
  assert.equal(createPlayer({ handed: 'left' }).handed, 'left');
  assert.equal(createPlayer({ handed: 'sideways' }).handed, 'right');
  assert.ok(Object.isFrozen(createPlayer()));
  setTunable('BC_LEFTY', 1);
  assert.equal(createPlayer().handed, 'left');
  assert.equal(createPlayer({ handed: 'right' }).handed, 'left', 'the tune link wins');
  // play no longer reads the global: no player = the default (right-handed)
  assert.equal(createHolePlay(flat()).handed, 'right');
  assert.equal(createHolePlay(flat(), { player: createPlayer() }).handed, 'left');
  assert.equal(createHolePlay(flat(), { player: createPlayer() }).player.handed, 'left');
  assert.equal(DEFAULT_PLAYER.handed, 'right');
});
