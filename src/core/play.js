// Playing one hole: the rules around the ball (strokes, lie, club pick, penalties, the fixed-step clock)
// and the hole flow (Gate A A1): after each shot ends, core decides what happens next.
// The game layer calls these and turns the returned events into text, camera moves, delays and HUD updates.
//
// Hole flow, one shot:
//   swing(result)  the ONLY way to hit the ball (A8); null for a cancelled swing or when a shot can't start
//   advance(dt)    events; when one ends the shot (stopped, penalty, holed), p.next says what's next:
//                    'aim'           stopped: the next shot is from here
//                    'returnToLast'  penalty: back to where the shot was hit from
//                    'holed'         in the cup: the hole is over (p.finished)
//                    'pickedUp'      the stroke limit is reached: the hole is over (p.finished)
//   skip()         (X9) run the rest of the shot at once: the same fixed steps, nothing drawn, same end
//   proceed()      do it (after whatever delay the game shows): prepares the next shot, or nothing when the hole is over
import {
  G, ROLL_G, PHYSICS_DT, MIN_POWER, BALL_R, TUNE, AUTO_CLUB_REACH, LAYUP_AIM, PUTT, LANDING_SIM, FLAG_POWER, WARN_WORDS, WARN_MARK, LIP_NEAR, WIND_MAX, HUD, POWER_SECTIONS, MINIMAP_TICKS, M2Y, SHAPE_PREVIEW,
} from './config.js';
import { v3, copy, set, dist2D, aimAt, dirFromAim, rightFromAim } from './vec.js';
import { createRng } from './rng.js';
import { makeTerrain } from './terrain.js';
import { makeSurfaceTable } from './surfaces.js';
import { makeBag, lieFor, pickClub } from './clubs.js';
import { resolveShot, launchVelocity } from './swing.js';
import { CENTRE, clampImpact } from './shape.js';
import { createBall } from './ball.js';
import { DEFAULT_PLAYER } from './player.js';
import { makeColliders, firstHit, makePole } from './obstacles.js';
import { isShotEnd } from './states.js';


// S22: the label at the aim marker: the full-power (or capped) carry in yards and the ground there,
// e.g. "164 yd · Flat", "152 yd · ▲ 5 yd", "98 yd · ▼ 3 yd". A capped lie only greys the marker (owner on
// PR #53: no "max N%" here, the bar and the lie line already show it). Pure, so tests read it too.
// S23: when the marker lands in a penalty (water, out of bounds) the label names it instead of the
// ground: "171 yd · Water", "203 yd · OB".
const HAZARD_LABEL = { ob: 'OB' };
// X78: while the red warning shows, the label says where the ball hits instead: w = the warning as worded in the
// message (core/warnWords.js), so the two give the same distance. A hit right in front (X72) has no distance.
export function aimMarkLabel(m, w = null) {
  if (!m) return '';
  if (w) return w.dist < WARN_MARK.near ? '⚠ blocked' : `⚠ hits at ${Math.round(w.dist * M2Y)} yd`;
  if (m.hazard) return `${Math.round(m.dist * M2Y)} yd · ${HAZARD_LABEL[m.hazard.id] ?? m.hazard.name}`;
  const ground = m.ground === 'flat' ? 'Flat' : `${m.ground === 'up' ? '▲' : '▼'} ${Math.max(1, Math.round(Math.abs(m.rise) * M2Y))} yd`;
  return `${Math.round(m.dist * M2Y)} yd · ${ground}`;
}

// S22 (owner on PR #53): the ticks the minimap draws: only the 50% one (MINIMAP_TICKS), the 3D line has all
export const minimapTicks = m => m?.ticks.filter(t => MINIMAP_TICKS.includes(t.frac)) ?? [];

