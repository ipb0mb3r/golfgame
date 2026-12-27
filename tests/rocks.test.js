// MP2: the mountain's rocks in play (DESIGN §4 "The mountain's rocks", docs/art/mountain-props/SPEC.md §5): the four rocks
// against the artist's reference, the drawing and the solid as one and the same faces, balls at every rock from everywhere
// (none inside, none stuck, none left on top, no energy won), the fields and their checks, the aim warning and its cost, what
// small props, shadows, trees and the see-through make of them, and the dev spot with its shots.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY } from '../src/biomes/library.js';
import { BIOMES, resolveBiome } from '../src/biomes/dev-index.js';
import { validateBiomeSet, pieceColours } from '../src/core/biome.js';
import { ROCKS, G, BALL_R, OBSTACLE_SLIDE } from '../src/core/config.js';
import { makeColliders, solidGap, solidsOf } from '../src/core/obstacles.js';
import { ROCK_LOOKS, rockStones, rockThings, stoneSkin, stoneEdges, segStone } from '../src/core/rocks.js';
import { naturalShape, naturalOf, placeNatural, naturalThings, naturalShadow, clearOfNaturals, bigBoulder, slab, crag, cliff } from '../src/core/naturals.js';
import { pieceTriangles, seeThrough, cameraIn, cutsAway, cutDepth, segmentHit } from '../src/core/seeThrough.js';
import { aimView } from '../src/core/views.js';
import { warnHint } from '../src/game/hud.js';
import { dirFromAim } from '../src/core/vec.js';
import { createHolePlay } from '../src/core/play.js';
import { createShotEvents } from '../src/core/events.js';
import { createRng } from '../src/core/rng.js';
import { validateHole } from '../src/core/validate.js';
import { estimateTriangles } from '../src/core/triEstimate.js';
import { DEV_HOLES, HOLES, checkHoleLooks, getHole, readyHole } from '../src/holes/sets.js';
import { DEV_SCENARIOS } from '../src/holes/scenarios.js';
import { DEV_ROCKS_ID } from '../src/holes/dev/dev-rocks.js';
import { PIECES } from '../docs/art/mountain-props/pieces.js';
import { testHole, FULL } from './helpers.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const MAKE = { boulder: bigBoulder, slab, crag, cliff };
const SPEC = { boulder: [240, 3], slab: [70, 1], crag: [459, 6], cliff: [486, 6] }; // SPEC §1, §5: triangles, stones
const GROUNDS = {
  flat: () => 0, slope: (x, z) => 0.2 * x - 0.12 * z, steep: (x, z) => -0.33 * z, side: (x, z) => 0.33 * x,
  bumpy: (x, z) => 0.25 * Math.sin(x / 3) * Math.cos(z / 4) + 0.05 * x,
};

test('the four rocks are the artist\'s: every vertex, triangle, weight, slot and size', () => {
  assert.deepEqual([...ROCK_LOOKS], Object.keys(SPEC)); assert.deepEqual(Object.keys(LIBRARY.bigRocks), Object.keys(SPEC));
  for (const [id, [tris, stones]] of Object.entries(SPEC)) {
    const piece = LIBRARY.bigRocks[id], shape = naturalShape(id), list = PIECES[id].build().body, { body } = shape.parts;
    assert.equal(shape.tris, tris, id); assert.equal(piece.tris, tris, id); assert.equal(PIECES[id].tris, tris, id);
    assert.equal(shape.size, 1); assert.equal(piece.size, 1); assert.deepEqual(piece.scale, [...ROCKS.scale]); assert.deepEqual(piece.scale, [0.6, 1.15]);
    assert.deepEqual({ ...piece.slots }, PIECES[id].slots, id); assert.equal(rockStones(id).length, stones);
    assert.deepEqual(body.positions, list.flatMap(p => p.positions), id); assert.deepEqual(body.w, list.flatMap(p => p.w), id);
    assert.deepEqual(body.lo, list.flatMap(p => p.w.map(() => p.lo))); assert.deepEqual(body.hi, list.flatMap(p => p.w.map(() => p.hi)));
  }
});

