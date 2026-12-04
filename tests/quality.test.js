// L4 (Gate B scal S1): the run-time quality ladder (core/quality.js, config QUALITY_RUNGS). Rung 0 is today's look
// exactly; every rung only takes away looks (never a collider, heightAt, surfaceAt or anything a shot reads); the
// per-hole pick is the same estimate node --test checks (tests/tri-estimate.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_RUNGS, TERRAIN_LOD, TUNE, PERF_BUDGET, QUALITY } from '../src/core/config.js';
import { pickRung, parseQuality, qualityChoice, terrainLod, sceneryTreeKept, smallPropLimits, dprCapAt, msaaAt, msaaRung, tooSlow, treeRank, TOP_RUNG, GRAPHICS } from '../src/core/quality.js';
import { pickHoleRung, estimateTriangles } from '../src/core/triEstimate.js';
import { buildTerrainMesh } from '../src/core/terrainMesh.js';
import { sceneLayout } from '../src/core/sceneLayout.js';
import { obBox } from '../src/core/sceneLayout.js';
import { HOLES, readyHole } from '../src/holes/sets.js';
import { resolveBiome } from '../src/biomes/index.js';
import { createHolePlay } from '../src/core/play.js';
import { sampleTest } from './helpers.js';

const fresh = id => { const hole = readyHole(HOLES[id]); return { hole, play: createHolePlay(hole, { seed: 7 }), biome: resolveBiome(hole.biome) }; };

test('L4: rung 0 is today: TERRAIN_LOD, every scenery tree, the small props\' tunables, the DPR cap and MSAA as before', () => {
  assert.equal(terrainLod(0), TERRAIN_LOD);
  const kept = sceneryTreeKept(0, { x: 10, z0: 0, z1: -100 });
  for (let i = 0; i < 200; i++) assert.ok(kept(i * 7.3 - 700, -i * 11.1 + 300));
  assert.deepEqual(smallPropLimits(0, TUNE), { maxTris: TUNE.PROP_MAX_TRIS, farKeep: TUNE.PROP_FAR_KEEP, drawDist: TUNE.PROP_DRAW_DIST });
  assert.equal(dprCapAt(0, TUNE), TUNE.DPR_CAP);
  assert.equal(msaaAt(0, TUNE), TUNE.ANTIALIAS >= 0.5);
  assert.equal(msaaRung('auto'), 0);
  assert.equal(msaaRung('high'), 0);
});

test('L4: each rung is at most as heavy as the one before, in every lever (trees, small props, terrain, screen)', () => {
  assert.equal(QUALITY_RUNGS.length, 4);
  for (let r = 1; r <= TOP_RUNG; r++) {
    const a = QUALITY_RUNGS[r - 1], b = QUALITY_RUNGS[r];
    assert.ok(b.trees.keep <= a.trees.keep && b.trees.from <= a.trees.from, `rung ${r} trees`);
    for (const k of ['maxTris', 'farKeep', 'drawDist']) assert.ok(b.props[k] <= a.props[k] && b.props[k] > 0, `rung ${r} props.${k}`);
    for (const k of ['tol', 'roughTol', 'farScale']) assert.ok(b.terrain[k] >= a.terrain[k], `rung ${r} terrain.${k}`);
    assert.ok((b.dprCap ?? Infinity) <= (a.dprCap ?? Infinity) && (!b.msaa || a.msaa), `rung ${r} screen`);
  }
  assert.ok(QUALITY_RUNGS[TOP_RUNG].dprCap < TUNE.DPR_CAP && !QUALITY_RUNGS[TOP_RUNG].msaa); // the screen is the last lever
  assert.ok(QUALITY_RUNGS.slice(0, TOP_RUNG).every(r => r.dprCap == null && r.msaa));
});

