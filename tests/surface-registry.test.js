// L3 (S5): one surface registry (core/surfaces.js SURFACE_REGISTRY). Every per-surface table derives from it, so a new
// surface is one row there; this test fails when a derived table misses a surface or names a key no set has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SURFACE_REGISTRY, BASE_SURFACES, SURFACE_LOOKS, makeSurfaceTable } from '../src/core/surfaces.js';
import { KINDS, KIND, KIND_KEYS, BANDS, kindOf } from '../src/core/ground.js';
import { SURFACE_KEYS } from '../src/game/coursePainter.js';
import { GROUND_LOOK, SMALL_PROPS } from '../src/core/config.js';
import { ALL_PALETTE_KEYS, fullPalette } from '../src/core/biome.js';
import { BIOMES } from '../src/biomes/dev-index.js';

const IDS = Object.keys(SURFACE_REGISTRY);

test('every BASE_SURFACES id is in every derived table', () => {
  assert.deepEqual(Object.keys(BASE_SURFACES), IDS);
  assert.deepEqual(Object.keys(SURFACE_LOOKS), IDS);
  for (const id of IDS) {
    assert.ok(Object.hasOwn(KIND, id), `ground KINDS: ${id}`);
    assert.equal(kindOf(id), SURFACE_LOOKS[id].kind, `kindOf(${id})`);
    assert.equal(KIND_KEYS[id], SURFACE_LOOKS[id].paint, `ground KIND_KEYS: ${id}`);
    assert.ok(Object.hasOwn(GROUND_LOOK.kinds, id), `config GROUND_LOOK.kinds: ${id}`);
    if (!SURFACE_LOOKS[id].striped) assert.equal(SURFACE_KEYS[id], SURFACE_LOOKS[id].paint, `coursePainter SURFACE_KEYS: ${id}`);
    assert.ok(Object.hasOwn(makeSurfaceTable({}), id), `makeSurfaceTable: ${id}`);
  }
  // the drawn-only bands are drawn too, and nothing else is
  assert.deepEqual([...KINDS].sort(), [...IDS, ...Object.keys(BANDS)].sort());
  for (const k of KINDS) assert.ok(Object.hasOwn(GROUND_LOOK.kinds, k), `GROUND_LOOK.kinds: ${k}`);
  // a prop's ground is a real surface
  for (const s of [...SMALL_PROPS.surfaces, ...SMALL_PROPS.shore.land]) assert.ok(IDS.includes(s), `SMALL_PROPS: ${s}`);
});

test('the kind indices the shader mask stores never move', () => {
  // the order before L3 (S24 added deepRough last): a new surface takes index 13 and up
  assert.deepEqual(KINDS, ['ob', 'rough', 'fairway', 'tee', 'fringe', 'green', 'sand', 'water', 'rock', 'edge', 'lip', 'bank', 'deepRough']);
});

test('the physics table is the registry without its looks, frozen', () => {
  for (const id of IDS) {
    const { look, ...physics } = SURFACE_REGISTRY[id];
    assert.ok(look, id);
    assert.deepEqual(BASE_SURFACES[id], physics);
    assert.ok(!('look' in BASE_SURFACES[id]));
    assert.ok(Object.isFrozen(BASE_SURFACES[id]) && Object.isFrozen(SURFACE_REGISTRY[id].look));
  }
});

test('every paint and ring key is a palette key every real set resolves', () => {
  const keys = new Set([...Object.values(SURFACE_LOOKS).flatMap(l => [l.paint, l.ring]), ...Object.values(BANDS).map(b => b.paint)].filter(Boolean));
  for (const k of keys) {
    assert.ok(ALL_PALETTE_KEYS.includes(k), `palette key ${k}`);
    for (const [id, set] of Object.entries(BIOMES)) assert.ok(fullPalette(set.palette)[k], `${id}: ${k}`);
  }
});