// What you see is what the ball hits
test('the solid is the drawing: every stone is convex and every drawn face, rims and tops too, is a face of the solid, at any turn and scale and on a slope', () => {
  for (const id of ROCK_LOOKS) for (const s of rockStones(id)) for (const [nx, ny, nz, d] of s.faces) for (const [x, y, z] of s.verts) assert.ok(nx * x + ny * y + nz * z - d < 2e-3, `${id}: a dent`);
  for (const [name, h] of Object.entries(GROUNDS)) for (const id of ROCK_LOOKS) for (const [turn, scale] of [[0, 1], [0.8, 1.15], [4, 0.6]]) {
    const o = MAKE[id](3, -20, { turn, scale }), [c] = makeColliders({ obstacles: [o] }, h), p = placeNatural(c, o, h), v = p.body.positions, at = q => [p.x + v[q * 3], p.y + v[q * 3 + 1], p.z + v[q * 3 + 2]];
    let i = 0, base = 0, worst = 0;
    rockStones(id).forEach((s, k) => {
      const end = base + s.verts.length;
      for (; i < p.body.indices.length && p.body.indices[i] < end; i += 3) {
        const t = [0, 1, 2].map(j => at(p.body.indices[i + j])), m = [0, 1, 2].map(j => (t[0][j] + t[1][j] + t[2][j]) / 3);
        for (const q of [...t, m]) worst = Math.max(worst, Math.abs(stoneSkin(c.stones[k], ...q).d)); // on the solid's skin
      }
      base = end;
    });
    assert.ok(worst < 2e-3, `${name} ${id}: ${worst}`);
    assert.ok(p.radius >= c.reach - 1e-9);
  }
});

const inRock = (rock, p) => Math.max(...rock.stones.map(s => -solidGap(s, p))); // m the ball is in it
test('balls at every rock from everywhere, on flat and sloping ground: never inside, never stuck, never left on top, no energy won', () => {
  const r = createRng(5), N = FULL ? 4000 : 240, seen = { air: 0, roll: 0, top: 0, beside: 0 }, looks = {};
  let deep = 0, most = 0, slow = 0;
  for (const [name, h] of Object.entries(GROUNDS)) for (let i = 0; i < N; i++) {
    const id = ROCK_LOOKS[i % 4], turn = r() * 6.28, scale = 0.6 + 0.55 * r();
    const play = createHolePlay(testHole({ surfaceAt: () => (i % 3 ? 'rough' : 'green'), heightAt: h, obstacles: [MAKE[id](0, -20, { turn, scale })], cup: { x: 500, z: 500 } }), { seed: i });
    const [o] = play.obstacles, b = play.ball, a = r() * 6.28, kind = i % 5, onto = kind === 4, roll = kind === 0;
    const d = onto ? Math.sqrt(r()) * o.reach : o.reach + 1 + r() * 14, x = Math.cos(a) * d, z = -20 + Math.sin(a) * d;
    b.pos.x = x; b.pos.z = z; b.pos.y = onto ? o.top + 0.5 + r() * 4 : h(x, z) + (roll ? 0 : r() * 14);
    const tx = (r() - 0.5) * 14, tz = -20 + (r() - 0.5) * 14, l = Math.hypot(tx - x, tz - z), speed = onto ? r() * 10 : roll ? 1 + r() * 14 : 3 + r() * 67, up = onto ? 0 : (r() - 0.6) * 20;
    b.launch({ kind: roll ? 'putt' : 'full', vel: { x: (tx - x) / l * speed, y: roll ? 0 : up, z: (tz - z) / l * speed }, curve: { x: 0, y: 0, z: 0 }, spinFactor: 1 });
    const what = `${name} ${id} #${i}`, energy = () => 0.5 * (b.vel.x ** 2 + b.vel.y ** 2 + b.vel.z ** 2) + G * b.pos.y;
    let start = energy();
    let t = 0, on = 0;
    for (; b.moving && t < 240 * 60; t++) {
      const e0 = energy(), v0 = Math.hypot(b.vel.x, b.vel.y, b.vel.z), was = b.phase, ev = play.step(), inside = inRock(o, b.pos);
      if (ev?.type === 'hitObstacle') { assert.equal(ev.kind, 'rock'); looks[id] = (looks[id] ?? 0) + 1; seen[was === 'roll' ? 'roll' : 'air']++; }
      deep = Math.max(deep, inside);
      assert.ok(inside < 0.005, `${what}: ${inside.toFixed(3)} m inside it`);
      if (b.phase === 'flight' && inside > -0.01 && b.pos.y > h(b.pos.x, b.pos.z) + 0.3) on++;
      // One step may add gravity's speed for a fall the rock then stopped (g · v · dt, as at any trunk) and the push down a top; the shot as a whole may not
      if (was === 'flight' && b.phase === 'flight') assert.ok(energy() - e0 <= G * v0 / 240 + 0.5 * OBSTACLE_SLIDE ** 2 + 0.02, `${what}: won ${(energy() - e0).toFixed(3)} in a step`);
      if (was === 'roll' || b.phase === 'roll') start = energy(); // (the ground's own roll keeps other books)
      most = Math.max(most, energy() - start);
    }
    if (on > 60) seen.top++;
    slow = Math.max(slow, on / 240);
    assert.ok(!b.moving, `${what}: still moving after 60 s`);
    assert.ok(on / 240 < ROCKS.stuck / 2, `${what}: ${(on / 240).toFixed(1)} s on the rock`);
    assert.ok(b.pos.y - h(b.pos.x, b.pos.z) < 0.01, `${what}: came to rest ${(b.pos.y - h(b.pos.x, b.pos.z)).toFixed(2)} m above the ground`);
    if (inRock(o, b.pos) > -0.05) seen.beside++;
  }
  assert.ok(Object.values(looks).every(n => n > 20) && Object.keys(looks).length === 4, JSON.stringify(looks));
  assert.ok(seen.air > 100 && seen.roll > 20 && seen.top > 5 && seen.beside > 0, JSON.stringify(seen));
  assert.ok(most < 0.5 * OBSTACLE_SLIDE ** 2 + 0.05, `a flight won ${most.toFixed(3)}`);
});

