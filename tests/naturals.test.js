// VP2 / VG5: the meadow's natural pieces in play (DESIGN §4 "The great oak, the stump and the log", docs/art/meadow-props/
// SPEC.md): the pieces against the artist's reference, the fields and their checks, the lying collider of the log from every
// side (no ball inside it, none stuck, no energy won), the stump and the oak, the aim warning, what small props, shadows,
// trees and the minimap make of them, when they go see-through, and the dev spot with its shots.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY } from '../src/biomes/library.js';
import { BIOMES, resolveBiome } from '../src/biomes/dev-index.js';
import { holeTreeLooks, minimapColours, pieceColours, validateBiomeSet } from '../src/core/biome.js';
import { NATURALS, OAK_SWING, SEE_THROUGH, OBSTACLE_SLIDE, G, BALL_R, WARN_MARK } from '../src/core/config.js';
import { makeColliders, lieLog, solidGap } from '../src/core/obstacles.js';
import { naturalShape, naturalOf, placeNatural, naturalThings, naturalShadow, clearOfNaturals, greatOak, hollowStump, hollowLog } from '../src/core/naturals.js';
import { segmentHit, pieceTriangles, seeThrough, cameraIn, fadeTo } from '../src/core/seeThrough.js';
import { oakSwingAngle } from '../src/core/motion.js';
import { NATURAL_PIVOTS } from '../src/core/meadowPropShapes.js';
import { createHolePlay } from '../src/core/play.js';
import { createShotEvents } from '../src/core/events.js';
import { createRng } from '../src/core/rng.js';
import { validateHole } from '../src/core/validate.js';
import { estimateTriangles } from '../src/core/triEstimate.js';
import { DEV_HOLES, HOLES, checkHoleLooks, getHole, readyHole } from '../src/holes/sets.js';
import { DEV_SCENARIOS } from '../src/holes/scenarios.js';
import { DEV_NATURALS_ID } from '../src/holes/dev/dev-naturals.js';
import { PIECES } from '../docs/art/meadow-props/pieces.js';
import { warnMarkFit } from '../src/core/warnMarker.js';
import { edgeStrips, restoreEdge } from '../src/core/ground.js';
import { testHole, FULL } from './helpers.js';
import { contactFit } from './drawnFit.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
// SPEC §1: triangles, size
const SPEC = { greatOak: [616, 1.5], hollowStump: [190, 0.9], hollowLog: [256, 0.8] };

test('the three pieces are the artist\'s: every vertex, triangle, weight, slot and size, and the swing', () => {
  assert.deepEqual(Object.keys(LIBRARY.naturals), Object.keys(SPEC));
  for (const [id, [tris, size]] of Object.entries(SPEC)) {
    const piece = LIBRARY.naturals[id], shape = naturalShape(id), ref = PIECES[id].build();
    assert.equal(shape.tris, tris, id); assert.equal(piece.tris, tris, id);
    assert.equal(shape.size, size, id); assert.equal(piece.size, size, id); assert.equal(PIECES[id].size, size, id);
    assert.deepEqual(piece.scale, [...NATURALS.scale], id); assert.deepEqual({ ...piece.slots }, PIECES[id].slots, id);
    assert.deepEqual(Object.keys(shape.parts), Object.keys(ref), id);
    for (const [name, list] of Object.entries(ref)) {
      const part = shape.parts[name];
      assert.deepEqual(part.positions, list.flatMap(p => p.positions), `${id} ${name}`); assert.deepEqual(part.w, list.flatMap(p => p.w), `${id} ${name}`);
      assert.deepEqual(part.lo, list.flatMap(p => p.w.map(() => p.lo))); assert.deepEqual(part.hi, list.flatMap(p => p.w.map(() => p.hi)));
    }
  }
  assert.deepEqual([...NATURAL_PIVOTS.greatOak.swing], [6.4, 6.7, 0.8]); // SPEC §5
});

test('the swing: 3.6 s a swing, 0.05 rad in calm air to 0.16 in a strong wind', () => {
  assert.equal(oakSwingAngle(0, 0, OAK_SWING), 0);
  near(oakSwingAngle(0.9, 0, OAK_SWING), 0.05, 1e-12, 'calm'); near(oakSwingAngle(0.9, 1, OAK_SWING), 0.16, 1e-12, 'windy');
  near(oakSwingAngle(0.9 + 3.6, 0.5, OAK_SWING), oakSwingAngle(0.9, 0.5, OAK_SWING), 1e-12, 'the period');
});

