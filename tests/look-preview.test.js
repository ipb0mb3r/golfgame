// VA1 / VA2: the look (on by default; ?tune=LOOK:0 and its keys compare with before): looks only (no lie, collider or budget changes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNE, TUNABLES, HORIZON_AT, HORN_PEAKS_LOOK, LOOK_BUNDLES, GROVES, PERF_BUDGET, QUALITY_RUNGS } from '../src/core/config.js';
import { applyTune, resetAllTunables } from '../src/core/tune.js';
import { horizonTurn, turned, landColour, paintedSurfaces } from '../src/core/lookPreview.js';
import { sceneLayout } from '../src/core/sceneLayout.js';
import { createHolePlay } from '../src/core/play.js';
import { HOLES, readyHole } from '../src/holes/sets.js';
import { resolveBiome, biomeSet, BIOMES } from '../src/biomes/index.js';
import { delta, paletteColour } from '../src/core/biome.js';
import { estimateHole } from './tri-estimate-cache.js';
import { FULL } from './helpers.js';

const KEYS = ['LOOK', 'HORIZON_TURN', 'TREE_GROVES', 'LAND_COLOR', 'TEE_OVAL'];
const state = () => [TUNE.HORIZON_TURN, TUNE.TREE_GROVES, TUNE.TEE_OVAL, TUNE.LAND_COLOR, TUNE.VIGNETTE];
const SAMPLE = ['mdw-01', 'mdw-10', 'mdw-13', 'alp-02', 'alp-04', 'mtn-07'];
const withTune = (t, f) => { applyTune(t); try { return f(); } finally { resetAllTunables(); } };
const holeOf = id => { const hole = readyHole(HOLES[id]), play = createHolePlay(hole, { seed: 7 }); play.reset(); return { hole, play, biome: resolveBiome(hole.biome) }; };

test('VA2: the look is on by default; LOOK:0 is the look before, a key named in the link wins', () => {
  for (const k of KEYS) assert.equal(TUNABLES[k].def, 1, k);
  assert.deepEqual(state(), [1, 1, 1, 1, 0.2]);
  assert.equal(LOOK_BUNDLES.length - 1, TUNABLES.LOOK.max);
  withTune('LOOK:0', () => assert.deepEqual(state(), [0, 0, 0, 0, 0.6]));
  withTune('LOOK:1', () => assert.deepEqual(state(), [1, 1, 1, 1, 0.2]));
  withTune('TREE_GROVES:1,LOOK:0', () => assert.deepEqual(state(), [0, 1, 0, 0, 0.6]));
  withTune('LAND_COLOR:0', () => assert.deepEqual(state(), [1, 1, 1, 0, 0.2]));
  assert.deepEqual(state(), [1, 1, 1, 1, 0.2]);
});

test('VA2: LOOK:0 = no turn, the old land, the real surfaces', () => withTune('LOOK:0', () => {
  const { hole, biome, play } = holeOf('mdw-10');
  assert.equal(horizonTurn(hole, biome), 0);
  assert.equal(landColour(biome), null);
  assert.equal(paintedSurfaces(hole, play.terrain.surfaceAt), play.terrain.surfaceAt);
}));

test('VA1: horizon turn: neighbours differ, alp-01 has the peak straight ahead, the ocean never turns', () => {
  for (const [id, at] of Object.entries(HORIZON_AT)) for (let i = 1; i < at.length; i++) assert.ok(Math.abs(at[i] - at[i - 1]) >= 0.3, `${id} ${i}`);
  withTune('HORIZON_TURN:1', () => {
    const H = HORN_PEAKS_LOOK.hero, tip = H.ang + H.hook * H.r / H.dist;
    assert.ok(Math.abs(horizonTurn(HOLES['alp-01'], biomeSet('alpine-day')) + tip) < 1e-9);
    assert.equal(horizonTurn(HOLES['alp-02'], { id: 'island-day', backdrop: 'ocean' }), 0);
    assert.ok(horizonTurn(HOLES['mdw-01'], biomeSet('meadow-day')) !== 0);
  });
  const p = turned(0, -10, 0.3); // ahead → to the right
  assert.ok(p.x > 0 && Math.abs(Math.atan2(p.x, -p.z) - 0.3) < 1e-12);
});