test('a fast ball cannot pass through: the step finds the face, from outside only, and a plain bounce gives as much back as off a trunk', () => {
  const [c] = makeColliders({ obstacles: [crag(0, -20)] }, () => 0), s = c.stones[0];
  near(segStone(s, 0, 2, 20, 0, 0, -80) * 80, 20 + 20 - 5 - BALL_R, 0.5, 'm to the front face');
  assert.equal(segStone(s, 0, 2, 20, 0, 0, 80), null); assert.equal(segStone(s, 30, 2, 20, 0, 0, -80), null); assert.equal(segStone(s, 0, 30, -20, 0, -10, 0), null);
  const back = o => {
    const p = createHolePlay(testHole({ surfaceAt: () => 'rough', obstacles: [o] }), { seed: 1 });
    Object.assign(p.ball.pos, { x: 0, y: 1.5, z: -8 }); p.ball.launch({ kind: 'full', vel: { x: 0, y: 0.5, z: -40 }, curve: { x: 0, y: 0, z: 0 }, spinFactor: 1 });
    for (let i = 0; i < 400; i++) { const ev = p.step(); if (ev?.type === 'hitObstacle') return Math.hypot(p.ball.vel.x, p.ball.vel.y, p.ball.vel.z); }
    return null;
  };
  near(back(crag(0, -20)), back({ type: 'tree', x: 0, z: -20, trunkR: 5, trunkH: 9, canopyR: 6, canopyH: 2 }), 6, 'speed left');
});

// ---- the fields ----
const vh = (obstacles, extra = {}) => validateHole({ ...getHole(DEV_ROCKS_ID), obstacles, ...extra });
test('the kit writes the fields; validateHole takes them and says plainly what is wrong', async () => {
  assert.deepEqual(crag(1, 2, { turn: 0.5, scale: 0.7 }), { type: 'rock', look: 'crag', x: 1, z: 2, turn: 0.5, scale: 0.7 });
  assert.deepEqual(bigBoulder(1, 2, { onFairway: true }), { type: 'rock', look: 'boulder', x: 1, z: 2, onFairway: true });
  const kit = await import('../src/holes/alpine/course.js');
  for (const k of ['bigBoulder', 'slab', 'crag', 'cliff', 'boulder']) assert.equal(typeof kit[k], 'function', k);
  assert.deepEqual(kit.boulder(1, 2), { type: 'boulder', x: 1, z: 2, r: 1.2 }); // today's plain boulder
  for (const make of Object.values(MAKE)) for (const scale of [0.6, 1, 1.15]) for (const turn of [0, 1, -2]) vh([make(30, -150, { turn, scale })]);
  const c = (o = {}) => ({ type: 'rock', look: 'crag', x: -30, z: -190, ...o });
  assert.throws(() => vh([c({ look: 'needle' })]), /look must be one of boulder, slab, crag, cliff \(got "needle"\)/);
  assert.throws(() => vh([c({ look: undefined })]), /look must be one of/);
  assert.throws(() => vh([c({ scale: 1.3 })]), /scale must be 0.6–1.15 \(got 1.3\)/);
  assert.throws(() => vh([c({ turn: 'x' })]), /turn must be a number, in radians/);
  assert.throws(() => vh([c({ r: 2 })]), /unknown key "r".*plain boulder/);
  assert.throws(() => vh([c({ x: -48 })]), /part of it is out of bounds/);
  assert.throws(() => vh([c({ x: -18 })]), /part of it is on the fairway.*onFairway: true/);
  assert.throws(() => vh([c({ x: 19, z: -290 })]), /part of it is on the (green|fringe)/);
  assert.throws(() => vh([c()], { heightAt: x => 0.5 * x }), /the ground (rises|falls) 50 % under it.*at most 35 %/);
  assert.throws(() => vh([{ type: 'boulder', x: 30, z: -150, r: 2, look: 'crag' }]), /look must be a tree piece id/);
});