// ---- the fields ----
const vh = (obstacles, extra = {}) => validateHole({ ...getHole(DEV_NATURALS_ID), obstacles, ...extra });
test('the kit writes the fields; validateHole takes them at any turn and scale 0.9–1.15', () => {
  assert.deepEqual(hollowLog(1, 2, { turn: 0.5, scale: 1.1 }), { type: 'log', x: 1, z: 2, turn: 0.5, scale: 1.1 });
  assert.deepEqual(hollowStump(1, 2), { type: 'stump', x: 1, z: 2 });
  const o = greatOak(1, 2, { scale: 1.1 });
  near(o.trunkR, 1.9 * 1.1, 1e-12, 'trunkR'); near(o.canopyR, 16 * 1.1, 1e-12, 'canopyR'); assert.equal(o.look, 'greatOak');
  for (const scale of [0.9, 1, 1.15]) for (const turn of [0, 1, -2]) vh([greatOak(-24, -112, { turn, scale }), hollowStump(-9, -66, { turn, scale, onFairway: true }), hollowLog(9, -78, { turn, scale, onFairway: true })]);
  for (const make of [greatOak, hollowStump, hollowLog]) checkHoleLooks({ ...HOLES['mdw-13'], id: 'x', obstacles: [make(0, 0)] });
});

test('validateHole says plainly what is wrong with one', () => {
  const log = (o = {}) => ({ type: 'log', x: 9, z: -78, onFairway: true, ...o });
  assert.throws(() => vh([log({ scale: 1.3 })]), /scale must be 0.9–1.15/);
  assert.throws(() => vh([log({ turn: 'x' })]), /turn must be a number, in radians/);
  assert.throws(() => vh([log({ r: 2 })]), /unknown key "r"/);
  assert.throws(() => vh([{ ...greatOak(-24, -112), canopyR: 9 }]), /canopyR must be 16 at scale 1 \(got 9\)/);
  assert.throws(() => vh([{ ...greatOak(-24, -112), scale: 1.1 }]), /at scale 1.1/);
  assert.throws(() => vh([log({ x: 4, z: -64, onFairway: undefined })]), /onFairway: true/);
  assert.throws(() => vh([hollowLog(-9, -240)]), /on the (green|fringe)/);
  assert.throws(() => vh([hollowLog(19, -240)]), /part of the log is on the (green|fringe)/); // its middle is not
  assert.throws(() => vh([log()], { heightAt: x => 0.5 * x }), /rises 50 % along it \(at most 30 %\)/);
  assert.throws(() => vh([log()], { heightAt: x => 1.2 * Math.sin(x) }), /too uneven/);
});

// ---- the lying collider ----
const GROUNDS = {
  flat: () => 0, slope: (x, z) => 0.18 * x - 0.1 * z, across: (x, z) => -0.25 * z,
  bumpy: (x, z) => 0.25 * Math.sin(x / 3) * Math.cos(z / 4) + 0.05 * x,
};
test('the log: 1.65 m up on flat ground, 3.45 m high, 15.2 m long; it lies along a slope and leaves no gap under its line', () => {
  const flat = lieLog({ x: 3, z: -4, turn: 0.7 }, GROUNDS.flat);
  near(flat.y, 1.65, 1e-12, 'axis'); near(flat.y + flat.r, 3.45, 1e-12, 'top'); near(flat.reach, Math.hypot(7.6, 1.8), 1e-12, 'reach');
  near(flat.b.x - 3, 7.6 * Math.cos(0.7), 1e-12, 'end x'); near(flat.b.z + 4, -7.6 * Math.sin(0.7), 1e-12, 'end z');
  for (const h of Object.values(GROUNDS)) for (const turn of [0, 0.6, 1.57, 2.9, 4.4]) for (const scale of [0.9, 1.15]) {
    const l = lieLog({ x: 0, z: -20, turn, scale }, h);
    for (let t = 0; t <= 1; t += 0.05) {
      const x = l.a.x + (l.b.x - l.a.x) * t, y = l.a.y + (l.b.y - l.a.y) * t, z = l.a.z + (l.b.z - l.a.z) * t;
      assert.ok(y - l.r / Math.cos(l.pitch) <= h(x, z) + 0.02, `gap under it at ${t}`);
    }
  }
});

