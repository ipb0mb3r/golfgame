// CZL1: the cozy finishing pass's pure part (core/cozy.js, config/cozy.js; DESIGN §8b, docs/art/cozy/SPEC.md §1)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES, TUNE, COZY_PRESETS, HAZE_TINTS, QUALITY_RUNGS, setTunable, resetTunables } from '../src/core/config.js';
import { finishAt, hazeFog, shadowLook, gradeRgb, vignetteAt, bloomKeep, warmShadow } from '../src/core/cozy.js';
import { blobShadows, treeShadows, landNear } from '../src/core/ground.js';
import { BIOMES } from '../src/biomes/index.js';

const tune = over => ({ ...TUNE, ...over });

test('CZL1: the tunables exist, default to preset C (owner pick, 2026-12-18), and COZY switches everything', () => {
  for (const k of ['COZY', 'GRADE_WARMTH', 'VIGNETTE', 'BLOOM', 'HAZE', 'SHADOW_BLOB']) assert.ok(TUNABLES[k], k);
  for (const [k, v] of Object.entries(COZY_PRESETS.C)) assert.equal(TUNABLES[k].def, k === 'VIGNETTE' ? 0.2 : v, k); // VA2: the owner's lighter corners
  assert.equal(TUNABLES.COZY.def, 1); assert.equal(TUNABLES.SHADOW_BLOB.def, 1);
  const off = tune({ COZY: 0 });
  assert.deepEqual(finishAt(0, off), { pass: false, grade: 0, vignette: 0, bloom: 0 });
  assert.equal(hazeFog('#d2ecfa', 'meadow-day', off), '#d2ecfa');
  assert.deepEqual(shadowLook(off), { blob: 1, extend: false, warm: null });
  setTunable('COZY', 0); assert.equal(finishAt(0, TUNE).pass, false); resetTunables();
});

test('CZL1: the quality ladder: rungs 0-1 full pass, 2 no glow, 3 the grade only', () => {
  assert.deepEqual(QUALITY_RUNGS.map(r => r.finish), ['full', 'full', 'noBloom', 'grade']);
  const B = { ...COZY_PRESETS.C, VIGNETTE: TUNABLES.VIGNETTE.def }; // the defaults
  for (const r of [0, 1]) assert.deepEqual(finishAt(r, TUNE), { pass: true, grade: B.GRADE_WARMTH, vignette: B.VIGNETTE, bloom: B.BLOOM });
  assert.deepEqual(finishAt(2, TUNE), { pass: true, grade: B.GRADE_WARMTH, vignette: B.VIGNETTE, bloom: 0 });
  assert.deepEqual(finishAt(3, TUNE), { pass: true, grade: B.GRADE_WARMTH, vignette: 0, bloom: 0 });
  assert.equal(finishAt(3, tune({ GRADE_WARMTH: 0 })).pass, false); // nothing left to draw: straight to the canvas
  assert.equal(finishAt(0, tune({ GRADE_WARMTH: 0, VIGNETTE: 0, BLOOM: 0 })).pass, false);
});

test('CZL1: the haze fog: part of the way to each real set\'s tint by HAZE; other sets keep their fog', () => {
  for (const id of Object.keys(HAZE_TINTS)) assert.ok(BIOMES[id] ?? Object.values(BIOMES).some(b => b.id === id), `${id} is a real set`);
  assert.equal(hazeFog('#d2ecfa', 'meadow-day', tune({ HAZE: 1 })), HAZE_TINTS['meadow-day']);
  assert.equal(hazeFog('#d2ecfa', 'meadow-day', tune({ HAZE: 0 })), '#d2ecfa');
  assert.equal(hazeFog('#d2ecfa', 'meadow-day', tune({ HAZE: 0.5 })), '#e9eadf'); // preset B
  assert.equal(hazeFog('#d2ecfa', 'meadow-day', TUNE), hazeFog('#d2ecfa', 'meadow-day', tune({ HAZE: 0.75 }))); // the default, C
  assert.equal(hazeFog('#aabbcc', 'mtn-default', TUNE), '#aabbcc');
});

test('CZL1: the grade warms highlights and shade, spares the blue sky and leaves mid greens nearly alone', () => {
  const w = 0.6, d = (a, b) => b.map((v, i) => v - a[i]);
  const cloud = [236, 240, 246], snow = [250, 250, 250], sky = [90, 160, 235], grass = [92, 158, 62], shade = [40, 70, 45];
  const dc = d(cloud, gradeRgb(cloud, w)), dsky = d(sky, gradeRgb(sky, w)), dg = d(grass, gradeRgb(grass, w)), ds = d(shade, gradeRgb(shade, w));
  assert.ok(dc[0] > 8 && dc[2] < -8, `clouds go cream ${dc}`);
  assert.ok(gradeRgb(snow, w)[0] > gradeRgb(snow, w)[2] + 15, 'snow picks up gold');
  assert.ok(Math.abs(dsky[0]) < 3 && Math.abs(dsky[2]) < 3, `the blue sky is spared ${dsky}`);
  assert.ok(dg.every(v => Math.abs(v) < 8), `mid green stays fresh ${dg}`);
  assert.ok(ds[0] > 2 && ds[0] > ds[2], `shade reads warm ${ds}`);
  assert.deepEqual(gradeRgb(grass, 0), grass);
});

test('CZL1: the vignette: none in the middle, most in the bottom corners, lighter at the top, warm brown', () => {
  const a = 844 / 390, s = 0.4;
  assert.deepEqual(vignetteAt(0.5, 0.5, a, s), [0, 0, 0]);
  const bottom = vignetteAt(0, 1, a, s), top = vignetteAt(0, 0, a, s);
  assert.ok(bottom[2] > 0.15 && bottom[2] <= 0.2 + 1e-9, `up to 20 % darker at B (${bottom})`);
  assert.ok(top[2] < bottom[2] * 0.5, 'lighter at the top');
  assert.ok(bottom[0] < bottom[1] && bottom[1] < bottom[2], 'blue darkens most: warm, not grey');
});

test('CZL1: the glow keeps only the bright parts; the warm shadow tint', () => {
  assert.equal(bloomKeep([120, 150, 90]), 0);
  assert.equal(bloomKeep([250, 250, 250]), 1);
  assert.deepEqual(warmShadow([53, 106, 64], [0.89, 0.85, 0.8]), [47, 90, 51]); // meadow #356a40 → #2f5a33 (SPEC §1.5)
  assert.deepEqual(warmShadow([1, 2, 3], null), [1, 2, 3]);
});

test('CZL1: blobShadows is treeShadows for any round thing; landNear fades into the sand', () => {
  const sun = [30, 40, -20], tree = { type: 'tree', x: 3, z: -7, canopyR: 2.5 };
  assert.deepEqual(blobShadows([{ x: 3, z: -7, r: 2.5 }], sun), treeShadows([tree], sun));
  const W = 20, H = 3, land = new Uint8Array(W * H).map((_, k) => (k % W < 10 ? 1 : 0));
  const n = landNear(land, W, H, 3);
  assert.ok(n[1 * W + 10] > 0.3 && n[1 * W + 10] < 0.6, 'about half on the edge');
  assert.ok(n[1 * W + 12] > 0 && n[1 * W + 12] < n[1 * W + 10], 'fading inside');
  assert.equal(n[1 * W + 15], 0, 'none past the band');
});