test('alpine-day offers them; a hole in a set that doesn\'t is refused with a clear message', () => {
  assert.deepEqual([...resolveBiome('alpine-day').bigRocks], [...ROCK_LOOKS]);
  checkHoleLooks({ ...HOLES['alp-01'], id: 'x', obstacles: [crag(0, 0)] });
  assert.throws(() => checkHoleLooks({ ...HOLES['mdw-13'], id: 'x', obstacles: [crag(0, 0)] }), /hole "x": obstacles\[0\]: biome set "meadow-day" does not offer the rock "crag" \(its bigRocks: none\)/);
  assert.throws(() => validateBiomeSet({ ...BIOMES['alpine-day'], bigRocks: ['needle'] }, LIBRARY), /bigRocks: unknown piece "needle"/);
  for (const [id, { slots }] of Object.entries(LIBRARY.bigRocks)) for (const [slot, key] of Object.entries(slots)) assert.equal(pieceColours(BIOMES['alpine-day'], LIBRARY)('bigRocks', id)[slot], BIOMES['alpine-day'].palette[key]);
});

// ---- the aim warning ----
test('the aim warning names the rock where the ball then hits it, sees it end to end, and is as before for a plain boulder', () => {
  const hole = o => testHole({ surfaceAt: () => 'fairway', obstacles: [o], cup: { x: 0, z: -200 }, map: { x0: -50, x1: 50, z0: -250, z1: 50 } });
  const warn = o => { const p = createHolePlay(hole(o), { seed: 1 }); p.reset({ ball: { x: 0, z: -4 }, strokes: 1, wind: { x: 0, z: 0 } }); p.setAim(0); return [p, p.shotWarning(0)]; };
  for (const look of ROCK_LOOKS) {
    const [p, w] = warn(MAKE[look](look === 'cliff' ? 11 : 0, look === 'slab' ? -14 : -24));
    assert.equal(w?.kind, 'rock', look); assert.equal(w.look, look); assert.equal(w.index, 0);
    p.setClub(0); p.swing({ power: p.lieOf(0).maxPower, acc: 0, outcome: 'normal' });
    let hit = null;
    for (let i = 0; i < 2000 && !hit; i++) if (p.step()?.type === 'hitObstacle') hit = { ...p.ball.pos };
    near(hit.x, w.x, 0.05, 'x'); near(hit.y, w.y, 0.05, 'y'); near(hit.z, w.z, 0.05, 'z');
    assert.deepEqual(createShotEvents().ball(p, { type: 'hitObstacle', kind: 'rock', index: 0 }), [['hit', { kind: 'rock', index: 0 }]]);
  }
  const [, plain] = warn({ type: 'boulder', x: 0, z: -14, r: 2 }); assert.equal(plain.kind, 'boulder'); assert.ok(!('look' in plain));
});

// ---- what else reads the obstacles ----
test('small props and planted trees keep clear of every stone, and the painted shadows follow the big stone (the cliff\'s is long)', () => {
  const o = cliff(10, -20, { turn: 0.5 }), things = naturalThings(o), [c] = makeColliders({ obstacles: [o] }, () => 0);
  assert.equal(things.length, 6); assert.equal(naturalOf(o), 'cliff');
  for (const s of c.stones) assert.ok(things.some(t => Math.hypot(t.x - s.x, t.z - s.z) < 1e-9 && t.r >= s.r));
  near(naturalShadow(bigBoulder(0, 0, { scale: 0.5 })).r, 3.1, 1e-9, 'boulder'); near(naturalShadow(crag(0, 0)).r, 5, 1e-9, 'crag'); assert.equal(naturalShadow(o).pts.length, 2);
  const open = clearOfNaturals([o], 4);
  assert.ok(!open(10, -20) && !open(things[5].x, things[5].z) && open(40, 40));
  assert.equal(rockThings(crag(0, 0)).length, 6);
});

