// TL2: the hole study (tools/hole-study.mjs, src/core/holeStudy.js): a "good, not perfect" player must score near par on
// every real-course hole. The player and the limits are in config/study.js (HOLE_STUDY). Heavy: a hole takes 1-13 s, so
// results come from tests/fixtures/hole-study.json when the sources are unchanged (tests/hole-study-cache.js), the fast
// run checks every 3rd hole (sampledHole) and FULL=1 every hole. A fresh hole or an edited source is studied afresh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLE_STUDY } from '../src/core/config.js';
import { studyHole, suggestDifficulty } from '../src/core/holeStudy.js';
import { realHoles } from '../tools/hole-study.mjs';
import { studyOf, cachedStudy } from './hole-study-cache.js';
import { sampledHole, fullOnly } from './helpers.js';

// Holes known to be too hard for a good player today. Each is listed with its measured numbers and must be removed once
// fixed: the test fails when a listed hole passes (so the list never goes stale) and when an unlisted hole fails.
const KNOWN_HARD = {
  // default aim crosses water, no `layups`. Measured 2026-12-05: +2.1 vs par, 2.4 penalties a round, 11 of 24 picked up.
  // Remove when the course designer adds layups (TL2 follow-up).
  'mtn-04': 'avg +2.13, 2.38 penalties',
  // default aim crosses water, no `layups`. Measured 2026-12-05: +3.8 vs par, 3.5 penalties a round, 16 of 24 picked up.
  // Remove when the course designer adds layups (TL2 follow-up).
  'mtn-09': 'avg +3.75, 3.54 penalties',
};
const { minVsPar, maxVsPar, maxPenalties } = HOLE_STUDY.limits;
const problem = r => r.vsPar < minVsPar ? `average ${r.vsPar.toFixed(2)} vs par is below ${minVsPar} (too easy)`
  : r.vsPar > maxVsPar ? `average +${r.vsPar.toFixed(2)} vs par is above +${maxVsPar} (too hard)`
  : r.penalties > maxPenalties ? `${r.penalties.toFixed(2)} penalties a round is above ${maxPenalties}` : null;

for (const hole of realHoles()) {
  test(`TL2: ${hole.id} plays near par for a good player (par ${minVsPar}..+${maxVsPar}, <= ${maxPenalties} penalties)`, { skip: sampledHole(hole.id) ? false : 'full suite only: FULL=1 node --test' }, () => {
    const r = studyOf(hole), why = problem(r);
    if (KNOWN_HARD[hole.id]) assert.ok(why, `${hole.id} is in KNOWN_HARD but now passes (${r.vsPar.toFixed(2)} vs par, ${r.penalties.toFixed(2)} pen): remove it from KNOWN_HARD`);
    else assert.equal(why, null, `${hole.id}: ${why}. Run node tools/hole-study.mjs --hole ${hole.id}; fix the hole (layups, hazards) or ask the PM`);
  });
}

test('TL2: the cached study equals a fresh one (the study is deterministic)', fullOnly, () => {
  const hole = realHoles().find(h => h.id === 'mdw-03'), c = cachedStudy(hole);
  if (!c) return; // nothing cached for these sources: the hole tests above already studied it afresh
  assert.deepEqual(studyHole(hole), c);
});

test('TL2: a study with few rounds is deterministic', () => {
  const hole = realHoles().find(h => h.id === 'mdw-06');
  assert.deepEqual(studyHole(hole, { seeds: 2 }), studyHole(hole, { seeds: 2 }));
});

test('TL2: the suggested difficulty follows the bounds', () => {
  assert.equal(suggestDifficulty(-0.5, 0), 1);
  assert.equal(suggestDifficulty(-0.1, 0), 2);
  assert.equal(suggestDifficulty(0.1, 0), 3);
  assert.equal(suggestDifficulty(0.3, 0), 4);
  assert.equal(suggestDifficulty(0.6, 0), 5);
  assert.equal(suggestDifficulty(0, 0.4), 3, 'penalties count half a stroke each (trouble +0.2)');
  assert.equal(suggestDifficulty(2.1, 2.4), 5);
});

test('TL2: every real-course hole is in the study and KNOWN_HARD names real holes', () => {
  const ids = new Set(realHoles().map(h => h.id));
  assert.ok(ids.size >= 24 && !ids.has('pl-01'));
  for (const id of Object.keys(KNOWN_HARD)) assert.ok(ids.has(id), id);
});