test('VA2: each biome draws its own land colour: the meadow yellow, apart from the fairway and the rough; others as before', () => {
  assert.equal(landColour(biomeSet('meadow-day')), '#faee60');
  for (const set of Object.values(BIOMES)) {
    const P = set.palette;
    if (!P.land) { assert.equal(landColour(set), null); assert.equal(paletteColour(P, 'land'), P.deepRough); continue; }
    for (const k of ['fairwayA', 'fairwayB', 'rough', 'roughDeep']) assert.ok(delta(P.land, paletteColour(P, k)).dE >= 15, `${set.id} land / ${k}`);
  }
});

test('VA1: the oval tee only repaints the tee box\'s corners', () => withTune('TEE_OVAL:1', () => {
  for (const id of ['mdw-10', 'alp-04', 'pl-01']) {
    const { hole, play } = holeOf(id), real = play.terrain.surfaceAt, painted = paintedSurfaces(hole, real), { x: tx, z: tz } = hole.tee;
    let changed = 0;
    for (let x = -8; x <= 8; x += 0.25) for (let z = -8; z <= 8; z += 0.25) {
      const a = real(tx + x, tz + z), b = painted(tx + x, tz + z);
      if (a !== b) { changed++; assert.equal(a, 'tee'); assert.ok(Math.abs(x) > 1 && Math.abs(z) > 1); }
    }
    assert.ok(changed > 0, id);
    assert.equal(painted(tx, tz), 'tee');
    assert.equal(painted(tx + 2.6, tz - 1.2), 'tee'); // under the markers
    assert.notEqual(painted(tx + 3.4, tz + 3.9), 'tee');
  }
}));

test('VA1: groves: the same every time, only beyond OB, no more trees than today, wider sizes, nothing in play moves', () => {
  for (const id of SAMPLE) {
    const { hole, play, biome } = holeOf(id), before = JSON.stringify(play.obstacles), S = play.terrain.surfaceAt;
    const today = withTune('TREE_GROVES:0', () => sceneLayout(hole, play.terrain, biome).trees.spots);
    withTune('TREE_GROVES:1', () => {
      const a = sceneLayout(hole, play.terrain, biome).trees.spots, b = sceneLayout(hole, play.terrain, biome).trees.spots;
      assert.deepEqual(a, b);
      assert.ok(a.length <= today.length && a.length > today.length * 0.8, `${id}: ${a.length} of ${today.length}`);
      for (const [x, z, s] of a) {
        assert.equal(S(x, z), 'ob');
        const d = Math.max(0, GROVES.canopyR * s - GROVES.overhang);
        for (let i = 0; i < 4; i++) assert.equal(S(x + Math.cos(i * Math.PI / 2) * d, z + Math.sin(i * Math.PI / 2) * d), 'ob');
      }
      const sizes = a.map(t => t[2]);
      assert.ok(Math.min(...sizes) < 0.7 && Math.max(...sizes) > 1.8, `${id} sizes`);
      // grouped: the typical nearest neighbour is much closer than with today's even scatter
      const near = l => l.map(([x, z], i) => Math.min(...l.map(([u, v], j) => (i === j ? Infinity : Math.hypot(u - x, v - z))))).sort((p, q) => p - q)[l.length >> 1];
      assert.ok(near(a) < near(today) * 0.75, `${id}: ${near(a)} vs ${near(today)}`);
    });
    assert.equal(JSON.stringify(play.obstacles), before);
  }
});

test('VA2: with the look on, holes stay within the triangle budget at every quality rung (fast run: a sample)', () => {
  for (const id of FULL ? Object.keys(HOLES) : ['mdw-09', 'mdw-10']) for (let rung = 0; rung < QUALITY_RUNGS.length; rung++) withTune('LOOK:1', () => {
    const e = estimateHole(id, rung);
    assert.ok(Math.max(e.tee, e.flyover) <= PERF_BUDGET.triangles, `${id} rung ${rung}: ${e.tee} / ${e.flyover}`);
  });
});