test('see-through when a rock hides the ball or the aim mark; the debug outlines are the solid\'s own edges', () => {
  const h = () => 0, S0 = { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } }, drawn = o => { const [c] = makeColliders({ obstacles: [o] }, h); return { solid: c, mesh: pieceTriangles(placeNatural(c, o, h)) }; };
  const at = z => ({ x: 0, y: 0, z }), eye = z => ({ pos: { x: 0, y: 2.6, z }, ...S0 });
  for (const id of ROCK_LOOKS) {
    const p = drawn(MAKE[id](0, -20)), R = 9;
    assert.equal(seeThrough(p, eye(-6), at(-20 - R)), true, `${id}: the ball behind it`);
    assert.equal(seeThrough(p, eye(0), at(-20 + R + 1)), false, `${id}: the ball in front`);
    assert.equal(seeThrough(p, eye(-6), at(-20 + R), { mark: at(-90) }), id === 'slab', `${id}: the mark (X72: a tall rock stays solid)`);
    assert.equal(seeThrough(p, eye(20), at(13), { mark: at(-90) }), false, `${id}: far ahead it is what one plays round`);
    assert.equal(cameraIn(p, { x: 0, y: 1.5, z: -20 }), true); assert.equal(cameraIn(p, eye(0).pos), false);
    for (const s of solidsOf(p.solid)) {
      const e = stoneEdges(s);
      assert.ok(e.length >= 6 * 20, `${id}: ${e.length / 6} edges`);
      for (let i = 0; i < e.length; i += 3) near(stoneSkin(s, e[i], e[i + 1], e[i + 2]).d, 0, 1e-3, `${id} edge`);
    }
  }
});

// ---- X72: the ball right beside a rock ----
test('X72: beside a rock no veil: cut away only where the camera is in it or it covers the ball, without flicker', () => {
  const hole = readyHole(getHole(DEV_ROCKS_ID));
  for (const [k, look] of ROCK_LOOKS.entries()) {
    const s = DEV_SCENARIOS[`rk-behind-${look}`], p = createHolePlay(hole, { seed: s.seed }); p.reset({ ball: s.ball, wind: s.wind, strokes: 1, aimAt: s.aimAt });
    const solid = p.obstacles[k], o = hole.obstacles[k], mesh = pieceTriangles(placeNatural(solid, o, hole.heightAt)), ball = p.ball.pos, piece = { solid, mesh };
    let was = false, cuts = 0, switches = 0, first = null;
    for (let deg = 0; deg <= 720; deg++) { // twice round, a degree at a time
      const a = p.aim + (deg % 360) * Math.PI / 180, dir = dirFromAim(a);
      const v = aimView(hole.heightAt, { ball, dir }, { aspect: 390 / 844, fov: 55, top: 0.1, bottom: 0.75 });
      const fx = v.look.x - v.pos.x, fy = v.look.y - v.pos.y, fz = v.look.z - v.pos.z, L = Math.hypot(fx, fy, fz), forward = { x: fx / L, y: fy / L, z: fz / L };
      const rl = Math.hypot(fx, fz), right = { x: -fz / rl, y: 0, z: fx / rl }, up = { x: right.y * forward.z - right.z * forward.y, y: right.z * forward.x - right.x * forward.z, z: right.x * forward.y - right.y * forward.x };
      const view = { pos: v.pos, right, up, forward }, cut = cutsAway(piece, view, ball, { was });
      if (deg > 360 && cut !== was) switches++;
      if (cut) cuts++;
      else { // left solid, it never hides the ball's middle
        const c = { x: ball.x, y: ball.y + BALL_R, z: ball.z };
        if (segmentHit(mesh.tris, v.pos, c) < 1) assert.ok(segmentHit(mesh.tris, v.pos, { x: c.x, y: c.y + BALL_R * 0.8, z: c.z }) === Infinity, `${look} ${deg}: the ball hidden`);
      }
      const d = cutDepth(view, ball, 1), bd = (ball.x - v.pos.x) * forward.x + (ball.y + BALL_R - v.pos.y) * forward.y + (ball.z - v.pos.z) * forward.z;
      assert.ok(d > bd, `${look}: cut just past the ball`); assert.equal(cutDepth(view, ball, 0), 0);
      was = cut; first ??= cut;
    }
    assert.ok(switches <= 4, `${look}: ${switches} switches in a turn`);
    if (look !== 'slab') assert.ok(cuts > 0 && cuts < 721, `${look}: ${cuts}`);
  }
});