test('L4: pickRung: the lowest rung that fits; High forced, Medium / Low at least 2 / 3, ?quality= exact, the fps floor', () => {
  const B = { triangles: 100 };
  const est = tris => { const asked = []; return { asked, at: r => { asked.push(r); return { tee: tris[r], flyover: tris[r] - 1 }; } }; };
  let e = est([90, 80, 70, 60]);
  assert.deepEqual(pickRung(e.at, B, 'auto'), { rung: 0, fits: true, estimate: { tee: 90, flyover: 89 } });
  assert.deepEqual(e.asked, [0]); // a hole within budget costs one estimate
  e = est([130, 110, 95, 60]);
  assert.equal(pickRung(e.at, B, 'auto').rung, 2);
  assert.deepEqual(e.asked, [0, 1, 2]);
  e = est([130, 120, 110, 105]);
  assert.deepEqual(pickRung(e.at, B, 'auto'), { rung: 3, fits: false, estimate: { tee: 105, flyover: 104 } });
  e = est([130, 110, 95, 60]);
  assert.deepEqual(pickRung(e.at, B, 'high'), { rung: 0, fits: null, estimate: null });
  assert.deepEqual(e.asked, []); // forced: no estimate
  assert.equal(pickRung(est([90, 80, 70, 60]).at, B, 'medium').rung, 2);
  assert.equal(pickRung(est([90, 80, 170, 60]).at, B, 'medium').rung, 3);
  assert.equal(pickRung(est([90, 80, 70, 60]).at, B, 'low').rung, 3);
  for (let r = 0; r <= TOP_RUNG; r++) assert.equal(pickRung(est([130, 130, 130, 130]).at, B, r).rung, r);
  assert.equal(pickRung(est([90, 80, 70, 60]).at, B, 'auto', 1).rung, 1); // the fps net's floor
  assert.equal(pickRung(est([90, 80, 70, 60]).at, B, 'high', 2).rung, 0); // ... never on a forced choice
  assert.equal(pickRung(est([90, 80, 70, 60]).at, B, 'nonsense').rung, 0); // = Auto
});

test('L4: ?quality= and the Graphics setting', () => {
  assert.deepEqual(['auto', 'AUTO', ' 0', '1', '2', '3'].map(parseQuality), ['auto', 'auto', 0, 1, 2, 3]);
  for (const bad of [null, undefined, '', '4', '-1', '1.5', 'high', '__proto__', '01']) assert.equal(parseQuality(bad), null, String(bad));
  assert.deepEqual(GRAPHICS, ['auto', 'high', 'medium', 'low']);
  assert.deepEqual(qualityChoice('auto'), { from: 0, exact: false });
  assert.deepEqual(qualityChoice('high'), { from: 0, exact: true });
  assert.deepEqual(qualityChoice('medium'), { from: 2, exact: false });
  assert.deepEqual(qualityChoice('low'), { from: 3, exact: false });
  assert.deepEqual(qualityChoice(2), { from: 2, exact: true });
  assert.deepEqual(qualityChoice('constructor'), { from: 0, exact: false });
  assert.equal(msaaRung('low'), 3);
  assert.equal(msaaRung(3), 3);
  assert.equal(msaaAt(msaaRung('low'), TUNE), false);
});

test('L4: tree thinning keeps the frame round the hole and is a fixed draw per tree', () => {
  const stakes = { x: 30, z0: 10, z1: -300 }, box = { x0: -30, x1: 30, z0: -300, z1: 10 };
  for (let r = 1; r <= TOP_RUNG; r++) {
    const kept = sceneryTreeKept(r, stakes), t = QUALITY_RUNGS[r].trees;
    let far = 0, keptFar = 0;
    for (let i = 0; i < 4000; i++) {
      const x = ((i * 37) % 400) - 200, z = -((i * 53) % 500) + 100;
      const d = Math.hypot(Math.max(box.x0 - x, 0, x - box.x1), Math.max(box.z0 - z, 0, z - box.z1));
      if (d <= t.from) assert.ok(kept(x, z), `rung ${r}: a tree ${d} m from OB is kept`);
      else { far++; if (kept(x, z)) keptFar++; }
    }
    assert.ok(Math.abs(keptFar / far - t.keep) < 0.05, `rung ${r}: kept ${keptFar}/${far}, asked ${t.keep}`);
  }
  assert.equal(treeRank(12.3, -45.6), treeRank(12.3, -45.6));
  assert.ok(treeRank(12.3, -45.6) >= 0 && treeRank(12.3, -45.6) < 1);
});

