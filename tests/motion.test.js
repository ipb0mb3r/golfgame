// CZL2: a world that moves, its pure part (core/motion.js, config/motion.js; DESIGN §8b, docs/art/cozy/SPEC.md §2)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES, TUNE, MOTION_LOOK, QUALITY_RUNGS } from '../src/core/config.js';
import { motionAt, windState, swayAt, gustAt, flagAt, cloudSpeed, fluffCount, gustSheen, fadeNear, segDist, hash01,
  butterflyHole, butterfliesFly, butterflySpots, fluffKind, propPoint, lookWind, wispCount, teeButterflySpots } from '../src/core/motion.js';
import { HOLES } from '../src/holes/sets.js';

const tune = over => ({ ...TUNE, ...over });
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≉ ${b}`);

test('CZL2: every effect is a tunable (0 = off), and COZY:0 turns them all off', () => {
  for (const k of ['SWAY', 'FLAG_WAVE', 'CLOUD_DRIFT', 'WIND_FULL', 'WIND_FX', 'WIND_FLUFF', 'WIND_GUSTS', 'WIND_GUSTS_FROM', 'LIFE', 'BUTTERFLY_ODDS', 'WATER_SHIMMER', 'WIND_PREVIEW', 'WIND_WISPS']) assert.ok(TUNABLES[k], k);
  assert.equal(TUNABLES.WIND_FLUFF.def, 0); assert.equal(TUNABLES.WIND_WISPS.def, 1); // owner on #263: wind lines, no fluff (it read as snow)
  assert.equal(TUNABLES.WIND_FULL.def, 5); assert.equal(TUNABLES.WIND_GUSTS_FROM.def, 3); assert.equal(TUNABLES.BUTTERFLY_ODDS.def, 0.33);
  const off = motionAt(0, tune({ COZY: 0 }));
  for (const [k, v] of Object.entries(off)) assert.equal(v, 0, k);
  const on = motionAt(0, TUNE);
  for (const k of ['sway', 'flag', 'clouds', 'wisps', 'wispShare', 'gusts', 'life', 'shimmer']) assert.ok(on[k] > 0, k);
  assert.equal(on.fluffShare, 0); assert.ok(motionAt(0, tune({ WIND_FLUFF: 1 })).fluffShare > 0); // the fluff's code stays, to compare
  assert.equal(motionAt(0, tune({ WIND_FX: 0 })).fluff, 0); assert.equal(motionAt(0, tune({ WIND_FX: 0 })).gusts, 0);
  assert.equal(motionAt(0, tune({ WIND_FLUFF: 0 })).fluffShare, 0);
  assert.equal(motionAt(0, tune({ WIND_WISPS: 0 })).wispShare, 0); assert.equal(motionAt(0, tune({ WIND_FX: 0 })).wisps, 0);
  assert.equal(motionAt(0, tune({ LIFE: 0 })).life, 0);
});

test('CZL2: the quality ladder: rung 2 halves the fluff and drops the gusts, rung 3 drops fluff, gusts, life (sway stays)', () => {
  assert.equal(QUALITY_RUNGS.length, 4);
  const r2 = motionAt(2, tune({ WIND_FLUFF: 1 })), r3 = motionAt(3, tune({ WIND_FLUFF: 1 }));
  assert.equal(r2.fluffShare, 0.5); assert.equal(r2.wispShare, 0.5); assert.equal(r3.wispShare, 0); assert.equal(r2.gusts, 0); assert.ok(r2.life > 0);
  assert.equal(r3.fluffShare, 0); assert.equal(r3.gusts, 0); assert.equal(r3.life, 0); assert.equal(r3.shimmer, 0);
  for (const r of [0, 1, 2, 3]) { const m = motionAt(r, TUNE); assert.ok(m.sway > 0 && m.flag > 0 && m.clouds > 0, `rung ${r}`); }
});

test('CZL2: one shared wind clock: w = min(1, speed / WIND_FULL), the direction a unit vector', () => {
  const ws = windState({ x: 3, z: -4 }, tune({ WIND_FULL: 10 }));
  near(windState({ x: 3, z: -4 }, TUNE).w, 1); near(windState({ x: 2.25, z: 0 }, TUNE).w, 0.45); // default WIND_FULL 5
  near(ws.speed, 5); near(ws.w, 0.5); near(ws.dx, 0.6); near(ws.dz, -0.8);
  assert.equal(windState({ x: 30, z: 0 }, TUNE).w, 1); near(windState({ x: 4.5, z: 0 }, TUNE).w, 0.9); // the windiest real hole
  assert.deepEqual(windState({ x: 0, z: 0 }, TUNE), { speed: 0, w: 0, dx: 0, dz: 0 });
  near(windState({ x: 5, z: 0 }, tune({ WIND_FULL: 5 })).w, 1);
  // the preview (looks only) keeps the hole's direction
  assert.deepEqual(lookWind({ x: 1, z: 0 }, 0), { x: 1, z: 0 });
  const p = lookWind({ x: 0, z: -2 }, 9); near(p.x, 0); near(p.z, -9);
  assert.deepEqual(lookWind({ x: 0, z: 0 }, 6), { x: 6, z: 0 });
});

test('CZL2 §2.1: sway = SWAY × (0.3 + 0.7 w), lean SWAY × 0.6 × w², speed × (0.8 + 0.5 w)', () => {
  const calm = swayAt(0, 1), full = swayAt(1, 1), half = swayAt(0.5, 2);
  near(calm.swing, 0.3); near(calm.lean, 0); near(calm.speed, 0.8); // a calm hole still breathes
  near(full.swing, 1); near(full.lean, 0.6); near(full.speed, 1.3);
  near(half.swing, 2 * 0.65); near(half.lean, 2 * 0.6 * 0.25);
  assert.deepEqual(swayAt(0.7, 0), { swing: 0, lean: 0, speed: swayAt(0.7, 1).speed });
});

test('CZL2 §2.1: gusts only on windy holes (w > 0.4), at most +30 %, about every 6–12 s, ~2 s long', () => {
  const G = MOTION_LOOK.gust;
  for (let t = 0; t < 200; t += 0.1) assert.equal(gustAt(t, 0.4, 1), 0);
  let maxG = 0, onTime = 0;
  for (let t = 0; t < 1200; t += 0.05) { const g = gustAt(t, 1, 7); maxG = Math.max(maxG, g); if (g > 0) onTime += 0.05; assert.ok(g >= 0 && g <= G.boost + 1e-12); }
  assert.ok(maxG > 0.9 * G.boost);
  const slots = 1200 / (G.every[0] + G.every[1]);
  near(onTime / slots, G.len, 0.1); // one gust of len s per slot
  assert.equal(gustAt(12.34, 0.8, 3), gustAt(12.34, 0.8, 3)); // the same every time
});

test('CZL2 §2.1: the flag follows w; FLAG_WAVE:0 is the wave of before', () => {
  assert.deepEqual(flagAt(0.7, 0), { speed: 1, amp: 1, droop: 0 });
  const calm = flagAt(0, 1), strong = flagAt(1, 1);
  assert.ok(strong.speed > calm.speed); assert.ok(strong.amp < calm.amp); assert.ok(calm.droop > 0); near(strong.droop, 0);
});

test('CZL2 §2: the clouds drift a screen width per 4 min calm → 1.5 min strong', () => {
  const C = MOTION_LOOK.cloud, d = 2500, width = 2 * d * Math.tan(C.hfov / 2);
  near(cloudSpeed(0, d, 1), width / 240); near(cloudSpeed(1, d, 1), width / 90); near(cloudSpeed(1, d, 2), 2 * width / 90);
  assert.equal(cloudSpeed(0.5, d, 0), 0);
});

test('CZL2 §2.2: wisps 3 → 10 and fluff 14 → 44 specks by w from 1 m/s; grass gusts fade in from WIND_GUSTS_FROM to 6 m/s at 70 %', () => {
  assert.equal(wispCount(0.9, 0.2, 1), 0); assert.equal(wispCount(1, 0, 1), 3); assert.equal(wispCount(9, 1, 1), 10); assert.equal(wispCount(9, 1, 0.5), 5); assert.equal(wispCount(9, 1, 0), 0);
  assert.equal(fluffCount(0.9, 0.09, 1), 0); // calm is calm
  assert.equal(fluffCount(1, 0, 1), 14); assert.equal(fluffCount(10, 1, 1), 44); assert.equal(fluffCount(5, 0.5, 1), 29);
  assert.equal(fluffCount(10, 1, 0.5), 22); assert.equal(fluffCount(10, 1, 0), 0);
  assert.equal(gustSheen(3, 3, 1), 0); near(gustSheen(4.5, 3, 1), 0.35); near(gustSheen(6, 3, 1), 0.7); near(gustSheen(12, 3, 1), 0.7);
  assert.equal(gustSheen(8, 3, 0), 0);
  near(fadeNear(0.2, [0.4, 1.2]), 0); near(fadeNear(0.8, [0.4, 1.2]), 0.5); near(fadeNear(5, [0.4, 1.2]), 1);
  near(segDist(1, -5, 0, 0, 0, -10), 1); near(segDist(0, 3, 0, 0, 0, -10), 3); near(segDist(4, -5, 0, 0, 0, -10), 4);
  assert.equal(fluffKind('meadow-day').kind, 'dandelion seeds'); assert.equal(fluffKind('alpine-day').kind, 'pale pollen');
  assert.equal(fluffKind('island-day').kind, 'petals'); assert.equal(fluffKind('nope'), fluffKind('meadow-day'));
});

test('CZL2 §2: butterflies on about 1 Meadows hole in 3 (by the hole id, always the same), under 6 m/s, clear of the line', () => {
  const mdw = Object.keys(HOLES).filter(id => id.startsWith('mdw-'));
  const picked = mdw.filter(id => butterflyHole(id, 'meadow-day', 0.33));
  assert.ok(picked.length >= 4 && picked.length <= 8, picked.join(' '));
  assert.deepEqual(mdw.filter(id => butterflyHole(id, 'meadow-day', 0.33)), picked);
  assert.equal(butterflyHole(picked[0], 'alpine-day', 0.33), false); // Meadows only
  assert.equal(mdw.filter(id => butterflyHole(id, 'meadow-day', 0)).length, 0);
  assert.equal(mdw.filter(id => butterflyHole(id, 'meadow-day', 1)).length, mdw.length);
  assert.ok(butterfliesFly(5.9)); assert.ok(!butterfliesFly(6));
  const BL = MOTION_LOOK.butterfly; // owner on #263: light blue, 2.5 × the spec's 0.11 m
  assert.equal(BL.span, 0.275); assert.equal(BL.fore, '#8ecbf0'); assert.equal(BL.hind, '#a9d8f5'); assert.equal(BL.rim, '#ffffff');
  for (let i = 0; i < 50; i++) assert.ok(hash01(`k${i}`) >= 0 && hash01(`k${i}`) < 1);
  const tee = { x: 0, z: 0 }, cup = { x: 0, z: -300 };
  const cands = [{ x: 1, z: -10 }, { x: 8, z: -10 }, { x: 9, z: -11 }, { x: -12, z: -20 }, { x: 20, z: -80 }, { x: 5, z: 1 }, { x: 15, z: -30 }];
  const spots = butterflySpots(cands, tee, cup);
  assert.deepEqual(spots, [{ x: 8, z: -10 }, { x: -12, z: -20 }, { x: 15, z: -30 }]); // not on the line, not too near / far, 3 m apart
  for (const s of spots) assert.ok(segDist(s.x, s.z, tee.x, tee.z, cup.x, cup.z) >= MOTION_LOOK.butterfly.clear);
  // PM on #263: 1–2 beside the tee, ahead of it (never between the ball and the camera), off the aim line, 6–15 m away
  const nearTee = teeButterflySpots(tee, cup, () => true);
  assert.equal(nearTee.length, 2); assert.ok(nearTee[0].x * nearTee[1].x < 0); // one each side
  for (const s of nearTee) { const d = Math.hypot(s.x, s.z); assert.ok(d >= 6 && d <= 15 && s.z < 0 && Math.abs(s.x) >= 2, JSON.stringify(s)); }
  assert.equal(teeButterflySpots(tee, cup, x => x > 0).length, 1); assert.equal(teeButterflySpots(tee, cup, () => false).length, 0);
});

test('CZL2: a big prop\'s own point → the world (the chalet chimney, as bigProps.js composes it)', () => {
  const p = propPoint({ x: 10, y: 2, z: -5, turn: Math.PI / 2, scale: 2 }, [1, 3, 0]);
  near(p.x, 10); near(p.y, 8); near(p.z, -7);
});
