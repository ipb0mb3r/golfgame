// One hole, from load to dispose (Gate A A2). Everything that belongs to a hole lives here: the core
// play state, the meter, the Three.js scene, props, camera rig, HUD bindings, minimap and timers.
// dispose() frees all of it (GPU geometries, materials, textures, timers), so a round or a menu can
// load hole after hole without a page reload and nothing from the previous hole fires on the next.
//
// The app (main.js) owns what lives for the whole visit: the renderer, the input listeners, the
// debug overlay and the frame loop. It forwards input and frames to the current session.
//
// The rules are in core: play.swing() hits the ball, play.next says what happens after a shot,
// play.proceed() does it. This file only maps that to delays, flash text and the camera.
//
// L2: this file is the shot flow (swing, events, what comes next, the frame) and the public API. The
// parts it is built from, each handed the shared state `st` below and only the pieces it needs:
//   sessionScene.js  the scene, props, camera rig, HUD, minimap and slope grid (buildHoleScene)
//   sessionCamera.js what the camera shows: the aiming / button views, the flight view of a shot (V3), the flyover (V4)
//   sessionHud.js    the HUD wiring: refresh, the free band (V1), view / Slopes / ball icon / Skip buttons, the aim label
//   sessionTimers.js the hole's timers (pause keeps their time left)
//   sessionDebug.js  the debug overlay text and the window.__golf test hooks
//
// TL3: the session's event list (core/events.js, DESIGN §9 "Session events"): the meter, the swing,
// the ball and the hole end are emitted here, after the flow below has decided them, for whoever
// listens (`session.events.on(name, fn)`: later the audio and the golfer). dispose() drops every listener.
import { TIMING, CAM, TUNE, JUICE_3D } from '../core/config.js';
import { createHolePlay } from '../core/play.js';
import { createWarnWords } from '../core/warnWords.js';
import { aimTurn } from '../core/aim.js';
import { windState } from '../core/motion.js';
import { pinShown } from '../core/obstacles.js';
import { createMeter, resetMeter, pressMeterAt, tickMeterTo, swingClicks } from '../core/swing.js';
import { isSwinging, isAimingState, isAimGuide, isBallMoving, isShotEnd } from '../core/states.js';
import { sweetHit, fullPower } from '../core/meterLook.js';
import { createEmitter, createShotEvents, meterClickEvents, meterTickEvents, swingPayload, emitAll } from '../core/events.js';
import { DEFAULT_PLAYER } from '../core/player.js';
import { resultName, resultText } from '../core/scoring.js';
import { dist2D, dirFromAim } from '../core/vec.js';
import { disposeScene } from './scene.js';
import { countSwing } from '../core/calmHud.js';
import { setupHolePage, fitMinimap, warnHint, yd } from './hud.js';
import { greenStyle } from '../core/menu.js';
import { buildHoleScene } from './sessionScene.js';
import { createShotCamera } from './sessionCamera.js';
import { createHudWiring, $intro, $holeCard, $impact } from './sessionHud.js';
import { createTimers } from './sessionTimers.js';
import { sessionDebugText, createTestHooks } from './sessionDebug.js';
import { trailKind, wiggleOn, wiggleGlow } from '../core/trail.js';
import { reducedMotion } from './transitions.js';
import { perfectWord, plonkOn, confettiCount, plusOnePenalty, plusOnePickUp } from '../core/juice.js';
import { createJuice } from './juice.js';
import { shakeOn, shakeAt } from '../core/juice3d.js';
import { createJuice3d } from './juice3d.js';

// What the game waits before carrying out core's decision (play.next), in ms
const DELAY = { aim: TIMING.afterStop, returnToLast: TIMING.afterPenalty, holed: TIMING.afterHoled, pickedUp: TIMING.afterPickUp };

// K2: what the flash says when the ball bounces off something (a tree's trunk: "Off the tree!")
const OFF = { boulder: 'Off the rock!', stump: 'Off the stump!', log: 'Off the log!', rock: 'Off the rock!' };