// What you see is what the ball hits (the owner's round on PR #315)
test('at the ground the solid fits the drawing: a ball is never more than 0.12 m inside the wood, nor stopped more than 0.15 m short of it', () => {
  const steps = FULL ? 360 : 40, holes = FULL ? Object.entries(GROUNDS) : [['slope', GROUNDS.slope]];
  for (const make of [greatOak, hollowStump, hollowLog]) for (const [name, h] of holes) for (const [turn, scale] of [[0, 1], [0.8, 1.15]]) {
    const aims = make === hollowLog ? [0, 0.3, -0.6, 0.9, -1.05] : [0, 0.3, -0.6, 0.9, -1.3], fit = contactFit(make(3, -20, { turn, scale }), h, { steps, aims }), what = `${make.name} ${name} ${JSON.stringify(fit)}`;
    assert.ok(fit.stops > steps * 3, what); assert.ok(fit.in < 0.12, what); assert.ok(fit.off < 0.15, what);
  }
});

test('balls at the log, the stump and the oak\'s foot from every side, height and speed: never inside, never stuck, no energy won', () => {
  const r = createRng(5), N = FULL ? 4000 : 500, seen = { log: 0, stump: 0, tree: 0, air: 0, roll: 0, top: 0 };
  for (const [name, h] of Object.entries(GROUNDS)) for (let i = 0; i < N; i++) {
    const make = [hollowLog, hollowStump, greatOak][i % 3], turn = r() * 6.28, scale = 0.9 + 0.25 * r();
    const hole = testHole({ surfaceAt: () => (i % 3 || name !== 'flat' ? 'rough' : 'green'), heightAt: h, obstacles: [make(0, -20, { turn, scale })], cup: { x: 500, z: 500 } });
    const play = createHolePlay(hole, { seed: i }), [o] = play.obstacles, b = play.ball, { type } = o, gap = () => Math.min(type !== 'log' && b.pos.y >= o.top - 1e-6 ? 1 : solidGap(o, b.pos), ...(o.roots ?? []).map(q => solidGap(q, b.pos)));
    const a = r() * 6.28, d = i % 5 === 0 ? 5 + r() * 5 : 9 + r() * 10, x = Math.cos(a) * d, z = -20 + Math.sin(a) * d, roll = i % 4 === 0;
    b.pos.x = x; b.pos.z = z; b.pos.y = h(x, z) + (roll ? 0 : r() * 8);
    const tx = (r() - 0.5) * 12, tz = -20 + (r() - 0.5) * 6, l = Math.hypot(tx - x, tz - z), speed = roll ? 1 + r() * 14 : 3 + r() * 67, up = (r() - 0.6) * 20;
    if (gap() < 0) continue;
    b.launch({ kind: roll ? 'putt' : 'full', vel: { x: (tx - x) / l * speed, y: roll ? 0 : up, z: (tz - z) / l * speed }, curve: { x: 0, y: 0, z: 0 }, spinFactor: 1 });
    const what = `${name} ${type} #${i}`, energy = () => 0.5 * (b.vel.x ** 2 + b.vel.y ** 2 + b.vel.z ** 2) + G * b.pos.y;
    let t = 0;
    for (; b.moving && t < 240 * 60; t++) {
      const e0 = energy(), was = b.phase, ev = play.step();
      if (ev?.type === 'hitObstacle') { seen[type]++; seen[was === 'roll' ? 'roll' : 'air']++; if (b.pos.y > h(b.pos.x, b.pos.z) + 2) seen.top++; }
      assert.ok(gap() > -0.005, `${what}: ${(-gap()).toFixed(3)} m inside it`);
      // the push off its top (OBSTACLE_SLIDE, as on a boulder) and a few mm
      // out of the wood it only skimmed are all that may add a little
      if (was === 'flight' && b.phase === 'flight') assert.ok(energy() - e0 <= 0.5 * OBSTACLE_SLIDE ** 2 + 0.2, `${what}: won ${(energy() - e0).toFixed(3)}`);
    }
    assert.ok(!b.moving, `${what}: still moving after 60 s`);
    assert.ok(b.pos.y - h(b.pos.x, b.pos.z) < 0.01, `${what}: came to rest ${(b.pos.y - h(b.pos.x, b.pos.z)).toFixed(2)} m above the ground`);
  }
  assert.ok(Object.values(seen).every(n => n > 20), JSON.stringify(seen));
});

