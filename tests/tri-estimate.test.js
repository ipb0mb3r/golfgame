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
import { estimateHole, pickedRung, cached, readCache, keyOf } from './tri-estimate-cache.js';
import { sphereTris, cylinderTris, coneTris, icosaTris } from '../src/core/triEstimate.js';

const cache = readCache();
const pct = v => `${(((PERF_BUDGET.triangles - v) / PERF_BUDGET.triangles) * 100).toFixed(1)} %`;

// L4: a hole over the budget at rung 0 no longer fails: the game draws it at the lowest quality rung that fits
// (core/quality.js pickRung, Auto). It fails only when even the lightest rung is over. Each test reports its rung.
for (const id of Object.keys(HOLES)) {
  test(`GB8 + L4: ${id} draws at most PERF_BUDGET.triangles at its quality rung (tee view and flyover peak, core estimate)`, t => {
    const hit = cached(id, cache);
    const e = FULL || !hit ? estimateHole(id) : hit;
    const picked = FULL || !hit?.picked ? pickedRung(id, e) : hit.picked;
    if (FULL && hit) assert.deepEqual({ tee: e.tee, flyover: e.flyover, parts: e.parts, picked }, { tee: hit.tee, flyover: hit.flyover, parts: hit.parts, picked: hit.picked },
      `${id}: the cached estimate (key ${keyOf(id)}) differs from the code: a file it depends on is missing from its key (tests/tri-estimate-cache.js)`);
    t.diagnostic(`${id}: rung ${picked.rung} (rung 0: tee ${e.tee}, flyover ${e.flyover}, margin ${pct(Math.max(e.tee, e.flyover))}${picked.rung ? `; rung ${picked.rung}: ${Math.max(picked.tee, picked.flyover)}` : ''})`);
    for (const [view, v] of [['tee view', picked.tee], ['flyover peak', picked.flyover]]) {
      assert.ok(v <= PERF_BUDGET.triangles, `${id}: ${view} ≈ ${v} triangles at rung ${picked.rung} (the lightest the ladder has), over the ${PERF_BUDGET.triangles} budget (margin ${pct(v)}; the estimate is within ~1 % of perf-check). Rung 0 parts: ${JSON.stringify(e.parts)}`);
    }
    if (picked.rung === 0) assert.deepEqual([picked.tee, picked.flyover], [e.tee, e.flyover]);
  });
}

test('GB8: the Three.js primitive counts the estimate uses match three r187 (vendor)', async () => {
  const T = await import('../vendor/three-0.187.0/three.module.js'), tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  for (const [w, h] of [[12, 8], [20, 12], [32, 16]]) assert.equal(sphereTris(w, h), tris(new T.SphereGeometry(1, w, h)));
  for (const n of [6, 10]) assert.equal(cylinderTris(n), tris(new T.CylinderGeometry(1, 1, 1, n)));
  assert.equal(coneTris(7), tris(new T.ConeGeometry(1, 1, 7)));
  assert.equal(icosaTris(2), tris(new T.IcosahedronGeometry(1, 2)));
});
