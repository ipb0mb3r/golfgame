// GB8 (scal S1/S2): every hole's triangles (tee view and flyover peak) within PERF_BUDGET.triangles, from the
// pure estimate src/core/triEstimate.js (calibrated against tools/perf-check.mjs: within 1 % on every hole).
// Fast run: a hole whose cached result (tests/fixtures/tri-estimate.json) still matches its source files is read
// from it, any other is worked out now (refresh the cache: node tools/tri-estimate.mjs --write). FULL=1: every
// hole is worked out, and a matching cached entry must agree with it exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLES } from '../src/holes/sets.js';
import { PERF_BUDGET } from '../src/core/config.js';
import { FULL } from './helpers.js';
import { estimateHole, cached, readCache, keyOf } from './tri-estimate-cache.js';
import { sphereTris, cylinderTris, coneTris, icosaTris } from '../src/core/triEstimate.js';

const cache = readCache();
const pct = v => `${(((PERF_BUDGET.triangles - v) / PERF_BUDGET.triangles) * 100).toFixed(1)} %`;

for (const id of Object.keys(HOLES)) {
  test(`GB8: ${id} draws at most PERF_BUDGET.triangles (tee view and flyover peak, core estimate)`, () => {
    const hit = cached(id, cache);
    const e = FULL || !hit ? estimateHole(id) : hit;
    if (FULL && hit) assert.deepEqual({ tee: e.tee, flyover: e.flyover, parts: e.parts }, { tee: hit.tee, flyover: hit.flyover, parts: hit.parts },
      `${id}: the cached estimate (key ${keyOf(id)}) differs from the code: a file it depends on is missing from its key (tests/tri-estimate-cache.js)`);
    for (const [view, v] of [['tee view', e.tee], ['flyover peak', e.flyover]]) {
      assert.ok(v <= PERF_BUDGET.triangles, `${id}: ${view} ≈ ${v} triangles, over the ${PERF_BUDGET.triangles} budget (margin ${pct(v)}; the estimate is within ~1 % of perf-check). Parts: ${JSON.stringify(e.parts)}`);
    }
  });
}

test('GB8: the Three.js primitive counts the estimate uses match three r187 (vendor)', async () => {
  const T = await import('../vendor/three-0.187.0/three.module.js'), tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  for (const [w, h] of [[12, 8], [20, 12], [32, 16]]) assert.equal(sphereTris(w, h), tris(new T.SphereGeometry(1, w, h)));
  for (const n of [6, 10]) assert.equal(cylinderTris(n), tris(new T.CylinderGeometry(1, 1, 1, n)));
  assert.equal(coneTris(7), tris(new T.ConeGeometry(1, 1, 7)));
  assert.equal(icosaTris(2), tris(new T.IcosahedronGeometry(1, 2)));
});