const fly = (hole, pos, vel) => { const p = createHolePlay(hole, { seed: 1 }); Object.assign(p.ball.pos, pos); p.ball.launch({ kind: 'full', vel, curve: { x: 0, y: 0, z: 0 }, spinFactor: 1 }); return p; };
test('a low ball bounces back off the log and keeps as much speed as off a tree trunk; one over it touches nothing', () => {
  const back = o => {
    const p = fly(testHole({ surfaceAt: () => 'rough', obstacles: [o] }), { x: 0, y: 1.5, z: -8 }, { x: 0, y: 0.5, z: -40 });
    for (let i = 0; i < 400; i++) { const ev = p.step(); if (ev?.type === 'hitObstacle') return { kind: ev.kind, v: Math.hypot(p.ball.vel.x, p.ball.vel.y, p.ball.vel.z), z: p.ball.vel.z }; }
    return null;
  };
  const log = back(hollowLog(0, -20)), tree = back({ type: 'tree', x: 0, z: -20, trunkR: 1.8, trunkH: 9, canopyR: 3, canopyH: 4 }), stump = back(hollowStump(0, -20));
  assert.equal(log.kind, 'log'); assert.equal(tree.kind, 'trunk'); assert.equal(stump.kind, 'stump');
  near(log.v, tree.v, 0.6, 'speed left'); near(stump.v, tree.v, 0.6, 'speed left'); assert.ok(log.z > 5 && stump.z > 5);
  const over = fly(testHole({ surfaceAt: () => 'rough', obstacles: [hollowLog(0, -20)] }), { x: 0, y: 3.7, z: -8 }, { x: 0, y: 1, z: -40 }), kinds = [];
  while (over.ball.moving) { const ev = over.step(); if (ev) kinds.push(ev.type); }
  assert.ok(!kinds.includes('hitObstacle') && over.ball.pos.z < -40);
});

test('the shot events and the aim warning know the log, end to end, and the stump', () => {
  const p = createHolePlay(readyHole(getHole(DEV_NATURALS_ID)), { seed: 1 });
  assert.deepEqual(createShotEvents().ball(p, { type: 'hitObstacle', kind: 'log', index: 2 }), [['hit', { kind: 'log', index: 2 }]]);
  // 7 m from the middle of a log lying across the line: only its reach says it is near
  const hole = testHole({ surfaceAt: () => 'fairway', obstacles: [hollowLog(6.8, -14)], cup: { x: 0, z: -200 }, map: { x0: -50, x1: 50, z0: -250, z1: 50 } });
  const low = createHolePlay(hole, { seed: 1 }); low.reset({ ball: { x: 0, z: -11 }, strokes: 1, wind: { x: 0, z: 0 } }); low.setAim(0);
  const w = low.shotWarning(0);
  assert.equal(w?.kind, 'log'); assert.ok(w.dist < 5);
});