// player (TL3, core/player.js): who swings; play reads its handedness (Phase BC: 'right' or 'left', mirrors
// the impact point's left / right). The game passes createPlayer() (where ?tune=BC_LEFTY:1 maps in);
// left out = DEFAULT_PLAYER (right-handed). handed = a shorthand for tests that overrides player.handed.
export function createHolePlay(hole, { seed = 1, player = DEFAULT_PLAYER, handed = player.handed } = {}) {
  const terrain = makeTerrain(hole);
  const surfaces = makeSurfaceTable(hole);
  const bag = makeBag(hole.bag);
  const PUTTER = bag.length - 1;
  const tee = v3(hole.tee.x, terrain.heightAt(hole.tee.x, hole.tee.z), hole.tee.z);
  const cup = v3(hole.cup.x, terrain.heightAt(hole.cup.x, hole.cup.z), hole.cup.z);
  const rng = createRng(seed);
  const wind = v3();
  const obstacles = makeColliders(hole, terrain.heightAt); // K2/K3: trunks, leaves, boulders (none on holes 1–2)
  const pole = makePole(cup); // FL1: the flagstick. Only the balls see it, never the K4 warning (it is not a tree)
  const ball = createBall({ terrain, surfaces, cup, wind, rng, obstacles, pole });
  const lastPos = v3();
  let acc = 0; // fixed-step accumulator (seconds of simulation time not yet stepped)

  const p = {
    hole, terrain, surfaces, bag, PUTTER, tee, cup, wind, ball, lastPos, obstacles, pole,
    strokes: 0, penalties: 0, lie: 'tee', aim: 0, clubIdx: 0, puttMax: 10, isPutt: false, shotDir: v3(0, 0, -1),
    player, impact: CENTRE, handed, // Phase BC: where the club hits the ball (core/shape.js), back to the centre every shot
    target: v3(), targetKind: 'cup', // S18: the default aim point for this shot and what it is ('cup' | 'chip' | 'tee' | 'green' | 'spot')
    next: null,      // what happens after the shot that just ended (see the top of this file), until proceed()
    finished: null,  // when the hole is over: { holed, pickedUp, strokes, penalties, par } (round.js records it)
    get club() { return bag[p.clubIdx]; },
    get pickedUp() { return p.strokes >= hole.maxStrokes; },
    get canSwing() { return !ball.moving && !p.next && !p.finished; },
    reset, newWind, prepare, hit, swing, setClub, setAim, setImpact, advance, skip, step, proceed, returnToLastPos, landingPoint,
    restPoint, flightTrack, flightReach, aimWarning, shotWarning, clubOverSearch, flagPower, treeCheck, aimMarks, flightLanding, clubReach, puttPlaysLike, lieOf, pinPower, distToCup, targetDist, defaultTarget, teeFacing, slope, simulate,
  };

  function newWind() {
    if (hole.wind) { set(wind, hole.wind.x, 0, hole.wind.z); return; }
    const a = rng() * Math.PI * 2, s = rng() * (hole.windMax ?? WIND_MAX);
    set(wind, Math.sin(a) * s, 0, -Math.cos(a) * s);
  }

  // Back to the start of the hole. `start` (optional, from a designer scenario, X8) puts the ball
  // somewhere else: { ball: { x, z }, strokes, wind: { x, z }, seed, aimAt: { x, z } }. With a `seed`, the random
  // numbers (wind, lip-outs) restart from it, so every retry of a scenario is identical (F1).
  function reset(start = null) {
    if (start?.seed != null) rng.reseed(start.seed);
    p.strokes = start?.strokes ?? 0;
    p.penalties = 0;
    p.finished = null;
    copy(ball.pos, tee);
    if (start?.ball) { ball.pos.x = start.ball.x; ball.pos.z = start.ball.z; }
    newWind();
    if (start?.wind) set(wind, start.wind.x, 0, start.wind.z);
    prepare(start?.aimAt ?? null);
  }

  function distToCup() { return dist2D(ball.pos, cup); }
  // S18: meters to the default aim point (the ⚑ and the auto-pick use this, not the pin)
  function targetDist() { return dist2D(ball.pos, p.target); }

  // The default aim (S18, designer: "the automatic aim is too strong"). It is a starting point, not
  // the answer: the player adjusts to the flag and the wind.
  //   on the green or the fringe (putt or chip)       the cup (PM on PR #27: a fringe chip aims at the flag)
  //   within CHIP_AIM_RANGE of the cup, any surface  the cup, kind 'chip' (S19, owner: from close to the
  //                                                  green the player always wants the flag)
  //   tee shot, any par (S21, owner: "on the tee   straight ahead along the tee's facing (teeFacing below),
  //   box the aiming should just be straight away")  at the club's carry × TEE_AIM_CARRY, kind 'tee'
  //   everything else (approaches)                   the centre of the green (hole.features.green)
  // A hole without that data (test holes) aims at the cup. Returns { kind, x, z }.
  const greenCentre = hole.features?.green ? { x: hole.features.green.cx, z: hole.features.green.cz } : null;
  function defaultTarget(lie = p.lie, i = p.clubIdx) {
    if (lie === 'green' || lie === 'fringe') return { kind: 'cup', x: cup.x, z: cup.z };
    if (distToCup() <= TUNE.CHIP_AIM_RANGE) return { kind: 'chip', x: cup.x, z: cup.z };
    if (lie === 'tee') return { kind: 'tee', ...teeAimPoint(i) };
    if (greenCentre) {
      const lu = layupPoint();
      return lu ? { kind: 'layup', ...lu } : { kind: 'green', ...greenCentre };
    }
    return { kind: 'cup', x: cup.x, z: cup.z };
  }
  // X63: the hole's optional `layups` [{ x, z }]. When the straight line from the ball to the green centre
  // crosses a penalty surface (water, OB), the default aim is the nearest lay-up point that is ahead of the ball
  // (closer to the cup, at least LAYUP_AIM.minAhead m away); else null (the green centre, as always).
  function layupPoint() {
    const lus = hole.layups;
    if (!lus?.length || !greenCentre) return null;
    const { x, z } = ball.pos, dx = greenCentre.x - x, dz = greenCentre.z - z, len = Math.hypot(dx, dz);
    let wet = false;
    for (let t = LAYUP_AIM.step; t < len && !wet; t += LAYUP_AIM.step) wet = !!surfaces[terrain.surfaceAt(x + dx * t / len, z + dz * t / len)]?.penalty;
    if (!wet) return null;
    const dc = distToCup();
    let best = null, bd = Infinity;
    for (const q of lus) {
      const d = dist2D(ball.pos, q);
      if (d >= LAYUP_AIM.minAhead && dist2D(q, cup) < dc && d < bd) { best = q; bd = d; }
    }
    return best ? { x: best.x, z: best.z } : null;
  }
  // S21: the way the tee box faces. Straight down the hole's −z axis (every tee box is drawn square
  // to it, AGENTS "Axes"; PM on PR #53: the owner's "straight away"), unless the hole's `teeFacing`
  // { x, z } names the point a turned tee box faces. Returns { dx, dz } (unit direction).
  const facing = (() => {
    if (!hole.teeFacing) return Object.freeze({ dx: 0, dz: -1 });
    const dx = hole.teeFacing.x - hole.tee.x, dz = hole.teeFacing.z - hole.tee.z, d = Math.hypot(dx, dz) || 1;
    return Object.freeze({ dx: dx / d, dz: dz / d });
  })();
  function teeFacing() { return facing; }
  // How far the tee shot should go, for the auto-pick only (it never steers the aim): a par 4/5's
  // optional `aimTarget` (the landing area), a par 3's green centre, else the cup.
  const teeReachPt = (hole.par >= 4 ? hole.aimTarget : greenCentre) ?? hole.cup;
  // The tee shot's default aim point: straight ahead from the ball along the facing, at club i's
  // normal distance (its carry, scaled by TEE_AIM_CARRY). Not a solved spot: it may end in the rough,
  // a bunker or under trees (the player adjusts); validateHole only makes sure it is never a penalty.
  function teeAimPoint(i = p.clubIdx) {
    const d = (bag[i].putter ? 0 : bag[i].carry) * TUNE.TEE_AIM_CARRY;
    return { x: ball.pos.x + facing.dx * d, z: ball.pos.z + facing.dz * d };
  }
  // The lie for club i from where the ball is (S11): { maxPower, sweetScale }
  function lieOf(i = p.clubIdx) { return lieFor(bag[i], p.lie, surfaces); }
  // Phase BC: how much of the impact point's shaping the ball's lie allows (the surface's `shape`, 0..1)
  function lieShape() { return surfaces[p.lie]?.shape ?? 1; }

  // Where a dead-straight shot at `power` comes down, allowing for the hills (no wind).
  // Default power = the lie's cap, i.e. the strongest shot possible from here.
  // The aim ring, the club reach, the auto-pick and the ⚑ mark all use this one simulation.
  // (The K4 aim warning flies its own, finer steps: aimWarning below, K11.)
  function landingPoint(i, a = p.aim, power = lieOf(i).maxPower) {
    const { vel } = launchVelocity(bag[i], power, a);
    const q = { ...ball.pos };
    const h = LANDING_SIM.dt;
    for (let k = 0; k < LANDING_SIM.maxSteps; k++) {
      const x0 = q.x, z0 = q.z, above0 = q.y - terrain.heightAt(q.x, q.z);
      q.x += vel.x * h; q.y += (vel.y - G * h / 2) * h; q.z += vel.z * h; // exact for a parabola
      vel.y -= G * h;
      const above = q.y - terrain.heightAt(q.x, q.z);
      if (vel.y < 0 && above <= 0) {
        // The ball went under the ground during this step: go back to where it crossed it
        // (S12: a whole step overshoots most when the ground rises toward the ball).
        const t = above0 > 0 ? above0 / (above0 - above) : 1;
        q.x = x0 + (q.x - x0) * t; q.z = z0 + (q.z - z0) * t; q.y = terrain.heightAt(q.x, q.z);
        break;
      }
    }
    return q;
  }
  // K4 "no blind shots": does a straight shot with club i at this aim and power (default: the lie's
  // cap, the shot the yellow ring shows) hit a tree trunk, a tree's leaves or a boulder before it
  // comes down? The same flight as the ring (no wind, no curve) in the real ball's steps (K11),
  // checked against the same obstacles as the ball. Returns null (clear) or { kind: 'trunk' | 'leaves' | 'boulder' | 'stump' | 'log' | 'rock', index, x, y, z, dist, look (a rock's) }
  // where dist = meters from the ball (flat) to where it would hit. Putts: null (they roll).
  // The ⚑ and the auto-pick ignore obstacles on purpose: the warning is the information.
  const warnMemo = new Map(); // key → result, emptied by prepare()
  // BC4: `impact` (default: the player's impact point) shapes the flight like the real shot (start out,
  // curve back, the shaped loft); the centre is the straight flight, exactly as before Phase BC.
  function aimWarning(i = p.clubIdx, a = p.aim, power = lieOf(i).maxPower, impact = p.impact) {
    if (i === PUTTER || !obstacles.length) return null;
    const sh = shapedShot(i, a, power, impact);
    const key = `${i}|${a}|${power}|${ball.pos.x}|${ball.pos.z}${sh ? `|${impact.x}|${impact.y}|${p.handed}|${p.lie}` : ''}`;
    if (warnMemo.has(key)) return warnMemo.get(key);
    let value = null;
    // K11: the warning flies the ball exactly like the real one (ball.js flight: the same PHYSICS_DT
    // steps and the same update), not the ring's bigger steps, so a step can't jump over the thin
    // edge of the leaves. Until the first obstacle or the ground. About 1 ms; memoised below.
    const q = { ...ball.pos }, q0 = { x: 0, y: 0, z: 0 }, h = PHYSICS_DT;
    const n = LANDING_SIM.maxSteps * LANDING_SIM.dt / h;
    const found = hit => ({ kind: hit.kind, index: hit.o.i, x: hit.x, y: hit.y, z: hit.z, dist: dist2D(ball.pos, hit), ...(hit.kind === 'rock' && { look: obstacles[hit.o.i].look }) });
    if (!sh) {
      const { vel } = launchVelocity(bag[i], Math.max(power, MIN_POWER), a); // as resolveShot
      const { near, past } = nearLine(vel); // X14: only what the flight passes over can be hit (same answer, ~4× faster)
      for (let k = 0; k < n && !past(q); k++) {
        copy(q0, q);
        vel.y -= G * h;
        q.x += vel.x * h; q.y += vel.y * h; q.z += vel.z * h;
        const hit = firstHit(near, q0, q);
        if (hit) { value = found(hit); break; }
        if (q.y <= terrain.heightAt(q.x, q.z)) break;
      }
    } else {
      // A shaped flight bends: the obstacles near the aim line, widened by how far it strays from it
      const { dir: d } = sh, track = [], flight = shapedFlight(sh, n, track);
      let wide = 0;
      for (const pt of flight.path) wide = Math.max(wide, Math.abs((pt.x - ball.pos.x) * d.z - (pt.z - ball.pos.z) * d.x));
      const { near, past } = nearLine(d, wide);
      for (let k = 0; k < track.length && !past(q); k += 3) { // the steps that flight just took (X70: not flown twice)
        copy(q0, q);
        q.x = track[k]; q.y = track[k + 1]; q.z = track[k + 2];
        const hit = firstHit(near, q0, q);
        if (hit) { value = found(hit); break; }
      }
    }
    if (warnMemo.size > 64) warnMemo.clear();
    warnMemo.set(key, value);
    return value;
  }
  // BC4: the shot a shaped impact gives (resolveShot with a perfect timing), or null when it is not
  // shaped (the centre, a putt, a lie that removes the shaping): then everything is as before Phase BC.
  function shapedShot(i, a, power, impact = p.impact) {
    if (i === PUTTER || !impact || (impact.x === 0 && impact.y === 0)) return null;
    const shot = resolveShot({
      club: bag[i], power, acc: 0, aim: a, lie: lieOf(i), puttMax: p.puttMax, greenDecel: surfaces.green.decel,
      impact, lieShape: lieShape(), handed: p.handed,
    });
    return shot.shape ? shot : null;
  }
  // BC4: the real ball's flight (ball.js: the same PHYSICS_DT steps, no wind, no obstacles) of a shaped
  // shot until it first touches the ground. Returns { land: { x, y, z }, path: [{ x, z }] } (the ground
  // track every SHAPE_PREVIEW.every steps, from the ball to the landing).
  // `track` (optional array) is filled with x, y, z after every step, the last one before it is put on the ground.
  function shapedFlight(shot, n = LANDING_SIM.maxSteps * LANDING_SIM.dt / PHYSICS_DT, track = null) {
    const vel = { ...shot.vel }, c = shot.curve, q = { ...ball.pos }, h = PHYSICS_DT, path = [{ x: q.x, z: q.z }];
    for (let k = 0; k < n; k++) {
      vel.y -= G * h; vel.x += c.x * h; vel.z += c.z * h;
      q.x += vel.x * h; q.y += vel.y * h; q.z += vel.z * h;
      track?.push(q.x, q.y, q.z);
      const gh = terrain.heightAt(q.x, q.z);
      if (q.y <= gh) { q.y = gh; break; }
      if (k % SHAPE_PREVIEW.every === 0) path.push({ x: q.x, z: q.z });
    }
    path.push({ x: q.x, z: q.z });
    return { land: q, path };
  }
  // X14: the obstacles a straight, windless flight with this launch velocity can touch. Seen from above it
  // is a ray from the ball, so an obstacle whose footprint (trunk + ball, leaves, boulder + ball) is
  // farther than that from the ray, or behind the ball, can't be hit. A safety margin (NEAR_MARGIN)
  // keeps it conservative; the list keeps the obstacles' order, so firstHit picks the same one.
  const NEAR_MARGIN = 1;
  // BC4: `extra` widens the band (m) for a shaped flight, which strays up to that far from the ray.
  // X70: returns { near, past }: past(q) = the ball is beyond the last of them, so the flight can stop there (same
  // answer; with nothing near it doesn't start), which pays for flying two shots per aim step.
  function nearLine(vel, extra = 0) {
    const len = Math.hypot(vel.x, vel.z);
    if (!(len > 0)) return { near: obstacles, past: () => false };
    const ux = vel.x / len, uz = vel.z / len, bx = ball.pos.x, bz = ball.pos.z;
    let end = -Infinity;
    const close = (x, z, r) => {
      const ex = x - bx, ez = z - bz, along = ex * ux + ez * uz;
      const R = r + BALL_R + NEAR_MARGIN + extra;
      if (along < -R || Math.abs(ex * uz - ez * ux) > R) return false;
      end = Math.max(end, along + R);
      return true;
    };
    const near = obstacles.filter(o => o.type === 'tree'
      ? [close(o.x, o.z, o.r), close(o.canopy.x, o.canopy.z, o.canopy.rx)].some(Boolean) // (both: each moves the end)
      : close(o.x, o.z, o.reach ?? o.r)); // (reach: a log, VP2; a rock, MP2)
    return { near, past: q => (q.x - bx) * ux + (q.z - bz) * uz > end };
  }
  // X70: the power (0..the lie's cap) at which a straight, windless shot with club i, aimed at the default aim
  // point, stops there: pinPower's answer found with a handful of played-out shots (within FLAG_POWER.tol m) instead
  // of ~30, and worked out ONCE per club and shot, never per aim step (a played-out shot costs milliseconds, X14).
  // So it doesn't move when the player turns the aim: the same swing, pointed elsewhere. null = the putter, or the
  // target is out of reach with this club from this lie. `shots` = how many shots it may play out now: the game asks
  // for one per frame, so a club change doesn't hitch on a phone; undefined = not known yet, ask again.
  const flagMemo = new Map(); // club and target → the search { want, a, k, lo, hi, ... value, done }, emptied by prepare()
  function flagPower(i = p.clubIdx, shots = Infinity) {
    if (i === PUTTER) return null;
    const key = `${i}|${ball.pos.x}|${ball.pos.z}|${p.target.x}|${p.target.z}|${chipShort()}`;
    let f = flagMemo.get(key);
    if (!f) flagMemo.set(key, f = { want: Math.max(0, targetDist() - chipShort()), a: aimAt(ball.pos, p.target), k: 0, side: 0, value: null, done: false });
    for (let n = 0; n < shots && !f.done; n++) flagStep(i, f);
    return f.done ? f.value : undefined;
  }
  // One played-out shot of that search: first the cap (short of the target = out of reach), then between "no swing" and
  // the cap, on the straight line through both ends; an end that stays put twice counts half (it closes in faster).
  function flagStep(i, f) {
    const first = f.k++ === 0, pw = first ? lieOf(i).maxPower : (f.lo * f.eHi - f.hi * f.eLo) / (f.eHi - f.eLo);
    const e = dist2D(ball.pos, restPoint(i, f.a, pw)) - f.want; // m past the target
    if (first) {
      if (e < -FLAG_POWER.tol) { f.done = true; return; }
      Object.assign(f, { lo: 0, eLo: -f.want, hi: pw, eHi: e, best: e, value: pw });
    } else {
      if (Math.abs(e) < Math.abs(f.best)) { f.best = e; f.value = pw; }
      if (e < 0) { f.lo = pw; f.eLo = e; if (f.side < 0) f.eHi /= 2; f.side = -1; }
      else { f.hi = pw; f.eHi = e; if (f.side > 0) f.eLo /= 2; f.side = 1; }
    }
    f.done = Math.abs(f.best) <= FLAG_POWER.tol || f.k > FLAG_POWER.iters;
  }
  // The warning the player sees (X70): the aimed line at full power (the lie's cap, the shot of the aim marker, S22)
  // AND at the power that takes this club to the target (flagPower). null = both clear, or the putter. Else the hit
  // (aimWarning) of the shot to the target when that one hits, else of the full shot, with
  //   at: 'pin' (only the shot to the target hits) | 'full' (only full power) | 'both'
  //   power: the power of the shot whose hit this is
  //   to: p.targetKind (what the shot is played to; for the hint's words)
  // shots: see flagPower; while its power is not known yet, only full power counts.
  let shownMemo = null;
  function shotWarning(i = p.clubIdx, a = p.aim, shots = Infinity) {
    if (i === PUTTER || !obstacles.length) return null;
    const cap = lieOf(i).maxPower, soft = flagPower(i, shots), full = aimWarning(i, a, cap);
    const pin = soft == null ? null : aimWarning(i, a, soft);
    if (!full && !pin) return null;
    if (shownMemo && shownMemo.i === i && shownMemo.full === full && shownMemo.pin === pin) return shownMemo.value;
    const w = pin ?? full, value = { ...w, at: full && pin ? 'both' : pin ? 'pin' : 'full', power: pin ? soft : cap, to: p.targetKind };
    shownMemo = { i, full, pin, value };
    return value;
  }
  // X76: the first club after club i, going up in loft, that really gets over what club i hits `dist` m away on this
  // line: it carries past it and at least WARN_WORDS.minReachK of the way to the target, and played with it nothing
  // is warned (full power and the shot to the target, shotWarning's own two). Returns a function to call until it
  // answers: its bag index, null (no club does), or undefined (not known yet). One call does at most one club's
  // full-power flight and one played-out shot, so the game asks once a frame (X14).
  function clubOverSearch(i, a, dist) {
    let j = i + 1;
    const min = targetDist() * WARN_WORDS.minReachK;
    return () => {
      for (; j < PUTTER; j++) {
        const reach = clubReach(j, a);
        if (reach <= dist || reach < min) continue;
        if (aimWarning(j, a)) { j++; return undefined; }
        const soft = flagPower(j, 1);
        if (soft === undefined) return undefined;
        if (soft != null && aimWarning(j, a, soft)) { j++; return undefined; }
        return j;
      }
      return null;
    };
  }
  // The K4 check of BOTH the full-power arc and the ⚑ arc (PM on PR #33), with
  // pinPower's exact, slow answer for the current aim. Not shown to the player (shotWarning is); the mountain course's tree thinning (holes/kit/forest.js)
  // still builds its holes with it, so their trees stay where they are. Returns null, or the nearer hit
  // with `at`: 'pin' (only the ⚑ shot hits), 'full' (only the full-power shot) or 'both'.
  function treeCheck(i = p.clubIdx, a = p.aim) {
    if (i === PUTTER || !obstacles.length) return null;
    const cap = lieOf(i).maxPower;
    const full = aimWarning(i, a, cap);
    const pp = a === p.aim ? pinPower(i) : Infinity; // the ⚑ is only known for the current aim
    const pin = pp <= HUD.pinTickMax ? aimWarning(i, a, Math.min(pp, cap)) : null;
    if (!full && !pin) return null;
    const near = !full ? pin : !pin ? full : pin.dist <= full.dist ? pin : full;
    return { ...near, at: full && pin ? 'both' : pin ? 'pin' : 'full' };
  }
  // S22 (owner, playtest 1): the aim line's marker and ticks. The marker is where a straight, no-wind
  // shot at full power LANDS (the carry, hills included), or at the lie's cap when the lie caps the
  // power (rough, sand: PM on PR #53, "where the ball can actually go"; then `capped` is true).
  // The ticks are where 1/4, 2/4, 3/4 power land (POWER_SECTIONS), the same fractions as the bar's
  // sections, only those below the cap. Carry is linear in power (swing.js), so on flat ground a tick
  // sits at that fraction of the full carry. Returns null for a putt, else
  // { x, y, z, power, capped, dist (m, flat), rise (m, landing minus ball), ground: 'flat' | 'up' | 'down',
  //   hazard, ticks: [{ frac, x, y, z, dist }] }.
  // S23: `hazard` = { id, name } when the marker lands on a penalty surface (water, out of bounds; the
  // hole's own surface table, so an override counts), else null. Where it LANDS, like the marker: a
  // ball that lands short and runs in is not flagged (the player reads the roll). Memoised per club, aim and ball spot (the HUD asks every frame).
  // BC4 (owner: "no surprises"): with an impact point off the centre the marker and the ticks are where
  // the SHAPED shot lands (the real ball's flight, no wind), and the value also has `shape`: the
  // full-power shot's ground track { path: [{ x, z }] from the ball to the landing, roll: [{ x, z }]
  // from the landing to where it stops, rest: { x, y, z, end } }, so the aim line shows the curve out
  // and back and the run-out. A centre hit gives exactly the S22 value (no `shape`).
  let marksMemo = null;
  function aimMarks(i = p.clubIdx, a = p.aim, impact = p.impact) {
    if (i === PUTTER) return null;
    const cap = lieOf(i).maxPower;
    const power = Math.min(cap, 1), sh = shapedShot(i, a, power, impact);
    const key = `${i}|${a}|${ball.pos.x}|${ball.pos.z}|${cap}|${TUNE.AIM_FLAT_RISE}${sh ? `|${impact.x}|${impact.y}|${p.handed}|${p.lie}` : ''}`;
    if (marksMemo?.key === key) return marksMemo.value;
    const shape = sh ? shapeRun(sh) : null;
    const end = shape ? shape.land : landingPoint(i, a, power), rise = end.y - ball.pos.y;
    const ticks = [];
    for (let k = 1; k < POWER_SECTIONS; k++) {
      const frac = k / POWER_SECTIONS;
      if (frac >= power - 1e-9) break;
      const q = sh ? shapedFlight(shapedShot(i, a, frac, impact)).land : landingPoint(i, a, frac);
      ticks.push({ frac, x: q.x, y: q.y, z: q.z, dist: dist2D(ball.pos, q) });
    }
    const flat = TUNE.AIM_FLAT_RISE;
    const value = {
      x: end.x, y: end.y, z: end.z, power, capped: power < 1, dist: dist2D(ball.pos, end), rise,
      ground: rise >= flat ? 'up' : rise <= -flat ? 'down' : 'flat', hazard: penaltyAt(end), ticks,
    };
    if (shape) value.shape = { path: shape.path, roll: shape.roll, rest: shape.rest };
    marksMemo = { key, value };
    return value;
  }
  // BC4 (PM on PR #68): where this shot first comes down with no wind, for the flight camera: the SHAPED
  // landing (the real ball's flight) when the impact is off the centre, else exactly landingPoint.
  function flightLanding(i = p.clubIdx, a = p.aim, power = lieOf(i).maxPower, impact = p.impact) {
    const sh = shapedShot(i, a, power, impact);
    return sh ? shapedFlight(sh).land : landingPoint(i, a, power);
  }
  // BC4: a shaped shot played out on the second ball (restPoint's: no wind, no obstacles, its own
  // random numbers restarted), recording the ground track. Returns { land, path, roll, rest }.
  function shapeRun(shot) {
    simRng.reseed(LANDING_SIM.restSeed);
    copy(simBall.pos, ball.pos);
    simBall.launch(shot);
    const path = [{ x: ball.pos.x, z: ball.pos.z }], roll = [];
    let land = null, end = null;
    for (let k = 0; simBall.moving; k++) {
      const ev = simBall.step(PHYSICS_DT), q = simBall.pos;
      if (isShotEnd(ev)) end = ev;
      if (!land && (ev?.type === 'landed' || !simBall.moving)) {
        land = { x: q.x, y: q.y, z: q.z }; path.push({ x: q.x, z: q.z }); roll.push({ x: q.x, z: q.z }); k = 0;
      } else if (k % SHAPE_PREVIEW.every === 0) (land ? roll : path).push({ x: q.x, z: q.z });
    }
    const q = simBall.pos;
    roll.push({ x: q.x, z: q.z });
    return { land, path, roll, rest: { x: q.x, y: q.y, z: q.z, end: end?.type ?? null } };
  }
  function penaltyAt(q) {
    const sf = surfaces[terrain.surfaceAt(q.x, q.z)];
    return sf?.penalty ? { id: sf.id, name: sf.name } : null;
  }
  function clubReach(i = p.clubIdx, a = p.aim) { return i === PUTTER ? p.puttMax : dist2D(ball.pos, landingPoint(i, a)); }

  // Where a dead-straight shot at `power` comes to REST (S15): the real ball physics (flight, bounces,
  // roll, slopes, cup, the same PHYSICS_DT steps) on a second ball, with no wind and its own random
  // numbers restarted each time, so the real ball, the wind and the game's RNG are untouched.
  // `power` may be above the lie's cap (the ⚑ search looks past it). Water or out of bounds: where the
  // ball went in. Holed: the cup. Returns { x, y, z, end } (end = the event that ended the shot).
  const simWind = v3(), simRng = createRng(LANDING_SIM.restSeed);
  const simBall = createBall({ terrain, surfaces, cup, wind: simWind, rng: simRng }); // no obstacles: the ⚑ ignores them (K4), and the flagstick too (FL1)
  const NO_CAP = { maxPower: Infinity, sweetScale: 1 };
  function restPoint(i, a = p.aim, power = lieOf(i).maxPower) {
    simRng.reseed(LANDING_SIM.restSeed);
    copy(simBall.pos, ball.pos);
    simBall.launch(resolveShot({ club: bag[i], power, acc: 0, aim: a, lie: NO_CAP, puttMax: p.puttMax, greenDecel: surfaces.green.decel }));
    let end = null;
    while (simBall.moving) { const ev = simBall.step(PHYSICS_DT); if (isShotEnd(ev)) end = ev; }
    return { x: simBall.pos.x, y: simBall.pos.y, z: simBall.pos.z, end: end?.type ?? null };
  }

  // The ⚑ mark on the meter: the power at which a straight shot with no wind finishes at the default
  // aim point (S18: the green centre, the tee target, the cup for a chip or a putt).
  // S15: it simulates the whole shot to where the ball comes to rest (restPoint), so a long club's run
  // out is included (before, it aimed the landing 95% of the way and a 3 Wood ran 7–11 m past).
  // It is on the meter's 0..1 scale: above the lie's cap it sits in the grayed-out part (= out of reach
  // with this club from here). Found by bisection. The HUD asks for it on every aim change, so the
  // answer is kept for the same club, aim, ball and target, until the next prepare().
  let pinMemo = null;
  // PM on PR #31 ("harder is much better", no free chip-ins): a chip or pitch at the cup from within
  // CHIP_AIM_RANGE has its ⚑ CHIP_FLAG_SHORT meters short of the cup, so a perfect ⚑ chip leaves a
  // short putt and holing it means adding power on purpose. Putts and everything else: 0.
  function chipShort() {
    const atCup = p.targetKind === 'chip' || p.targetKind === 'cup';
    return atCup && distToCup() <= TUNE.CHIP_AIM_RANGE ? TUNE.CHIP_FLAG_SHORT : 0;
  }
  function pinPower(i = p.clubIdx) {
    if (i === PUTTER) return (puttPlaysLike() + PUTT.pinTickExtra) / p.puttMax;
    const key = `${i}|${p.aim}|${ball.pos.x}|${ball.pos.z}|${p.target.x}|${p.target.z}|${chipShort()}`;
    if (pinMemo?.key === key) return pinMemo.value;
    const want = Math.max(0, targetDist() - chipShort());
    const restAt = pw => dist2D(ball.pos, restPoint(i, p.aim, pw));
    // Bracket first with the cheap landing simulation: the power that only CARRIES all the way is
    // (almost always) enough to finish there, because the ball runs on after it lands. Only when it
    // isn't (it rolls back off a slope) does the search look up to pinMaxPower.
    const carryAt = pw => dist2D(ball.pos, landingPoint(i, p.aim, pw));
    let lo = 0, hi = LANDING_SIM.pinMaxPower, value;
    if (carryAt(hi) >= want) {
      for (let k = 0; k < LANDING_SIM.pinIters; k++) { const mid = (lo + hi) / 2; if (carryAt(mid) < want) lo = mid; else hi = mid; }
      lo = 0;
      if (restAt(hi) < want) hi = LANDING_SIM.pinMaxPower;
    }
    if (restAt(hi) < want) value = hi; // far out of reach: the HUD hides the mark
    else {
      for (let k = 0; k < LANDING_SIM.restIters; k++) {
        const mid = (lo + hi) / 2;
        if (restAt(mid) < want) lo = mid; else hi = mid;
      }
      value = hi;
      // Where the finish jumps over the target (a ball that lands on a bank rolls back, a little more
      // power carries onto the top and runs on), no power finishes there. Then take the closest of:
      // just short of the jump, just past it, and the landing rule from before S15 (land
      // AUTO_CLUB_REACH of the way).
      const miss = pw => Math.abs(restAt(pw) - want);
      if (miss(value) > LANDING_SIM.restTol) {
        let a = 0, b = LANDING_SIM.pinMaxPower;
        for (let k = 0; k < LANDING_SIM.pinIters; k++) { const mid = (a + b) / 2; if (carryAt(mid) < want * AUTO_CLUB_REACH) a = mid; else b = mid; }
        for (const pw of [lo, b]) if (miss(pw) < miss(value)) value = pw;
      }
    }
    pinMemo = { key, value };
    return value;
  }
  // Putts: a slope adds or removes "distance" (uphill plays longer)
  function puttPlaysLike() { return distToCup() + ROLL_G * (cup.y - ball.pos.y) / surfaces.green.decel; }

  // Get ready for the next shot from wherever the ball is: lie, default aim (S18), putt range, auto club.
  // `spot` (optional, K9: a designer scenario's `aimAt`) replaces the default aim point for this one
  // shot: the aim, the ⚑ and the auto-pick all use it (kind 'spot').
  function prepare(spot = null) {
    p.next = null;
    p.impact = CENTRE; // Phase BC: the impact point resets to the centre every shot
    pinMemo = null; marksMemo = null; shownMemo = null; warnMemo.clear(); flagMemo.clear(); // a new shot (or new tunables): work the ⚑ and the K4 warning out again
    set(ball.vel, 0, 0, 0); ball.phase = 'rest';
    ball.pos.y = terrain.heightAt(ball.pos.x, ball.pos.z);
    p.lie = terrain.surfaceAt(ball.pos.x, ball.pos.z);
    const d = distToCup();
    p.puttMax = Math.min(PUTT.rangeMax, Math.max(PUTT.rangeMin, Math.round(Math.max(d, puttPlaysLike()) * PUTT.rangeK)));
    if (spot || defaultTarget().kind !== 'tee') {
      const t = spot ? { kind: 'spot', x: spot.x, z: spot.z } : defaultTarget();
      setTarget(t);
      p.aim = aimAt(ball.pos, p.target);
      // The auto-pick (S13) for the default aim's distance (S18): see clubs.pickClub
      p.clubIdx = pickClub(bag, { lie: p.lie, dist: targetDist(), cupDist: d, reach: i => clubReach(i) });
      if (p.lie === 'sand') p.clubIdx = overTheLip(p.clubIdx);
    } else {
      // S21 tee shot: aim straight along the facing. The auto-pick reaches the landing area (aimTarget)
      // or, on a par 3, the green; then the aim point sits at that club's carry on the line (and
      // moves with the club the player picks, setClub).
      p.aim = aimAt({ x: 0, z: 0 }, { x: facing.dx, z: facing.dz });
      const far = dist2D(ball.pos, teeReachPt);
      p.clubIdx = pickClub(bag, { lie: p.lie, dist: far, cupDist: d, reach: i => clubReach(i) });
      setTarget(defaultTarget());
    }
  }
  // X71: a low club can fly straight into the bunker's own lip, which clubReach doesn't see (landingPoint only looks for
  // the ground once the ball comes down). From sand the auto-pick moves up to the first club that gets out.
  function overTheLip(i) {
    for (let j = i; j < PUTTER; j++) if (!hitsRise(j)) return j;
    return i;
  }
  // Does a straight full shot (the lie's cap) with club i run into the ground within LIP_NEAR m, still climbing? (The
  // real ball's steps. Farther off it is a hillside, a normal landing.)
  function hitsRise(i, a = p.aim) {
    const { vel } = launchVelocity(bag[i], lieOf(i).maxPower, a), q = { ...ball.pos }, h = PHYSICS_DT;
    while (vel.y > 0 && dist2D(ball.pos, q) < LIP_NEAR) {
      vel.y -= G * h;
      q.x += vel.x * h; q.y += vel.y * h; q.z += vel.z * h;
      if (q.y <= terrain.heightAt(q.x, q.z)) return true;
    }
    return false;
  }
  function setTarget(t) {
    p.targetKind = t.kind;
    set(p.target, t.x, terrain.heightAt(t.x, t.z), t.z);
  }

  // The player's choices while aiming, always through these (A8): the club index is clamped to the bag.
  // On the tee (S21) the default aim point is at the club's distance, so it follows the club.
  function setClub(i) {
    p.clubIdx = Math.min(Math.max(Math.round(i), 0), PUTTER);
    if (p.targetKind === 'tee') setTarget(defaultTarget());
    return p.clubIdx;
  }
  function setAim(a) { if (Number.isFinite(a)) p.aim = a; return p.aim; }
  // Phase BC: where the club will hit the ball, { x, y } kept inside the unit disc (core/shape.js).
  // A putt ignores it (S14: putts stay straight); the game hides the ball icon then.
  function setImpact(pt) { p.impact = Object.freeze(clampImpact(pt)); return p.impact; }

  // A finished swing from the meter { power, acc, outcome }: hit it. This is the only way to hit the
  // ball (Gate A A8). A cancelled swing does nothing (no stroke), and nothing happens while the ball
  // is moving, before proceed() or after the hole is over. Returns the resolved shot, or null.
  function swing(result) {
    if (!result || result.outcome === 'cancel' || !p.canSwing) return null;
    return launch(result.power, result.acc, result.outcome ?? 'normal');
  }
  // Shorthand for tests and tools: swing({ power, acc, outcome }).
  function hit(power, acc, outcome = 'normal') { return swing({ power, acc, outcome }); }

  // power 0..1, acc = meter value at the 3rd click, outcome from the meter. Returns the resolved shot.
  function launch(power, accuracy, outcome) {
    p.strokes++;
    copy(lastPos, ball.pos);
    const shot = resolveShot({
      club: p.club, power, acc: accuracy, aim: p.aim, lie: lieOf(),
      puttMax: p.puttMax, greenDecel: surfaces.green.decel, outcome,
      impact: p.impact, lieShape: lieShape(), handed: p.handed,
    });
    p.isPutt = shot.kind === 'putt';
    copy(p.shotDir, shot.dir);
    ball.launch(shot);
    lastShot = shot;
    acc = 0;
    return shot;
  }

  // X74: where the shot in the air will go, for the flight camera: the same physics (wind, obstacles, the same random
  // numbers) on a second ball, sampled every dt s of screen time. The real ball and the game's RNG are untouched. Call it
  // right after the swing. → { frames: [{ pos, phase ('flight' | 'roll' | 'rest'), landed }], one per dt until the ball
  // stops, filled by more(n), which works out up to n further frames and returns true once all are there }.
  let lastShot = null, path = null;
  function flightTrack(dt, max = 40) {
    const frames = [];
    if (!lastShot) return { frames, more: () => true };
    if (!path) { const r = createRng(1); path = { rng: r, ball: createBall({ terrain, surfaces, cup, wind, rng: r, obstacles, pole }) }; }
    const b = path.ball, speed = p.isPutt ? 1 : TUNE.FLIGHT_SPEEDUP;
    path.rng.reseed(rng.state());
    copy(b.pos, lastPos);
    b.launch(lastShot);
    let t = 0, left = 0, landed = false;
    function more(n = Infinity) {
      for (; n > 0 && t < max && b.moving; n--, t += dt) {
        for (left += dt * speed; left >= PHYSICS_DT && b.moving; left -= PHYSICS_DT) if (b.step(PHYSICS_DT)?.type === 'landed') landed = true;
        frames.push({ pos: { x: b.pos.x, y: b.pos.y, z: b.pos.z }, phase: b.phase, landed });
      }
      return t >= max || !b.moving;
    }
    return { frames, more };
  }
  // X74: the shot just hit, roughly: where from, which way, and how far it can get at most (m; level, no drag, plus room
  // for downhill, wind and roll)
  function flightReach() { return { from: { x: lastPos.x, z: lastPos.z }, reach: lastShot ? (lastShot.vel.x ** 2 + lastShot.vel.y ** 2 + lastShot.vel.z ** 2) / G * 1.3 + 30 : 0 }; }

  // One fixed physics step. A penalty costs a stroke here. The event that ends the shot sets p.next.
  function step() {
    const ev = ball.step(PHYSICS_DT);
    // X62: a penalty never takes the count past the limit (the 10th stroke in water still counts 10)
    if (ev && ev.type === 'penalty') { p.strokes = Math.min(p.strokes + 1, hole.maxStrokes); p.penalties++; }
    if (isShotEnd(ev)) decide(ev);
    return ev;
  }

  // The hole flow (Gate A A1): what happens after a shot ends. Holed beats the stroke limit, and
  // the stroke limit (strokes incl. penalties ≥ maxStrokes) ends the hole as "picked up".
  function decide(ev) {
    let next;
    if (ev.type === 'holed') next = 'holed';
    else if (p.pickedUp) next = 'pickedUp';
    else next = ev.type === 'penalty' ? 'returnToLast' : 'aim';
    if (next === 'holed' || next === 'pickedUp') p.finished = { holed: next === 'holed', pickedUp: next === 'pickedUp', strokes: Math.min(p.strokes, hole.maxStrokes), penalties: p.penalties, par: hole.par };
    p.next = next;
    return next;
  }

  // Carry out p.next: get the next shot ready ('aim' from where the ball stopped, 'returnToLast'
  // after a penalty). When the hole is over it changes nothing. Returns what it did (the old p.next).
  function proceed() {
    const n = p.next;
    if (n === 'aim') prepare();
    else if (n === 'returnToLast') returnToLastPos();
    return n;
  }

  // Advance by `realDt` seconds of real time using the fixed-step accumulator: only whole
  // PHYSICS_DT steps are taken and the remainder waits for the next frame, so the same shot
  // ends in the same place at any frame rate. Returns the events of this frame, in order.
  function advance(realDt) {
    const events = [];
    if (!ball.moving) return events;
    acc += realDt * (p.isPutt ? 1 : TUNE.FLIGHT_SPEEDUP);
    while (acc >= PHYSICS_DT && ball.moving) {
      acc -= PHYSICS_DT;
      const ev = step();
      if (ev) events.push(ev);
    }
    if (!ball.moving) acc = 0;
    return events;
  }

  // Skip to the end of the shot (X9): run the remaining fixed PHYSICS_DT steps now, with nothing
  // drawn. These are exactly the steps advance() would take frame by frame (no step depends on the
  // frame time), so a skipped shot ends exactly where a watched one does: same spot, strokes, lip-outs
  // and p.next. Returns the events, in order (the game shows them as it would have). Nothing happens
  // when the ball isn't moving.
  function skip(maxSteps = 1e7) {
    const events = [];
    for (let i = 0; i < maxSteps && ball.moving; i++) {
      const ev = step();
      if (ev) events.push(ev);
    }
    acc = 0;
    return events;
  }

  // After a penalty: back to where the shot was hit from.
  function returnToLastPos() { copy(ball.pos, lastPos); prepare(); }

  // Slope under the ball relative to the aim, in percent: along > 0 = uphill, side > 0 = breaks left.
  function slope() {
    const g = terrain.gradAt(ball.pos.x, ball.pos.z);
    const d = dirFromAim(p.aim), r = rightFromAim(p.aim);
    return { along: (g.x * d.x + g.z * d.z) * 100, side: (g.x * r.x + g.z * r.z) * 100 };
  }

  // Headless: run the current shot to the end. Returns the last event.
  function simulate(maxSteps = 1e6) {
    for (let i = 0; i < maxSteps && ball.moving; i++) {
      const ev = step();
      if (isShotEnd(ev)) return ev;
    }
    return null;
  }

  return p;
}
