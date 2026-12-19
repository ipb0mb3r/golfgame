// TL3: the hole session's event list (DESIGN §9 "Session events"). Pure: no DOM, no Three.js.
//
// One small emitter per hole session (src/game/session.js owns it and clears it in dispose()). The
// HUD, the camera and later the audio (TL5) and the golfer (AP9a) subscribe to it instead of being
// wired into the shot flow one by one. Emitting never changes the game: the session emits from the
// places that already decide things (the meter, play.swing, the ball events, play.proceed), after
// they have decided, and a listener only gets a copy of what happened.
//
// The translators below (meterClickEvents, meterTickEvents, createShotEvents) turn what core already
// returns (meter phases and events, the swing result, core/ball.js events, play.next / play.finished)
// into the list. They read and never write, so the same shot ends in the same place with or without
// listeners (tests/events.test.js).

// Every event, its payload and when it fires. The one place they are documented.
import { sweetHalfWidth } from './swing.js';

export const SESSION_EVENTS = Object.freeze({
  // The meter (DESIGN §3)
  start:    '{ putt, cap }                         click 1: the meter starts (putt = 2-click putt meter, cap = the lie\'s power cap)',
  power:    '{ value, max }                        the power click (max = a grace click after MAX!: value = the cap)',
  runon:    '{ power }                             SW1: after the power click the marker runs on to the top',
  turn:     '{}                                    SW1: the run-on reached the top and turns back for accuracy',
  accuracy: '{ value }                             the accuracy click (full shots only; value = the meter at the click)',
  missed:   '{ kind }                              kind: max (MAX!, the grace time starts), nopower (NO POWER), topped (a click after NO POWER: mini shot), shank (no 3rd click), cancel (start click only: no shot)',
  // The swing and the ball
  swing:    '{ club, power, acc, outcome, impact, lie, putt, holdMs }  the swing is decided (before the contact hold); club = club id, impact = { x, y }, lie = surface id',
  launch:   '{ kind, club, speed, label, err, outcome, acc, sweet, grace }  the ball leaves the club (after the contact hold); kind full | putt; acc = the 3rd click\'s meter value, sweet = the lie\'s sweet half-width (SWEET × sweetScale), grace = the power click was a late "MAX!" grace click (TRL1, for the rainbow rule)',
  land:     '{ surface, speed, first }             the ball first touches the ground (speed = m/s into it); first is always true',
  bounce:   '{ surface, speed }                    every later touch of the ground in the same shot',
  roll:     '{ phase, surface }                    phase start (a putt at launch, a full shot when its bounces end) | stop (the rolling ball comes to rest, drops or goes in a penalty)',
  hit:      '{ kind, index }                       kind: trunk | leaves | rock | flagstick (index = the obstacle; null for the flagstick)',
  cup:      '{ result, how }                       result: in (how fly | roll) | lipout',
  penalty:  '{ kind, surface }                     kind: water | ob',
  rest:     '{ end, surface, next, strokes, pos }  the shot is over: end stopped | holed | penalty, next = play.next (aim | returnToLast | holed | pickedUp)',
  holeEnd:  '{ strokes, holed, pickedUp, penalties, par }  the hole is over (after the short pause, as the result / summary shows)',
});

const NAMES = new Set(Object.keys(SESSION_EVENTS));