// ---- what else reads the obstacles ----
test('any set draws them in its own colours, no set can pick them, and the other trees keep their looks', () => {
  for (const id of ['meadow-day', 'alpine-day', 'island-day']) {
    const set = BIOMES[id];
    for (const [piece, { slots }] of Object.entries(LIBRARY.naturals)) for (const [slot, key] of Object.entries(slots)) assert.equal(pieceColours(set, LIBRARY)('naturals', piece)[slot], set.palette[key], `${id} ${piece} ${slot}`);
    const c = minimapColours(set, LIBRARY);
    for (const k of ['oak', 'wood']) assert.match(c[k], /^#[0-9a-f]{6}$/);
  }
  assert.throws(() => validateBiomeSet({ ...BIOMES['meadow-day'], onTrees: ['greatOak'] }, LIBRARY));
  const t = (x, look) => ({ type: 'tree', x, z: 0, trunkR: 0.3, trunkH: 3, canopyR: 2, canopyH: 5, ...(look && { look }) });
  const looks = data => holeTreeLooks(makeColliders({ obstacles: data }, () => 0).filter(o => o.type === 'tree'), data, resolveBiome('alpine-day').onTrees);
  const plain = [t(1), t(2), t(3), t(4)], mixed = [t(1), greatOak(50, 0), t(2), t(3), t(4)];
  const got = looks(mixed); assert.equal(got[1], 'greatOak'); got.splice(1, 1);
  assert.deepEqual(got, looks(plain));
});

test('small props and planted trees keep clear of them, and their shadows have their shapes', () => {
  const log = hollowLog(10, -20, { turn: 0.5 }), things = naturalThings(log), L = lieLog(log, () => 0);
  for (let t = 0; t <= 1; t += 0.05) { const x = L.a.x + (L.b.x - L.a.x) * t, z = L.a.z + (L.b.z - L.a.z) * t; assert.ok(things.some(q => Math.hypot(x - q.x, z - q.z) < q.r)); }
  const s = naturalShadow(log);
  assert.equal(s.pts.length, 2); near(Math.hypot(s.pts[1][0] - s.pts[0][0], s.pts[1][1] - s.pts[0][1]), 11.6, 1e-9, 'length'); assert.ok(s.r < 2.5);
  assert.equal(naturalShadow(greatOak(0, 0)).r, 16); assert.ok(naturalShadow(hollowStump(0, 0)).r < 2.5);
  assert.equal(clearOfNaturals([{ type: 'boulder', x: 0, z: 0, r: 1 }], 4), null); // a hole without them plants as before
  const open = clearOfNaturals([greatOak(0, 0), log], 4);
  assert.ok(!open(17, 0) && !open(10, -18) && open(40, 40));
  for (const o of [greatOak(0, 0), hollowStump(0, 0), log]) assert.ok(naturalOf(o));
});

test('drawn where the ball hits: the body over its collider, feet on a slope\'s ground', () => {
  const h = GROUNDS.slope;
  for (const o of [greatOak(0, -20, { turn: 1 }), hollowStump(0, -20, { turn: 1, scale: 1.1 })]) {
    const [c] = makeColliders({ obstacles: [o] }, h), p = placeNatural(c, o, h), ref = naturalShape(p.id).parts.body.positions;
    let low = 0;
    for (let i = 0; i < ref.length; i += 3) if (ref[i + 1] <= 0) { low++; assert.ok(p.y + p.body.positions[i + 1] <= h(p.x + p.body.positions[i], p.z + p.body.positions[i + 2]) + 1e-9, `${p.id} foot in the air`); }
    assert.ok(low > 5);
  }
  // the log: its long body's corners lie within a hand of the capsule's side
  const o = hollowLog(0, -20, { turn: 0.8 }), [c] = makeColliders({ obstacles: [o] }, h), p = placeNatural(c, o, h);
  let n = 0;
  for (let i = 10; i < 30; i++) { // the two middle rings of its bark
    const q = { x: p.x + p.body.positions[i * 3], y: p.y + p.body.positions[i * 3 + 1] - BALL_R, z: p.z + p.body.positions[i * 3 + 2] };
    assert.ok(Math.abs(solidGap(c, q) + BALL_R) < 0.35, `${solidGap(c, q)}`); n++;
  }
  assert.equal(n, 20);
});

// ---- see-through ----
const S0 = { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } };
const drawn = o => { const [c] = makeColliders({ obstacles: [o] }, () => 0); return { solid: c, mesh: pieceTriangles(placeNatural(c, o, () => 0)) }; };
test('see-through: when it hides the ball, or the aim mark right behind it; solid when it only stands there', () => {
  assert.equal(segmentHit([0, 0, 0, 1, 0, 0, 0, 1, 0], { x: 0.2, y: 0.2, z: 1 }, { x: 0.2, y: 0.2, z: -1 }), 0.5);
  assert.equal(segmentHit([0, 0, 0, 1, 0, 0, 0, 1, 0], { x: 2, y: 0.2, z: 1 }, { x: 2, y: 0.2, z: -1 }), Infinity);
  const log = drawn(hollowLog(0, -20)), at = z => ({ x: 0, y: 0, z }), eye = z => ({ pos: { x: 0, y: 2.6, z }, ...S0 });
  assert.equal(seeThrough(log, eye(-14), at(-23.5)), true); // the ball on its far side
  assert.equal(seeThrough(log, eye(-10), at(-17)), false); // the ball in front of it, nothing to aim at
  assert.equal(seeThrough(log, eye(-10), at(-17), { mark: at(-90) }), true); // it hides the mark
  assert.equal(seeThrough(log, eye(7), at(0), { mark: at(-28) }), false); // 18 m on: it is what one plays over
  assert.equal(seeThrough(log, { pos: { x: 0, y: 1.5, z: -17.9 }, ...S0 }, at(-10)), true); // the camera against it
  assert.equal(cameraIn(log, { x: 0, y: 1.5, z: -17.9 }), true); assert.equal(cameraIn(log, { x: 0, y: 2.6, z: -10 }), false);
  assert.equal(seeThrough(log, eye(40), at(-23.5), { moving: true }), false); // far off while the ball flies
  const oak = drawn(greatOak(0, -20));
  assert.equal(seeThrough(oak, { pos: { x: 5, y: 14, z: -20 }, ...S0 }, at(0)), true); // the camera in its leaves
  assert.equal(seeThrough(oak, eye(7), at(0), { mark: at(-90) }), false);
});