// opts = { renderer, input (from bindInput), seed, biome (AP5: the resolved biome set the hole is drawn with),
//          models (AP3: path → the loaded model geometry or null, main.js's asset cache), start (scenario start or null), info (extra debug lines),
//          round (Phase 6, or null): { number, of, onDone(finished) } — the hole's place in the round, and
//          what to call when the hole is over instead of showing the single-hole result card,
//          puttGrid (Phase 7 setting, core/menu.js PUTT_GRID), links (false: hide the intro card's ?hole= links,
//          for a hole started from the menu), flyover (V4: play the hole flyover after the card), classicCam (V3
//          setting: the flight camera always films from behind), flightHistory (V3: the flight views of the game so
//          far, oldest first; main.js shares one array across a round so the variety rules count over the round),
//          slopes (SG1: { on }, the ▦ Slopes toggle; main.js shares one object so it stays on from hole to hole),
//          quality (L4: { choice, floor }: the Graphics setting or ?quality=, and the fps safety net's lowest rung; core/quality.js),
//          player (TL3: core/player.js createPlayer(): handedness, golfer, ball look; play reads the handedness) }
export function createHoleSession(hole, { renderer, input, seed, biome, models = () => null, start = null, info = () => [], round = null, puttGrid = 'hole', links = true, flyover = false, classicCam = false, flightHistory = [], slopes = { on: false }, quality = { choice: 'auto', floor: 0 }, player = DEFAULT_PLAYER,
  learned = { swingsLearned: 0, puttsLearned: 0 }, onLearned = () => {} }) {
  const play = createHolePlay(hole, { seed, player });
  const events = createEmitter(); // TL3: this hole's event list (cleared in dispose)
  const shotEvents = createShotEvents();
  const emit = list => { if (!disposed) emitAll(events, list); };
  const { terrain, cup, ball, wind } = play;
  const meter = createMeter();

  const green = greenStyle(hole.scenery.paint.green, puttGrid);
  setupHolePage(hole, round, { links });
  // A new hole starts behind its intro card. In a round, holes 2+ get the compact hole card instead
  // (PM on PR #38): it closes by itself after TIMING.holeCard ms, or on a tap, so the round keeps its rhythm.
  const compact = !!round && round.number > 1;
  $intro().classList.toggle('hidden', compact);
  $holeCard().classList.toggle('hidden', !compact);
  const view = buildHoleScene(hole, play, { renderer, biome, models, green, quality, learned });
  const { scene, camera, colliderOutlines, smallProps, bigProps, cableway, fences, naturals, water, props, rig, hud, drawMinimap, slopeGrid, motion } = view;

  // The session's shared state, read (and, where noted, written) by the parts above:
  //   state: the game state (core/states.js GAME_STATES): intro | flyover | aim | power | grace | nopower | runon | accuracy | contact (TL3) | flight | roll | wait | holed | result
  //   view:  V2, the view button's view while aiming (null = the aiming view; written by sessionHud.js)
  //   warn:  K4, where the aimed shot would hit an obstacle (play.aimWarning), or null
  //   marks: S22, play.aimMarks() while aiming a full shot (the marker, ticks and label)
  //   shotT: X9, game time since the hit
  const st = { state: 'intro', view: null, warn: null, words: null, marks: null, shotT: 0 };
  let disposed = false, paused = false;
  const timers = createTimers();
  const later = (fn, ms) => timers.later(fn, ms);
  const shown = { x: 0, y: 0, z: 0 }; // where the ball is drawn (differs from the ball only while it drops in the cup)
  const warnWords = createWarnWords(play); // X76
  let holedT = 0, t = 0, lastAimKey = '';
  let aimHeld = 0, aimHeldDir = 0; // X14: how long (game s) the aim has been held in this direction
  let treeFlash = false; // one obstacle flash per shot is enough (a ball can rattle through branches)
  let pinFlash = false; // FL1: one "Off the pin!" per shot
  const target = { x: 0, y: 0, z: 0 };
  const line = { from: { x: 0, z: 0 }, to: { x: 0, z: 0 }, set: false }; // CZL2: the last line of play (the fluff keeps clear of it)

  const wiring = createHudWiring(st, { play, meter, hud, props, camera, slopes, disposed: () => disposed });
  const updateHud = wiring.update;
  // CZL3: reward moments (core/trail.js, DESIGN §8b "Reward moments"), from this hole's own events: the shot's trail
  // kind at the launch (the soft ribbon, or the rainbow on a "Perfect!" label), its fade from the first touch, and the
  // flag's wiggle (+ a short glow lift, main.js finish.end) when the ball drops. Listeners only read: no shot moves.
  let wiggleT = -1; // game time the ball dropped (-1 = no wiggle this hole)
  let graceClick = false; // TRL1: the power click was a late "MAX!" grace click (the rainbow needs an on-time one)
  events.on('power', p => { graceClick = !!p.max; });
  events.on('launch', p => props.startTrail(trailKind(p, TUNE)));
  events.on('land', () => props.landTrail());
  // J1a / J2a / J7a: Juice (core/juice.js): the rainbow PERFECT word, the plonk! at the cup, confetti at a birdie or better
  const juice = createJuice(reducedMotion);
  let perfectShot = false; // the last launch earned the rainbow word: strike() shows it instead of the "Perfect!" stamp
  events.on('launch', p => { perfectShot = perfectWord(p, TUNE); });
  events.on('cup', p => {
    if (!plonkOn(p)) return;
    const q = camera.position.clone().set(cup.x, cup.y, cup.z).project(camera);
    if (q.z < 1) juice.plonk((q.x * 0.5 + 0.5) * innerWidth, (-q.y * 0.5 + 0.5) * innerHeight);
  });
  // J10: "+1" from the stroke counter on a penalty and on a pick-up (once per shot); looks only
  let plusShown = false;
  const popPlusOne = () => { const e = document.getElementById('strokeTxt'); if (e) juice.plusOne(e.getBoundingClientRect()); plusShown = true; };
  events.on('launch', () => { plusShown = false; });
  events.on('penalty', p => { if (plusOnePenalty(p)) popPlusOne(); });
  events.on('rest', p => { if (plusOnePickUp(p, plusShown)) popPlusOne(); });
  events.on('holeEnd', p => juice.confetti(confettiCount(p, { reduced: reducedMotion(), rung: view.quality.rung })));
  events.on('cup', p => {
    if (p.result !== 'in' || !wiggleOn(TUNE) || reducedMotion()) return; // CZ4: no wiggle with Reduce motion
    wiggleT = t; props.wiggleFlag(t, cup.x - camera.position.x, cup.z - camera.position.z);
  });
  // J9a: the power bar's rewards (looks only): an accuracy click in the sweet zone flashes the target strip (+ sparkles),
  // a power click at full power (≥ PERFECT_POWER, or a MAX! grace click) pulses the frame (core/meterLook.js)
  events.on('accuracy', p => { if (sweetHit(p.value, play.lieOf().sweetScale)) hud.sweetFlash(reducedMotion()); });
  events.on('power', p => { if (fullPower(p)) hud.fullPulse(reducedMotion()); });
  // J3 / J4 / J6: juice in the 3D scene (core/juice3d.js, game/juice3d.js): a puff where the ball lands (and on a big
  // bounce), a ring splash + ripples where it goes in the water, a short soft camera shake on a MAX! drive. Looks only.
  const fx = createJuice3d(scene, { palette: biome?.palette ?? {}, rung: view.quality.rung, reduced: reducedMotion, water });
  let skipping = false; // a ⏩ skip replays the shot's events at its end spot: no puffs there
  events.on('land', p => { if (!skipping) fx.puff('land', p, ball.pos); });
  events.on('bounce', p => { if (!skipping) fx.puff('bounce', p, ball.pos); });
  events.on('penalty', p => { if (p.kind === 'water') fx.splash(ball.pos); });
  let shakeT = -1; // J6: game s since the MAX! drive's click (-1 = no shake)
  events.on('power', p => { if (shakeOn(p, play.club.id, reducedMotion())) shakeT = 0; });
  const cam = createShotCamera(st, { play, hole, seed, flyover: flyover && !start, classicCam, flightHistory, frame: wiring.frame, measureFrame: wiring.measureFrame });

  function resetGame() {
    timers.clear();
    play.reset(start);
    hud.hideResult();
    readyForShot(true);
  }

  // The ball is ready (play.prepare() has run): back to aiming
  function readyForShot(snapCamera = false) {
    st.state = 'aim';
    resetMeter(meter);
    props.resetTrail();
    wiggleT = -1; // CZL3
    props.resetSpin(); // X53
    wiring.setView(null);
    updateHud();
    if (snapCamera) rig.snap(cam.view());
  }

  // The three-click swing (two clicks with the putter, S14). `at` = when the click happened (s, performance.now() clock, S16)
  function onSwingInput(at = performance.now() / 1000) {
    if (st.state === 'flyover') { endFlyover(); return; } // V4: a tap skips the flyover, it never swings
    if (!isAimingState(st.state)) return;
    // The top of the meter is the lie's power cap for this club (S11); the putter's meter has no accuracy click (S14)
    if (st.state === 'aim') { input.releaseAim(); wiring.setView(null); wiring.cancelViewPress(); resetMeter(meter, play.lieOf().maxPower, swingClicks(play.club) === 2); }
    const before = meter.phase;
    const result = pressMeterAt(meter, at);
    emit(meterClickEvents(before, meter, result)); // TL3
    if (result) endSwing(result);
    else st.state = meter.phase;
    updateHud();
  }

  // The meter finished a swing (DESIGN §3 "Missed clicks"). play.swing() hits it, or returns null for
  // a cancelled swing: back to aim, no stroke.
  // TL3: the contact hold. With holdMs > 0 (CONTACT_HOLD_MS) the swing is decided now ('swing' event)
  // and the ball is struck holdMs later (state 'contact': clicks are ignored, nothing can change the
  // shot), so a golfer's contact frame or a contact sound can line up with the launch. 0 (the default,
  // and always for testHit / tools) strikes at once, exactly as before. Skip strikes at once too.
  let contact = null; // the struck-later swing while state is 'contact'
  function endSwing(result, holdMs = TUNE.CONTACT_HOLD_MS) {
    meter.power = result.power;
    // V3: where a no-wind shot at this power would land (before the hit: the ball and the impact point are
    // still set). BC4: shaped when the impact is off the centre, else the straight landing as before.
    const putt = !!play.club.putter;
    const swings = result.outcome !== 'cancel' && play.canSwing;
    const land = !putt && swings ? play.flightLanding(play.clubIdx, play.aim, result.power) : null;
    const from = { ...ball.pos };
    const hold = swings && holdMs > 0 ? holdMs : 0;
    if (swings) emit([['swing', swingPayload(play, result, hold)]]);
    if (!hold) return strike(result, from, land);
    contact = { result, from, land };
    st.state = 'contact';
    updateHud();
    later(() => strikeHeld(), hold);
    return null;
  }
  function strikeHeld() {
    if (!contact || st.state !== 'contact') return null;
    const c = contact; contact = null;
    return strike(c.result, c.from, c.land);
  }
  // play.swing(): the ball leaves the club
  function strike(result, from, land) {
    const shot = play.swing(result);
    if (!shot) {
      if (result.outcome === 'cancel') hud.flash('Swing cancelled', 'No stroke counted');
      st.state = 'aim'; resetMeter(meter); updateHud();
      return null;
    }
    emit(shotEvents.launch(play, shot, result, graceClick)); // TL3
    if (countSwing(learned, { putt: shot.kind === 'putt', outcome: result.outcome })) onLearned(); // HC2
    if (perfectShot) juice.perfect(); // J1a: the rainbow word replaces the "Perfect!" stamp
    else if (shot.label) hud.flash(shot.label); // a putt has no label (S14)
    st.state = shot.kind === 'putt' ? 'roll' : 'flight';
    if (shot.kind === 'full') props.launchSpin(play.shotDir, play.club.loft, result.power); // X53c
    st.shotT = 0; treeFlash = false; pinFlash = false;
    cam.pickFlight(shot, from, land);
    updateHud();
    return shot;
  }

  // Core events → what the player sees. When a shot ends, core has decided what's next (play.next).
  function onEvent(ev) {
    emit(shotEvents.ball(play, ev)); // TL3
    if (ev.type === 'landed') cam.onLanded(); // V3: the side camera hands over at the first bounce
    if (ev.type === 'lippedOut') { hud.flash('Lipped out!'); return; }
    // FL1: off the flagstick (never on a putt: putts don't hit it). A holed ball's flash replaces it.
    if (ev.type === 'hitFlag') {
      if (!pinFlash) hud.flash('Off the pin!');
      pinFlash = true;
      props.hitPin(t, play.shotDir.x, play.shotDir.z); // the top leans away from the ball
      return;
    }
    // K2/K3: the trees and rocks
    if (ev.type === 'hitLeaves' || ev.type === 'hitObstacle') {
      if (!treeFlash) hud.flash(ev.type === 'hitLeaves' ? 'Into the trees!' : OFF[ev.kind] ?? 'Off the tree!');
      treeFlash = true;
      return;
    }
    if (!isShotEnd(ev)) return;
    const next = play.next;
    if (next === 'holed') {
      st.state = 'holed'; holedT = 0;
      Object.assign(shown, ball.pos);
      hud.flash(play.strokes === 1 ? 'HOLE IN ONE!' : 'In the hole!');
    } else {
      st.state = 'wait';
      if (ev.type === 'penalty') hud.flash(ev.surface === 'water' ? 'Splash!' : 'Out of bounds!', '+1 penalty stroke');
      else if (next === 'aim') hud.flash(play.surfaces[ev.surface].name, `${yd(play.distToCup())} yd to the pin`);
    }
    later(() => {
      const done = play.proceed();
      emit(shotEvents.proceed(play, done)); // TL3: holeEnd
      if (done === 'aim') readyForShot();
      else if (done === 'returnToLast') readyForShot(true);
      else showResult();
    }, ev.type === 'penalty' ? TIMING.afterPenalty : DELAY[next]);
  }

  function showResult() {
    const f = play.finished;
    st.state = 'result';
    if (round) { round.onDone(f); return; } // the round shows its summary card (main.js, roundUi.js)
    hud.showResult(
      f.pickedUp ? 'Picked up' : resultName(f.strokes, hole.par),
      f.pickedUp ? `You reached the ${hole.maxStrokes}-stroke limit. Shake it off and try again!` : resultText(f.strokes, hole.par));
  }

  // X9: ⏩ Skip (the button, Space or Enter) about a second after the hit, while the ball flies or
  // rolls. Core runs the rest of the shot at once (play.skip: the same fixed steps, nothing drawn), and
  // its events go through onEvent exactly as if they had happened frame by frame, so holed, penalty
  // and picked-up flows play normally. Returns true when it skipped.
  const canSkip = () => isBallMoving(st.state) && st.shotT * 1000 >= TIMING.skipAfter;
  function skip() {
    if (st.state === 'flyover') { endFlyover(); return true; } // V4: Space / Enter / ⏩ skip the flyover too
    if (st.state === 'contact') { timers.clear(); strikeHeld(); return true; } // TL3: Skip cuts the contact hold short
    if (!canSkip()) return false;
    skipping = true;
    try { for (const ev of play.skip()) onEvent(ev); } finally { skipping = false; }
    props.resetSpin(); props.setBall(ball.pos, false); // X53: a skip jumps, no roll
    hud.setDistance(st.state);
    wiring.showSkip(false);
    return true;
  }

  function changeClub(step) {
    if (st.state !== 'aim') return;
    const wasPutter = play.club.putter;
    play.setClub(play.clubIdx + step);
    if (play.club.putter !== wasPutter) wiring.setView(null); // the putter's views aren't a full shot's
    updateHud();
  }

  // One drawn frame. dt = game time (capped), now = this frame's real time in seconds (the meter's clock, S16)
  function frame(dt, now) {
    t += dt;
    // V4: the flyover runs on the real clock (a slow frame or a headless browser doesn't stretch it)
    if (st.state === 'flyover' && cam.flyStep(now)) endFlyover(true);
    // V3: the landing camera hands over to the chase camera once the ball has run well past it
    cam.handOver();
    // Compact card: start its countdown on the 2nd frame, when the 1st drawn frame (the hole) is showing
    if (cardFrames >= 0 && ++cardFrames === 2) { cardFrames = -1; if (st.state === 'intro') later(teeOff, TIMING.holeCard); }
    // Aiming
    if (st.state === 'aim') {
      // X14: every frame while held, by game time (any frame rate), slow at first, Shift = fine
      const dir = input.aimDir();
      if (dir !== aimHeldDir) { aimHeld = 0; aimHeldDir = dir; }
      if (dir) { play.setAim(play.aim + dir * aimTurn(aimHeld, dt, { putter: play.club.putter, fine: input.aimFine() })); aimHeld += dt; }
    }
    // Swing meter
    if (isSwinging(st.state)) {
      const result = tickMeterTo(meter, now);
      emit(meterTickEvents(meter, result)); // TL3
      if (meter.event === 'max') hud.flash('MAX!', 'Click now for full power');
      if (meter.event) { st.state = meter.phase; updateHud(); }
      if (result) endSwing(result);
    }
    // Ball physics
    if (isBallMoving(st.state)) st.shotT += dt;
    wiring.showSkip(canSkip());
    if (isBallMoving(st.state)) {
      for (const ev of play.advance(dt)) onEvent(ev);
      if (st.state === 'flight' && ball.phase === 'roll') st.state = 'roll';
      if (st.state === 'flight') props.addTrail(ball.pos);
      hud.setDistance(st.state);
    }
    // Holed: the ball drops into the cup
    if (st.state === 'holed' || st.state === 'result') {
      holedT += dt;
      shown.x += (cup.x - shown.x) * Math.min(1, dt * 10);
      shown.z += (cup.z - shown.z) * Math.min(1, dt * 10);
      shown.y = cup.y - Math.min(0.3, holedT * 1.2);
      props.setBall(shown, true);
    } else props.setBall(ball.pos, false, dt);
    props.updateTrail(dt, camera, st.state === 'flight', innerHeight); // CZL3: the ribbon faces the camera; it fades once the flight ends

    // Aim guide
    const isAim = isAimGuide(st.state); // TL3: the contact hold keeps the guide as it was at the click
    wiring.showImpact(); // BC5 (cheap: only touches the page when the dot or its visibility changes)
    if (isAim) {
      const d = dirFromAim(play.aim);
      let len;
      if (play.club.putter) { len = Math.min(play.distToCup(), play.puttMax); Object.assign(target, { x: ball.pos.x + d.x * len, y: 0, z: ball.pos.z + d.z * len }); }
      else { Object.assign(target, play.landingPoint(play.clubIdx)); len = dist2D(ball.pos, target); }
      st.warn = play.shotWarning(play.clubIdx, play.aim, 1); // K4 / X70: full power and the shot to the target (its power: one played-out shot a frame), memoized in core
      st.words = st.state === 'aim' ? warnWords(st.warn, dt) : st.warn; // X76: the words, calm while turning
      st.marks = play.aimMarks(); // S22 (memoized in core too); null for a putt
      const marks = st.marks;
      if (marks) { Object.assign(target, { x: marks.x, y: marks.y, z: marks.z }); len = dist2D(ball.pos, target); }
      props.setAimGuide(true, ball.pos, d, len, target, play.club.putter, st.warn, marks);
      // Keep the slope readout and club distance in step with the aim
      const key = `${play.aim.toFixed(3)}|${play.clubIdx}|${st.words && warnHint(st.words)}`; // X70: and the hint with the red marker
      if (key !== lastAimKey) { lastAimKey = key; updateHud(); }
    } else { st.warn = st.words = null; st.marks = null; props.setAimGuide(false); }
    slopeGrid.update({ on: !!slopes.on && isAim, putt: !!play.club.putter, centre: st.marks ?? target, ball: ball.pos, cup, nowMs: performance.now() }); // SG1

    // FL1: hidden only near the cup on a putt. CZL3: a holed ball puts it back, so its wiggle shows (FLAG_WIGGLE)
    props.setPin(pinShown(play.club.putter || (play.isPutt && isBallMoving(st.state)), ball.pos, cup) || (wiggleT >= 0 && (st.state === 'holed' || st.state === 'result')));
    if (isAim) { line.from.x = ball.pos.x; line.from.z = ball.pos.z; line.to.x = target.x; line.to.z = target.z; line.set = true; }
    motion.update(dt, { camera, ball: ball.pos, from: line.set ? line.from : null, to: line.set ? line.to : null, wind }); // CZL2: the shared wind clock
    props.animateFlag(t, wind, motion.flagLook());
    hud.updateMeter(st.state, meter.value, meter.power);
    rig.update(cam.view(), dt);
    if (shakeT >= 0) { // J6: on top of the rig's view (it sets the camera afresh each frame, so nothing builds up; the aim never moves)
      shakeT += dt;
      const k = shakeAt(shakeT);
      camera.rotateY(k.yaw); camera.rotateX(k.pitch);
      if (shakeT * 1000 >= JUICE_3D.shake.ms) shakeT = -1;
    }
    fx.update(dt); // J3 / J4
    water?.update(ball.pos); // X43: the caustic web stays clear of the white ball
    bigProps.update(t, camera, ball.pos); // AP7i: the cows' head bob and tail swish (on screen and near only); VP1: a piece that would block the shot isn't drawn
    cableway.update(dt, camera, ball.pos, reducedMotion()); // MP1: the cabins on their loop (still with Reduce motion)
    fences.update(camera, ball.pos); // VP1: nor a fence segment
    // VP2: the oak, the stump and the log go half see-through where they would hide the ball or the aim mark; the oak's swing
    const landing = st.view === 'landing' && isAim;
    if (isAim) props.fitWarn(camera); // K4: the red marker's size and place on screen
    naturals.update(t, dt, camera, { ball: landing ? target : ball.pos, mark: isAim && !landing ? target : null, moving: isBallMoving(st.state), w: windState(wind, TUNE).w, reduced: reducedMotion() });
    smallProps?.update(camera, ball.pos); // AP7c: the props to draw from here (never one that could hide the ball)
    props.fitMarker(camera.position); // PR #63: the landing marker keeps a modest size on screen
    drawMinimap(ball.pos, isAim ? target : null, st.warn, st.marks);
    wiring.aimLabel();
  }

  // K5: wireframe outlines of the colliders (the debug overlay turns them on)
  function showColliders(on) { colliderOutlines.visible = !!on; }

  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); fitMinimap(); wiring.measureFrame(); }

  const debugText = () => sessionDebugText({ hole, round, seed, start, renderer, play, meter, colliderOutlines, info, st, quality: view.quality });

  // Tee off: leave the intro (or compact hole card). Only once: a tap and the card's own timer can both ask.
  // The wind shown behind the card is the wind you play (PM Phase 7: hole 1's card showed one wind and
  // Tee off re-rolled it). The hole still resets here as before, so the seeded random numbers after
  // tee off (lip-outs, leaves) are the same as before this fix and the v1 baseline (shot #9, a slice
  // into the trees) doesn't move; only the wind is put back to the one on the card.
  function teeOff() {
    if (st.state !== 'intro' || disposed || paused) return false;
    $intro().classList.add('hidden'); $holeCard().classList.add('hidden');
    const cardWind = { x: wind.x, y: wind.y, z: wind.z };
    resetGame();
    Object.assign(wind, cardWind);
    if (cam.hasFlyover) startFlyover();
    updateHud();
    return true;
  }

  // V4: the hole flyover, once, after the card: the regular route (core/views.js flyoverRoute) from
  // the tee to the green. Then the tee's aiming view. A tap, Space, Enter or ⏩ skips it.
  function startFlyover() {
    cam.startFlyover();
    st.state = 'flyover';
  }
  // natural = it played to the end: ease into the tee's aiming view (owner on #63); a skip cuts at once
  function endFlyover(natural = false) {
    if (st.state !== 'flyover') return;
    const lift = cam.endFlyover();
    readyForShot(!natural); // (its updateHud brings the bottom panel back)
    if (natural) rig.easeFrom(CAM.flyover.easeTime, lift);
  }

  // Pause (M3). A swing in progress is cancelled with no stroke (the meter runs on real time, so it
  // can't be frozen fairly); the timers stop and keep the time they had left. main.js stops sending
  // frames and input while paused.
  function pause() {
    if (paused || disposed) return;
    paused = true;
    input.releaseAll();
    if (isSwinging(st.state)) { st.state = 'aim'; resetMeter(meter); updateHud(); }
    timers.pause();
  }
  function resume() {
    if (!paused || disposed) return;
    paused = false;
    timers.resume();
  }

  // Free everything this hole made. The session can't be used afterwards.
  function dispose() {
    if (disposed) return;
    disposed = true;
    events.clear(); // TL3: no listener outlives its hole
    contact = null;
    juice.clear();
    wiring.disconnect(); // X14
    timers.clear();
    $holeCard().classList.add('hidden');
    wiring.hideButtons();
    slopeGrid.dispose(); // SG1
    if ($impact()) $impact().hidden = true;
    document.body.classList.remove('flyover');
    hud.dispose();
    disposeScene(scene);
  }

  // TL3: what listeners get: on / off (and the count, for the leak checks), never emit
  const publicEvents = Object.freeze({ on: events.on, off: events.off, get count() { return events.count; } });

  // Start behind the tee looking down the hole, with the intro card on top
  play.reset(start); readyForShot(true); st.state = 'intro'; updateHud();
  // The compact card's countdown starts only once the hole is on screen (owner, PR #40): building a hole
  // can take a moment on a phone, and that time must not eat into the 2.5 s. See frame().
  let cardFrames = compact ? 0 : -1;

  const test = createTestHooks({
    hole, play, meter, events: publicEvents, st, view, cam, wiring, slopes, flightHistory, updateHud, endSwing, skip, canSkip,
    place(x, z) { timers.clear(); ball.pos.x = x; ball.pos.z = z; play.prepare(); readyForShot(true); },
  });

  return {
    hole, biome, play, scene, camera, test, events: publicEvents, player, quality: view.quality, // L4: { rung, fits, estimate, choice, floor }
    get state() { return st.state; },
    get glowBoost() { return wiggleT >= 0 ? wiggleGlow(t - wiggleT) : 0; }, // CZL3: the glow's short lift as the ball drops (main.js finish.end)
    get disposed() { return disposed; },
    canAim: () => st.state === 'aim',
    get paused() { return paused; },
    get timerCount() { return timers.count; },
    onSwingInput, onViewInput: wiring.onViewInput, onSlopesInput: wiring.onSlopesInput, onImpactPress: wiring.onImpactPress, onImpactDrag: wiring.onImpactDrag, onImpactStep: wiring.onImpactStep,
    changeClub, skip, frame, resize, debugText, dispose, showColliders, pause, resume,
    start: teeOff,
    again: () => { if (!round) resetGame(); }, // in a round a hole is never replayed (the result card isn't shown)
  };
}
