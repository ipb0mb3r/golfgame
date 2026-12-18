// CZ3 (UI spec docs/ui/cozy/SPEC.md §4): the result stamp, the round dots and the pencil marks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stampKind, STAMP_COLORS, dotKind, markKind, dotRange } from '../src/core/scorecard.js';
import { createRound } from '../src/core/round.js';
import { HOLES } from '../src/holes/sets.js';

const row = (strokes, par, extra = {}) => ({ number: 1, par, strokes, toPar: strokes == null ? null : strokes - par, pickedUp: false, ...extra });

test('CZ3: the result stamp kind follows the result (sun for eagle and better and a hole in one, clay over par)', () => {
  assert.equal(stampKind(row(1, 3)), 'sun');   // hole in one
  assert.equal(stampKind(row(2, 4)), 'sun');   // eagle
  assert.equal(stampKind(row(2, 5)), 'sun');   // albatross
  assert.equal(stampKind(row(3, 4)), 'good');  // birdie
  assert.equal(stampKind(row(4, 4)), 'par');
  assert.equal(stampKind(row(5, 4)), 'over');  // bogey
  assert.equal(stampKind(row(8, 4)), 'over');  // +4
  assert.equal(stampKind(row(10, 4, { pickedUp: true })), 'pu');
});

test('CZ3: every stamp kind has its spec §3 tokens, and each token exists on :root in index.html', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.deepEqual(STAMP_COLORS.good, ['--forest', '--forest-soft']);
  assert.deepEqual(STAMP_COLORS.sun, ['--sun-deep', '--sun-soft']);
  assert.deepEqual(STAMP_COLORS.par, ['--ink', '--paper-2']);
  assert.deepEqual(STAMP_COLORS.over, ['--clay', '--clay-soft']);
  assert.equal(STAMP_COLORS.pu[0], '--clay');
  for (const [k, pair] of Object.entries(STAMP_COLORS)) for (const t of pair) assert.ok(html.includes(`${t}:`), `${k}: ${t} is defined`);
  for (const r of [row(1, 3), row(3, 4), row(4, 4), row(6, 4), row(10, 4, { pickedUp: true })]) assert.ok(STAMP_COLORS[stampKind(r)]);
});

test('CZ3: round dots: under / par / over / to come; picked up counts as over', () => {
  assert.equal(dotKind(row(3, 4)), 'under');
  assert.equal(dotKind(row(1, 3)), 'under');
  assert.equal(dotKind(row(4, 4)), 'par');
  assert.equal(dotKind(row(5, 4)), 'over');
  assert.equal(dotKind(row(10, 4, { pickedUp: true })), 'over');
  assert.equal(dotKind(row(null, 4)), 'todo');
  assert.equal(dotKind(null), 'todo');
});

test('CZ3: pencil marks: eagle sun, birdie circle, par plain, bogey square, double+ double square, picked up', () => {
  assert.equal(markKind(row(1, 3)), 'eagle');
  assert.equal(markKind(row(3, 5)), 'eagle');
  assert.equal(markKind(row(2, 5)), 'eagle');
  assert.equal(markKind(row(2, 3)), 'birdie');
  assert.equal(markKind(row(3, 3)), 'par');
  assert.equal(markKind(row(4, 3)), 'bogey');
  assert.equal(markKind(row(5, 3)), 'double');
  assert.equal(markKind(row(9, 3)), 'double');
  assert.equal(markKind(row(10, 4, { pickedUp: true })), 'pu');
  assert.equal(markKind(row(null, 4)), 'none');
});

test('CZ3: the dots show the whole round up to 9 holes, else the group of 9 holding the hole (as the scorecard)', () => {
  assert.deepEqual(dotRange(1, 1), { from: 1, to: 1 });
  assert.deepEqual(dotRange(3, 2), { from: 1, to: 3 });
  assert.deepEqual(dotRange(9, 9), { from: 1, to: 9 });
  assert.deepEqual(dotRange(18, 9), { from: 1, to: 9 });
  assert.deepEqual(dotRange(18, 10), { from: 10, to: 18 });
  assert.deepEqual(dotRange(20, 19), { from: 19, to: 20 });
  assert.deepEqual(dotRange(12, 11), { from: 10, to: 12 });
  // the same groups as round.groups()
  const ids = Object.keys(HOLES).slice(0, 3);
  const set = { id: 't', name: 'T', holes: Array.from({ length: 22 }, (_, i) => ids[i % 3]) };
  const round = createRound(set, { seed: 1, getHole: id => HOLES[id] });
  for (const g of round.groups()) for (const r of g.rows) {
    const d = dotRange(22, r.number);
    assert.deepEqual([d.from, d.to], [g.rows[0].number, g.rows.at(-1).number], `hole ${r.number}`);
  }
});