test('see-through: once each way as the aim turns right round, and it fades (at once with Reduce motion)', () => {
  for (const [o, x, z] of [[hollowLog(0, -20), 0, -17.4], [hollowLog(0, -20, { turn: 1 }), 2, -17], [greatOak(0, -20), 1.5, -17], [hollowStump(0, -20), 0, -17]]) {
    const p = drawn(o); let was = false, changes = 0;
    for (let i = 0; i <= 1440; i++) {
      const a = i / 720 * Math.PI, f = { x: Math.sin(a), z: -Math.cos(a) }, view = { pos: { x: x - f.x * 7, y: 2.6, z: z - f.z * 7 }, right: { x: Math.cos(a), y: 0, z: Math.sin(a) }, up: S0.up };
      const on = seeThrough(p, view, { x, y: 0, z }, { mark: { x: x + f.x * 80, y: 0, z: z + f.z * 80 }, was });
      if (on !== was) changes++;
      was = on;
    }
    assert.ok(changes <= 7, `${o.type}: ${changes} changes`);
  }
  near(fadeTo(0, true, SEE_THROUGH.fade / 4, false), 0.25, 1e-12, 'fade'); assert.equal(fadeTo(0.3, true, 0.01, true), 1); assert.equal(fadeTo(0.3, false, 0.01, true), 0); assert.equal(fadeTo(0.1, false, 1, false), 0);
});

// ---- the red warning marker close up (K4) ----
test('the red marker: as it always was from normal distances, small and clear of the ball close up', () => {
  const len = Math.hypot(7, 2.6 - 0.9), tilt = { forward: { x: 0, y: -1.7 / len, z: -7 / len }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 7 / len, z: -1.7 / len } };
  const view = { pos: { x: 0, y: 2.6, z: 7 }, ...tilt }, ball = { x: 0, y: 0, z: 0 };
  for (const d of [12, 40, 150]) { const f = warnMarkFit({ x: 0, y: 6, z: -d, dist: d }, ball, view); assert.deepEqual(f, { k: 1 + d / 120, y: 6 + BALL_R, ring: 1, pole: true }); }
  const on = p => { const q = { x: p.x, y: p.y - 2.6, z: p.z - 7 }, dot = v => q.x * v.x + q.y * v.y + q.z * v.z, d = dot(tilt.forward); return [dot(tilt.right) / d, dot(tilt.up) / d, d]; };
  for (const d of [0, 0.05, 0.3, 0.8, 1.2, 2, 4]) for (const h of [0, 0.2, 1]) for (const x of [0, 0.1]) {
    const w = { x, y: h, z: -d, dist: d }, f = warnMarkFit(w, ball, view), [bx, by, bd] = on({ x: 0, y: BALL_R, z: 0 }), [mx, my, md] = on({ x, y: f.y, z: -d }), r = f.k * 0.55 / md;
    assert.equal(f.pole, d >= WARN_MARK.near); if (!f.pole) { assert.ok(r <= WARN_MARK.nearMax * 1.05, `small close up ${d}: ${r}`); assert.ok(Math.hypot(mx - bx, my - by) >= r + 2 * BALL_R / bd, `a ball's width clear at ${d}`); } // X72
    assert.ok(r <= 0.0365, `${d}: ${r}`); assert.ok(Math.hypot(mx - bx, my - by) >= r + BALL_R / bd, `over the ball at ${d}, ${h}`);
    assert.ok(f.y >= h + BALL_R - 1e-9 && f.y < h + 1.5, `${d} ${h}: ${f.y}`);
    const away = Math.hypot(x, d); assert.ok(away + BALL_R < 0.9 * f.ring || away - BALL_R > 1.3 * f.ring, `the ring crosses the ball at ${d}`);
  }
});

