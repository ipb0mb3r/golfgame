// GB7 (Gate B test T4, T5, T6): boundary cases. The cup edge, power 0 and 1 through the hole flow, a biome set with
// only the required keys, and bad `layups` data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testHole } from './helpers.js';
import { createHolePlay } from '../src/core/play.js';
import { CUP_R, CUP_FLY_IN, MIN_POWER, TUNE } from '../src/core/config.js';
import { validateHole } from '../src/core/validate.js';
import { validateBiomeSet, normalizeBiomeSet, pieceColours, parseColour, OPTIONAL_PALETTE_KEYS, PICKS, flagColour } from '../src/core/biome.js';
import { LIBRARY } from '../src/biomes/library.js';
import { BIOMES } from '../src/biomes/index.js';
import { HOLES } from '../src/holes/sets.js';

const MM = 0.001;
const CUP = { x: 0, z: -3 };
const flat = () => testHole({ cup: CUP });

// --- T4: the cup edge (core/ball.js: in when the distance is < CUP_R, strictly; on the fly when < CUP_R × CUP_FLY_IN)
// A ball rolling slowly along x so that it passes the cup centre's line at distance `d` (its z is offset by d)
function rollPast(d, speed = 0.5) {
  const play = createHolePlay(flat(), { seed: 1 });
  play.ball.pos.x = 0.08; play.ball.pos.z = CUP.z + d; play.ball.pos.y = 0; // reaches the cup line at ~0.3 m/s
  play.ball.launch({ kind: 'putt', vel: { x: -speed, y: 0, z: 0 }, curve: { x: 0, y: 0, z: 0 }, spinFactor: 1 });
  return play.simulate();
}
function dropAt(d) {
  const play = createHolePlay(flat(), { seed: 1 });
  play.ball.pos.x = d; play.ball.pos.z = CUP.z; play.ball.pos.y = 0.01;
  play.ball.launch({ kind: 'full', vel: { x: 0, y: -1, z: 0 }, curve: { x: 0, y: 0, z: 0 }, spinFactor: 1 });
  return play.simulate();
}

test('T4: a slow roll passing 1 mm inside the cup edge drops; 1 mm outside it rolls by', () => {
  assert.ok(0.5 < TUNE.CUP_CAPTURE_SPEED, "slow enough to be captured");
  assert.deepEqual(rollPast(CUP_R - MM), { type: 'holed', how: 'roll' });
  assert.equal(rollPast(CUP_R + MM).type, 'stopped');
});

test('T4: landing on the fly 1 mm inside CUP_R × CUP_FLY_IN goes in; 1 mm outside does not drop on the fly', () => {
  assert.deepEqual(dropAt(CUP_R * CUP_FLY_IN - MM), { type: 'holed', how: 'fly' });
  assert.notDeepEqual(dropAt(CUP_R * CUP_FLY_IN + MM), { type: 'holed', how: 'fly' });
});

// --- T4: power 0 and 1 through play.hit (the MIN_POWER floor, the 100% cap)
function endOf(hole, start, power) {
  const p = createHolePlay(hole, { seed: 1 }); p.reset({ seed: 1, wind: { x: 0, z: 0 }, ...start });
  if (!p.hit(power, 0)) return null;
  const ev = p.simulate();
  return { type: ev.type, x: p.ball.pos.x, z: p.ball.pos.z, strokes: p.strokes };
}
test('T4: power 0 hits at MIN_POWER, power 1 is a full shot and anything above 1 is the same full shot (full shot and putt)', () => {
  const tee = { }, green = { ball: { x: 0, z: -126 }, strokes: 1 };
  const hole = HOLES['pl-01'];
  for (const [what, start] of [['full shot', tee], ['putt', green]]) {
    const zero = endOf(hole, start, 0), min = endOf(hole, start, MIN_POWER), one = endOf(hole, start, 1), over = endOf(hole, start, 1.01);
    assert.ok(zero && one, what);
    assert.deepEqual(zero, min, `${what}: power 0 = MIN_POWER`);
    assert.deepEqual(over, one, `${what}: power 1.01 = power 1`);
    assert.equal(zero.strokes, (start.strokes ?? 0) + 1, `${what}: power 0 still counts a stroke and moves the ball`);
    const from = start.ball ?? hole.tee;
    assert.ok(Math.hypot(one.x - from.x, one.z - from.z) > Math.hypot(zero.x - from.x, zero.z - from.z), `${what}: 1 goes further than 0`);
  }
});

// --- T6: a biome set with only the required keys validates, and every library piece resolves its slots (fallbacks)
const OPTIONAL_FIELDS = Object.entries(PICKS).filter(([, r]) => r.optional).map(([k]) => k);
function minimalSet() {
  const base = BIOMES['meadow-day'], set = structuredClone(base);
  set.id = 'minimal-test';
  for (const k of Object.keys(OPTIONAL_PALETTE_KEYS)) delete set.palette[k];
  for (const k of [...OPTIONAL_FIELDS, 'light']) delete set[k];
  return set;
}
test('T6: a set with only the required keys validates, and every piece of every library group gets every slot colour', () => {
  const set = minimalSet();
  assert.ok(OPTIONAL_FIELDS.length && Object.keys(OPTIONAL_PALETTE_KEYS).every(k => !(k in set.palette)));
  assert.equal(validateBiomeSet(set, LIBRARY), set);
  const resolved = normalizeBiomeSet(set), colours = pieceColours(resolved, LIBRARY);
  let pieces = 0;
  for (const [group, list] of Object.entries(LIBRARY)) {
    if (!list || typeof list !== 'object') continue;
    for (const [id, piece] of Object.entries(list)) {
      if (!piece?.slots) continue;
      const c = colours(group, id);
      for (const slot of Object.keys(piece.slots)) assert.ok(parseColour(c[slot]), `${group}.${id}.${slot} → ${c[slot]} (no fallback?)`);
      pieces++;
    }
  }
  assert.ok(pieces > 20, `${pieces} pieces`);
  assert.ok(parseColour(flagColour(resolved, LIBRARY)));
  assert.deepEqual(resolved.fences ?? [], []);
  assert.deepEqual(resolved.eventProps ?? [], []);
});

// --- T5: bad layups data
const hole1 = HOLES['pl-01'];
test('T5: layups must be a non-empty list of finite { x, z } points off water and OB', () => {
  const bad = layups => () => validateHole({ ...hole1, layups });
  const msg = /hole "pl-01": layups must be a list of \{ x, z \} points with finite numbers/;
  assert.throws(bad([]), msg, 'empty list');
  assert.throws(bad({ x: 0, z: -50 }), msg, 'not a list');
  assert.throws(bad('0,-50'), msg, 'a string');
  assert.throws(bad([{ x: NaN, z: -50 }]), msg, 'NaN');
  assert.throws(bad([{ x: Infinity, z: -50 }]), msg, 'Infinity');
  assert.throws(bad([{ x: '0', z: -50 }]), msg, 'a number as text');
  assert.throws(bad([{ x: 0 }]), msg, 'no z');
  assert.throws(bad([[0, -50]]), msg, 'a pair instead of { x, z }');
  assert.throws(bad([{ x: -20, z: -92 }]), /layups point \(-20, -92\) is in water/, 'in the pond');
  assert.throws(bad([{ x: 0, z: -40 }, { x: 5000, z: 0 }]), /layups point \(5000, 0\) is in ob/, 'off the map');
  assert.doesNotThrow(bad([{ x: 0, z: -40 }]));
});