test('X72: the warning for a hit right in front gives no distance and no word about the power', () => {
  const t = (kind, look, dist) => warnHint({ at: 'full', kind, look, dist });
  assert.equal(t('rock', 'boulder', 0.35), '⚠ The big boulder is right in front of you: aim around it');
  assert.equal(t('leaves', undefined, 1), '⚠ The trees are right in front of you: aim around them');
  assert.equal(t('log', undefined, 2.9), '⚠ The fallen log is right in front of you: aim around it');
  assert.equal(t('boulder', undefined, 0), '⚠ A rock is right in front of you: aim around it');
  assert.match(t('trunk', undefined, 3), /^⚠ At full power this shot hits a tree \(3 yd\): .*change your power$/);
});

// ---- the dev spot ----
test('the dev spot: valid, in no menu, 1,255 triangles of rocks, and its shots do what they say', () => {
  assert.ok(DEV_HOLES[DEV_ROCKS_ID] && !HOLES[DEV_ROCKS_ID]);
  const hole = readyHole(getHole(DEV_ROCKS_ID)); validateHole(hole);
  const est = estimateTriangles(hole, createHolePlay(hole, { seed: 1 }), resolveBiome(hole.biome));
  assert.equal(est.parts.treesInPlay, 240 + 70 + 459 + 486); assert.equal(est.parts.rocks, 0); assert.deepEqual(est.over, []);
  const shot = (id, club, power) => {
    const s = DEV_SCENARIOS[id], p = createHolePlay(hole, { seed: s.seed });
    assert.equal(hole.surfaceAt(s.ball.x, s.ball.z), s.lie, `${id} lie`);
    p.reset({ ball: s.ball, wind: s.wind, strokes: s.strokes, aimAt: s.aimAt });
    if (club) p.setClub(p.bag.findIndex(c => c.name === club));
    const w = p.shotWarning();
    p.swing({ power: power ?? p.pinPower(), acc: 0, outcome: 'normal' });
    let top = 0; const o = p.obstacles[['boulder', 'slab', 'crag', 'cliff'].findIndex(k => id.endsWith(k))], hits = [];
    while (p.ball.moving) { const ev = p.step(); if (ev?.type === 'hitObstacle') hits.push(ev.index); if (p.ball.phase === 'flight' && inRock(o, p.ball.pos) > -0.01) top++; }
    return { w, hits, top: top / 240, pos: p.ball.pos };
  };
  assert.deepEqual(shot('rk-boulder', 'Driver', 0.33).hits, [0]);
  const onto = shot('rk-slab'); assert.ok(onto.hits.includes(1)); assert.ok(solidGap(makeColliders(hole, hole.heightAt)[1].stones[0], onto.pos) > 0);
  const over = shot('rk-crag'); assert.deepEqual(over.hits, []); assert.equal(over.w, null); assert.ok(over.pos.z < -210);
  const into = shot('rk-crag', 'Driver', 0.8); assert.equal(into.w.look, 'crag'); assert.ok(into.hits.includes(2));
  const wall = shot('rk-cliff'); assert.equal(wall.w.look, 'cliff'); assert.ok(wall.hits.includes(3) && wall.pos.z > -194);
  for (const [k, look] of ROCK_LOOKS.entries()) { // the ball lies against each, and there is a way out
    const s = DEV_SCENARIOS[`rk-behind-${look}`], p = createHolePlay(hole, { seed: s.seed }); p.reset({ ball: s.ball, wind: s.wind, strokes: 1, aimAt: s.aimAt });
    const g = -inRock(p.obstacles[k], p.ball.pos); assert.ok(g > 0.05 && g < 0.6, `${look}: ${g}`);
    let clear = 0; for (let a = 0; a < 24; a++) if (!p.aimWarning(p.clubIdx, a / 24 * Math.PI * 2)) clear++;
    assert.ok(clear >= 6, `${look}: ${clear} ways out`);
  }
});