// ---- the dev spot ----
test('the dev spot: valid, in no menu, 1,062 triangles of natural pieces, and its shots do what they say', () => {
  assert.ok(DEV_HOLES[DEV_NATURALS_ID] && !HOLES[DEV_NATURALS_ID]);
  const hole = readyHole(getHole(DEV_NATURALS_ID)); validateHole(hole);
  const play = createHolePlay(hole, { seed: 1 }), est = estimateTriangles(hole, play, resolveBiome(hole.biome));
  assert.equal(est.parts.treesInPlay, 616 + 190 + 256); assert.equal(est.parts.rocks, 0); assert.deepEqual(est.over, []);
  const shot = (id, club, power) => {
    const s = DEV_SCENARIOS[id], p = createHolePlay(hole, { seed: s.seed });
    assert.equal(hole.surfaceAt(s.ball.x, s.ball.z), s.lie, `${id} lie`);
    p.reset({ ball: s.ball, wind: s.wind, strokes: s.strokes, aimAt: s.aimAt });
    if (club) p.setClub(p.bag.findIndex(c => c.id === club || c.name === club));
    p.swing({ power, acc: 0, outcome: 'normal' });
    return { hits: p.skip().filter(e => e.type === 'hitObstacle' || e.type === 'hitLeaves').map(e => e.kind ?? 'leaves'), pos: p.ball.pos };
  };
  const under = shot('np-under', 'Driver', 0.85); assert.deepEqual(under.hits, []); assert.ok(under.pos.z < -200);
  assert.ok(shot('np-leaves', '9 Iron', 1).hits.includes('leaves'));
  assert.ok(shot('np-log', 'Driver', 0.33).hits.includes('log'));
  const over = shot('np-over', 'P Wedge', 0.6); assert.deepEqual(over.hits, []); assert.ok(over.pos.z < -100);
  assert.ok(shot('np-end', 'Putter', 1).hits.includes('log'));
  const stump = shot('np-stump', 'Putter', 1); assert.ok(stump.hits.includes('stump')); assert.ok(stump.pos.z > -64.5);
  const log = shot('np-roll', 'Putter', 1); assert.ok(log.hits.includes('log')); assert.ok(solidGap(play.obstacles[2], log.pos) >= -1e-6);
});

test('X73: no shadow is left on the edge of the painted map (it was stretched into a stripe beyond the map)', () => {
  const W = 40, H = 60, m = 16, strips = edgeStrips(W, H, m), seen = new Uint8Array(W * H), out = new Uint8ClampedArray(W * H * 4).fill(100);
  for (const s of strips) {
    const after = new Uint8ClampedArray(s.w * s.h * 4).fill(100), before = new Uint8ClampedArray(s.w * s.h * 4).fill(200);
    restoreEdge(after, before, s, W, H, m);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const k = (s.y + j) * W + s.x + i; assert.equal(seen[k]++, 0, 'no pixel twice'); out[k * 4] = after[(j * s.w + i) * 4]; }
  }
  const at = (x, y) => out[(y * W + x) * 4];
  for (let x = 0; x < W; x++) for (const y of [0, 7, H - 8, H - 1]) assert.equal(at(x, y), 200, `edge ${x} ${y}`);
  for (let y = 0; y < H; y++) for (const x of [0, 7, W - 8, W - 1]) assert.equal(at(x, y), 200, `side ${x} ${y}`);
  assert.equal(at(20, 30), 100); assert.ok(at(20, 11) > 100 && at(20, 11) < 200);
});
