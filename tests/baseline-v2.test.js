// Baseline v2: shots recorded from the shared engine itself. The engine is frame-rate independent,
// so they must replay within 0.01 m. If a PR changes the feel on purpose, re-record with
// `node tools/record-baseline-v2.mjs` and explain why in the PR (AGENTS.md coding rule 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHOTS, playShot } from './baseline-v2.shots.js';
import { pairV2 } from './baseline-lookup.js';

// GB6 (Gate B maint M4): each shot is played from its definition in baseline-v2.shots.js (the one place to edit a
// shot) and compared with the end recorded under the same NAME in the JSON. A name on one side only fails loudly.
const base = JSON.parse(readFileSync(new URL('./fixtures/baseline-v2.json', import.meta.url), 'utf8'));
const pairs = pairV2(SHOTS, base.shots);

test('baseline v2: every defined shot is recorded and every recorded shot is defined (matched by name)', () => {
  assert.equal(pairs.length, base.shots.length);
});

for (const [i, { def: shot, end: e }] of pairs.entries()) {
  test(`baseline v2 #${i + 1} ${shot.name}`, () => {
    const r = playShot(shot);
    assert.equal(r.club, e.club, 'auto-picked club');
    assert.equal(r.event, e.event, 'how the shot ended');
    assert.equal(r.reason, e.reason, 'why it stopped (P10)');
    assert.equal(r.strokes, e.strokes, 'strokes');
    assert.equal(r.lippedOut ?? false, e.lippedOut ?? false, 'lipped out on the way');
    const d = Math.hypot(r.x - e.x, r.y - e.y, r.z - e.z);
    assert.ok(d <= base.tolerance, `rest position off by ${d.toFixed(4)} m (recorded ${e.x.toFixed(3)}, ${e.z.toFixed(3)}; now ${r.x.toFixed(3)}, ${r.z.toFixed(3)})`);
  });
}