// A tiny emitter. on(name, fn) → an off() function; '*' listens to everything as fn(name, payload).
// An unknown name throws (a typo would otherwise listen forever to nothing). A listener that throws
// is reported to onError and never stops the others or the game.
export function createEmitter({ names = NAMES, onError = e => console.error('Pocket Links: event listener failed', e) } = {}) {
  const map = new Map();
  const check = name => { if (name !== '*' && !names.has(name)) throw new Error(`Unknown session event "${name}"`); };
  const em = {
    on(name, fn) {
      check(name);
      if (typeof fn !== 'function') throw new Error(`Listener for "${name}" is not a function`);
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(fn);
      return () => em.off(name, fn);
    },
    off(name, fn) {
      const list = map.get(name);
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    emit(name, payload = {}) {
      check(name);
      const own = map.get(name), all = map.get('*');
      if (!own?.length && !all?.length) return;
      for (const fn of own ? [...own] : []) { try { fn(payload); } catch (e) { onError(e); } }
      for (const fn of all ? [...all] : []) { try { fn(name, payload); } catch (e) { onError(e); } }
    },
    clear() { map.clear(); },
    get count() { let n = 0; for (const l of map.values()) n += l.length; return n; },
  };
  return em;
}

// --- The meter (core/swing.js) ---
// A swing result that the meter's own clock ended (never a click): the missed kinds
const TICK_END = { shank: 'shank', cancel: 'cancel' };

// After a tickMeterTo(m, now) (the frame's clock): what it did. result = what it returned.
export function meterTickEvents(m, result = null) {
  const out = [];
  if (m.event === 'max') out.push(['missed', { kind: 'max' }]);
  else if (m.event === 'nopower') out.push(['missed', { kind: 'nopower' }]);
  else if (m.event === 'turn') out.push(['turn', {}]);
  if (result && TICK_END[result.outcome]) out.push(['missed', { kind: TICK_END[result.outcome] }]);
  return out;
}

// After a click, pressMeterAt(m, now): what it did. before = m.phase before the click, result = what it
// returned. pressMeterAt first moves the marker to the click (its event is in m.event, as after a tick),
// then the click reads the phase that tick left: 'max' → grace, 'nopower' → nopower, 'turn' → accuracy.
export function meterClickEvents(before, m, result = null) {
  if (before === 'aim') return [['start', { putt: !!m.putt, cap: m.cap }]];
  const out = meterTickEvents(m, result);
  if (result && TICK_END[result.outcome]) return out; // the swing had ended on its own: the click did nothing
  const clicked = m.event === 'max' ? 'grace' : m.event === 'nopower' ? 'nopower' : m.event === 'turn' ? 'accuracy' : before;
  if (clicked === 'power') {
    out.push(['power', { value: m.power, max: false }]);
    if (m.phase === 'runon') out.push(['runon', { power: m.power }]);
  } else if (clicked === 'grace') out.push(['power', { value: m.power, max: true }]);
  else if (clicked === 'nopower' && result) out.push(['missed', { kind: 'topped' }]);
  else if (clicked === 'accuracy' && result) out.push(['accuracy', { value: result.acc }]);
  return out;
}

// --- The shot (play.swing, core/ball.js events, play.proceed) ---
// The 'swing' payload: what was decided, before the ball is struck. holdMs = the contact hold (TL3).
export function swingPayload(play, result, holdMs = 0) {
  return {
    club: play.club.id, power: result.power, acc: result.acc, outcome: result.outcome ?? 'normal',
    impact: { x: play.impact.x, y: play.impact.y }, lie: play.lie, putt: !!play.club.putter, holdMs,
  };
}

const HIT_KIND = { trunk: 'trunk', boulder: 'rock' };

// One shot's ball events → the session events. Keeps the little it needs between events (first
// touch, rolling). Returns a list of [name, payload]; emit them in order.
export function createShotEvents() {
  let touched = false, rolling = false;
  const rollStop = surface => (rolling ? ((rolling = false), [['roll', { phase: 'stop', surface }]]) : []);
  return {
    // play.swing returned this shot (from = where it was hit from)
    launch(play, shot, result, grace = false) {
      touched = false; rolling = false;
      const v = shot.vel, out = [['launch', { kind: shot.kind, club: play.club.id, speed: Math.hypot(v.x, v.y, v.z), label: shot.label, err: shot.err, outcome: result.outcome ?? 'normal', acc: result.acc, sweet: sweetHalfWidth(play.lieOf().sweetScale), grace: !!grace }]];
      if (shot.kind === 'putt') { rolling = true; out.push(['roll', { phase: 'start', surface: play.lie }]); }
      return out;
    },
    // A core/ball.js event (from play.advance / play.skip). Shot ends read play.next / play.strokes,
    // which core has already set when the event is returned.
    ball(play, ev) {
      const pos = play.ball.pos;
      switch (ev.type) {
        case 'landed': {
          const out = [[touched ? 'bounce' : 'land', touched ? { surface: ev.surface, speed: ev.speed } : { surface: ev.surface, speed: ev.speed, first: true }]];
          touched = true;
          if (ev.rolling && !rolling) { rolling = true; out.push(['roll', { phase: 'start', surface: ev.surface }]); }
          return out;
        }
        case 'hitObstacle': return [['hit', { kind: HIT_KIND[ev.kind] ?? ev.kind, index: ev.index }]];
        case 'hitLeaves': return [['hit', { kind: 'leaves', index: ev.index }]];
        case 'hitFlag': return [['hit', { kind: 'flagstick', index: null }]];
        case 'lippedOut': return [['cup', { result: 'lipout', how: 'roll' }]];
        case 'holed': { const s = play.terrain.surfaceAt(pos.x, pos.z); return [...rollStop(s), ['cup', { result: 'in', how: ev.how }], restOf(play, 'holed', s, pos)]; }
        case 'penalty': return [...rollStop(ev.surface), ['penalty', { kind: ev.surface === 'water' ? 'water' : 'ob', surface: ev.surface }], restOf(play, 'penalty', ev.surface, pos)];
        case 'stopped': return [...rollStop(ev.surface), restOf(play, 'stopped', ev.surface, pos)];
        default: return [];
      }
    },
    // play.proceed() returned `done`: the hole is over when it says holed / pickedUp
    proceed(play, done) {
      if (done !== 'holed' && done !== 'pickedUp') return [];
      const f = play.finished;
      return [['holeEnd', { strokes: f.strokes, holed: f.holed, pickedUp: f.pickedUp, penalties: f.penalties, par: f.par }]];
    },
  };
}
const restOf = (play, end, surface, pos) => ['rest', { end, surface, next: play.next, strokes: play.strokes, pos: { x: pos.x, y: pos.y, z: pos.z } }];

// Emit a list of [name, payload] in order
export function emitAll(em, list) { for (const [name, payload] of list) em.emit(name, payload); }
