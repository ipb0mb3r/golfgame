import test from 'node:test';
import assert from 'node:assert/strict';
import { puffKind, puffColour, puffPlan, splashPlan, bitVelocity, bitAlpha, ringAt, shakeOn, shakeAt } from '../src/core/juice3d.js';
import { JUICE_3D } from '../src/core/config.js';
import { TOP_RUNG } from '../src/core/quality.js';
import { BIOMES, resolveBiome } from '../src/biomes/index.js';

test('J3: which surfaces puff, in what kind', () => {
  for (const s of ['tee', 'fairway', 'fringe', 'green', 'rough', 'deepRough']) assert.equal(puffKind(s), 'grass');
  assert.equal(puffKind('sand'), 'sand');
  assert.equal(puffKind('snow'), 'snow');
  for (const s of ['water', 'ob', 'nope', undefined]) assert.equal(puffKind(s), null);
});

test('J3: the puff is tinted by the biome set\'s own paint for that surface', () => {
  const pal = { fairwayA: '#000000', rough: '#204020', sand: '#f0e0c0' };
  assert.match(puffColour('fairway', pal), /^#[0-9a-f]{6}$/);
  assert.notEqual(puffColour('fairway', pal), puffColour('rough', pal));
  assert.notEqual(puffColour('fairway', { fairwayA: '#ff0000' }), puffColour('fairway', { fairwayA: '#0000ff' }));
  assert.equal(puffColour('snow', {}), '#ffffff');
  assert.equal(puffColour('water', pal), null);
  for (const id of Object.keys(BIOMES)) for (const s of ['fairway', 'rough', 'sand']) assert.match(puffColour(s, resolveBiome(id).palette), /^#[0-9a-f]{6}$/i, `${id} ${s}`);
});

test('J3: a first touch puffs, a big bounce puffs smaller, a small bounce never', () => {
  const land = puffPlan('land', { surface: 'fairway', speed: 30 });
  assert.equal(land.kind, 'grass'); assert.equal(land.scale, 1); assert.equal(land.count, JUICE_3D.look.grass.count);
  assert.ok(land.life <= 0.6);
  const slow = puffPlan('land', { surface: 'fairway', speed: 1 });
  assert.equal(slow.scale, JUICE_3D.minScale);
  const big = puffPlan('bounce', { surface: 'sand', speed: JUICE_3D.bounceMin + 4 });
  assert.equal(big.kind, 'sand'); assert.ok(big.scale < 1 && big.count < JUICE_3D.look.sand.count);
  assert.equal(puffPlan('bounce', { surface: 'fairway', speed: JUICE_3D.bounceMin - 0.1 }), null);
  assert.equal(puffPlan('land', { surface: 'water', speed: 20 }), null);
  assert.equal(puffPlan('roll', { surface: 'fairway', speed: 20 }), null);
  for (const k of Object.keys(JUICE_3D.look)) assert.ok(JUICE_3D.look[k].life <= 0.6, k);
});

test('J3/J4: none on the lightest rung; Reduce motion = fewer, still bits and one still ring', () => {
  assert.equal(puffPlan('land', { surface: 'fairway', speed: 20 }, { rung: TOP_RUNG }), null);
  assert.equal(splashPlan({ rung: TOP_RUNG }), null);
  assert.ok(puffPlan('land', { surface: 'fairway', speed: 20 }, { rung: TOP_RUNG - 1 }));
  const r = puffPlan('land', { surface: 'fairway', speed: 20 }, { reduced: true });
  assert.equal(r.moving, false); assert.ok(r.count < JUICE_3D.look.grass.count); assert.ok(r.life <= JUICE_3D.reduced.life);
  assert.deepEqual(bitVelocity(0, r.count, r), { x: 0, y: 0, z: 0 });
  const sp = splashPlan({ reduced: true });
  assert.equal(sp.drops, null); assert.equal(sp.rings, 1); assert.equal(sp.moving, false);
  const a = ringAt(0.1, 0, false), b = ringAt(0.3, 0, false);
  assert.equal(a.radius, b.radius); assert.ok(b.opacity < a.opacity);
});

test('J3: bits fly up and out, spread round, the same each time', () => {
  const plan = puffPlan('land', { surface: 'sand', speed: 20 });
  const vs = Array.from({ length: plan.count }, (_, i) => bitVelocity(i, plan.count, plan));
  for (const v of vs) assert.ok(v.y > 0 && Math.hypot(v.x, v.z) > 0);
  assert.ok(vs.some(v => v.x > 0) && vs.some(v => v.x < 0) && vs.some(v => v.z > 0) && vs.some(v => v.z < 0));
  assert.deepEqual(bitVelocity(3, plan.count, plan), vs[3]);
  assert.equal(bitAlpha(0, 0.5), 1); assert.equal(bitAlpha(0.5, 0.5), 0); assert.ok(bitAlpha(0.4, 0.5) < 1);
});

test('J4: the splash ring then 2 ripples, growing and fading, then gone', () => {
  const sp = splashPlan();
  assert.equal(sp.rings, 1 + JUICE_3D.splash.ripples); assert.ok(sp.drops.count > 0);
  assert.equal(ringAt(0.05, 1), null); // a ripple starts later
  const r0 = ringAt(0.05, 0), r1 = ringAt(0.4, 0);
  assert.ok(r1.radius > r0.radius && r1.opacity < r0.opacity);
  assert.ok(ringAt(JUICE_3D.splash.delay + 0.3, 1).radius > 0);
  for (let i = 0; i < sp.rings; i++) assert.equal(ringAt(5, i), null);
});

test('J6: the shake is a MAX! drive only, short, small, never with Reduce motion', () => {
  assert.equal(shakeOn({ value: 1, max: true }, 'driver'), true);
  assert.equal(shakeOn({ value: 1, max: false }, 'driver'), true);
  assert.equal(shakeOn({ value: 0.6, max: false }, 'driver'), false);
  assert.equal(shakeOn({ value: 1, max: true }, '7i'), false);
  assert.equal(shakeOn({ value: 1, max: true }, 'driver', true), false);
  let peak = 0;
  for (let t = 0; t < 0.3; t += 0.004) { const s = shakeAt(t); peak = Math.max(peak, Math.abs(s.yaw), Math.abs(s.pitch)); if (t * 1000 >= JUICE_3D.shake.ms) assert.deepEqual(s, { yaw: 0, pitch: 0 }); }
  assert.ok(peak > 0 && peak <= 0.01);
});