test('L4: tooSlow: the median frame time of the first seconds of play against PERF_BUDGET.fpsFloor', () => {
  const frames = (n, dt) => Array(n).fill(dt);
  assert.equal(tooSlow(frames(150, 1 / 60)), false);
  assert.equal(tooSlow(frames(100, 1 / 20)), true);
  assert.equal(tooSlow(frames(QUALITY.fpsNet.minFrames - 1, 1 / 10)), false); // too few frames to say
  assert.equal(tooSlow([...frames(120, 1 / 60), 2, 3]), false); // one hiccup is not a slow phone
  assert.equal(tooSlow(frames(60, 1 / (PERF_BUDGET.fpsFloor + 1))), false);
  assert.equal(tooSlow(frames(60, 1 / (PERF_BUDGET.fpsFloor - 1))), true);
});

// The game picks the rung on a fresh play (pickHoleRung: the ball put on the tee with its default aim, no new wind);
// node --test on play.reset(). Same numbers, and the game's later play.reset() is exactly as without the pick.
// (every hole in the full run; the fast run checks mdw-09, the heaviest, and a sample)
const IDS = ['mdw-09', ...Object.keys(HOLES).filter(id => id !== 'mdw-09')];
IDS.forEach((id, i) => test(`L4: ${id}: the game's pick (fresh play) = the node --test estimate, and no shot moves`, sampleTest(i, 9), () => {
  const a = fresh(id), b = fresh(id);
  const pick = pickHoleRung(a.hole, a.play, a.biome, { choice: 'auto' });
  b.play.reset();
  const e = estimateTriangles(b.hole, b.play, b.biome);
  assert.equal(pick.rung, 0);
  assert.deepEqual({ tee: pick.estimate.tee, flyover: pick.estimate.flyover }, { tee: e.tee, flyover: e.flyover });
  assert.equal(pick.mesh.index.length / 3, e.parts.terrain);
  // then each starts its hole the same way and plays the same shot
  a.play.reset();
  for (const p of [a.play, b.play]) { p.setClub(1); p.setAim(p.aim + 0.03); }
  assert.deepEqual([a.play.wind, a.play.target, a.play.clubIdx], [b.play.wind, b.play.target, b.play.clubIdx]);
  for (const p of [a.play, b.play]) { p.hit(0.9, 0.02); p.simulate(); }
  assert.deepEqual(a.play.ball.pos, b.play.ball.pos);
}));

test('L4: mdw-09: every rung estimates fewer triangles than the one before; the play area is drawn the same at every rung', () => {
  const { hole, play, biome } = fresh('mdw-09');
  play.reset();
  let last = Infinity;
  for (let r = 0; r <= TOP_RUNG; r++) {
    const e = estimateTriangles(hole, play, biome, PERF_BUDGET, { rung: r }), v = Math.max(e.tee, e.flyover);
    assert.ok(v < last, `rung ${r}: ${v} (before ${last})`);
    last = v;
  }
  // the colliders (trees in play) are never thinned: the same count at every rung
  for (let r = 0; r <= TOP_RUNG; r++) assert.equal(estimateTriangles(hole, play, biome, PERF_BUDGET, { rung: r }).parts.treesInPlay, estimateTriangles(hole, play, biome).parts.treesInPlay);
  // the drawn ground on the play area (and the green) is the same mesh at the top rung
  const t = play.terrain, m0 = buildTerrainMesh(hole, t), m3 = buildTerrainMesh(hole, t, terrainLod(TOP_RUNG));
  const play_ = new Set(TERRAIN_LOD.detailSurfaces);
  let n = 0;
  for (let z = hole.map.z0; z <= hole.map.z1; z += 1.7) for (let x = hole.map.x0; x <= hole.map.x1; x += 1.7) {
    if (!play_.has(t.surfaceAt(x, z))) continue;
    n++;
    assert.equal(m3.heightOnMesh(x, z), m0.heightOnMesh(x, z), `(${x}, ${z}) ${t.surfaceAt(x, z)}`);
  }
  assert.ok(n > 1000);
  // and the scenery trees it leaves out are all beyond OB
  const ob = obBox(hole), kept = sceneryTreeKept(TOP_RUNG, hole.scenery.stakes);
  for (const [x, z] of sceneLayout(hole, t, biome).trees.spots) if (!kept(x, z)) assert.ok(x < ob.x0 || x > ob.x1 || z < ob.z0 || z > ob.z1);
});
