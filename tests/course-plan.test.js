// TL4: every real course against its own plan (src/holes/<course>/plan.js): each hole validates, has the plan's par,
// difficulty and length (inside the course's range per par, within 15 m of the plan), the course's par adds up and
// its set lists the holes in order. A new course needs no edit here: its plan.js is read from its folder.
// (Moved from tests/meadow.test.js PLAN and tests/mtn.test.js, unchanged.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, HOLES, SETS, checkHoleLooks } from '../src/holes/sets.js';
import { validateHole } from '../src/core/validate.js';
import { holeLength } from '../src/core/vec.js';

const PLAN_TOL = 15; // m: a hole plays within this of the plan's length
const plans = new Map();
for (const c of COURSES) plans.set(c.id, (await import(new URL(`../src/holes/${c.dir}/plan.js`, import.meta.url))).default);

for (const c of COURSES) {
  test(`${c.name}: every hole validates and has its plan par, length and difficulty (src/holes/${c.dir}/plan.js)`, () => {
    const plan = plans.get(c.id);
    assert.deepEqual(Object.keys(plan.holes), c.holes.map(h => h.id), 'the plan lists every hole, in playing order');
    for (const h of c.holes) {
      validateHole(h);
      checkHoleLooks(h);
      const [par, len, diff] = plan.holes[h.id];
      assert.equal(h.par, par, h.id);
      assert.equal(h.difficulty, diff, `${h.id} difficulty`);
      if (plan.biome) assert.equal(h.biome, plan.biome, h.id);
      const L = holeLength(h), [lo0, hi] = plan.lengths[h.par], lo = plan.minLength?.[h.id] ?? lo0;
      assert.ok(L >= lo && L <= hi, `${h.id} plays ${L.toFixed(0)} m, outside ${lo}–${hi}`);
      assert.ok(Math.abs(L - len) <= PLAN_TOL, `${h.id} plays ${L.toFixed(0)} m, the plan says about ${len}`);
      assert.equal(HOLES[h.id], h);
    }
    assert.equal(c.holes.reduce((s, h) => s + h.par, 0), plan.par, `${c.name} is a par ${plan.par}`);
    assert.deepEqual(SETS.find(s => s.id === c.id).holes, c.holes.map(h => h.id));
  });
}
