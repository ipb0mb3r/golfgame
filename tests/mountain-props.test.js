// MP1: the mountain's huts, church, stations and pylon (DESIGN §8b "Mountain huts and the cableway",
// docs/art/mountain-props/SPEC.md): the pieces against the artist's reference geometry, their palette keys in every set, the
// real-OB-edge rule, the narrow shadows and the dev spot. The line itself: tests/cableway.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY } from '../src/biomes/library.js';
import { BIOMES, resolveBiome } from '../src/biomes/dev-index.js';
import { OPTIONAL_PALETTE_KEYS, parseColour, pieceColours, validateBiomeSet } from '../src/core/biome.js';
import { BIG_PROPS, PERF_BUDGET } from '../src/core/config.js';
import { bigPropShape, merge } from '../src/core/bigPropShapes.js';
import { CABIN, HANG, MOUNTAIN_SHAPES } from '../src/core/mountainPropShapes.js';
import { bigPropsError, footprintOf, placeBigProps, propShadow, scaleBigProps } from '../src/core/bigProps.js';
import { estimateTriangles } from '../src/core/triEstimate.js';
import { createHolePlay } from '../src/core/play.js';
import { validateHole } from '../src/core/validate.js';
import { HOLES, DEV_HOLES, checkHoleLooks } from '../src/holes/sets.js';
import { DEV_MOUNTAIN_PROPS_ID } from '../src/holes/dev/dev-mountain-props.js';
import { PIECES, HANG as REF_HANG } from '../docs/art/mountain-props/pieces.js';

// SPEC §1: triangles, drawn w × d × h, footprint radius
const SPEC = {
  mountainStation: [428, 18.4, 20.0, 16.8, 13.6], valleyStation: [600, 28.7, 20.0, 16.8, 20.8], pylon: [168, 13.6, 5.0, 28.5, 7.1],
  aFrame: [138, 16.4, 10.2, 11.6, 11.1], logHut: [438, 11.4, 11.8, 10.6, 7.6], woodPile: [720, 14.4, 5.0, 6.2, 7.6], chapel: [266, 12.2, 19.8, 32.6, 11.4],
};
const IDS = Object.keys(SPEC), alpine = BIOMES['alpine-day'];
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const same = (part, ref, id) => {
  assert.deepEqual(part.positions, ref.flatMap(p => p.positions), `${id} vertices`); assert.deepEqual(part.w, ref.flatMap(p => p.w), `${id} weights`);
  assert.deepEqual(part.lo, ref.flatMap(p => p.w.map(() => p.lo)), `${id} lo`); assert.deepEqual(part.hi, ref.flatMap(p => p.w.map(() => p.hi)), `${id} hi`);
  let base = 0; assert.deepEqual(part.indices, ref.flatMap(p => { const o = p.indices.map(i => i + base); base += p.w.length; return o; }), `${id} faces`);
};

test('the seven pieces are the artist\'s: every vertex, face, colour weight, slot, size, scale and triangle count of the spec', () => {
  assert.deepEqual(Object.keys(MOUNTAIN_SHAPES), IDS);
  for (const [id, [tris, w, d, h, radius]] of Object.entries(SPEC)) {
    const piece = LIBRARY.bigProps[id], shape = bigPropShape(id);
    assert.deepEqual(Object.keys(shape.parts), ['body'], id); same(shape.parts.body, PIECES[id].build().body, id);
    assert.equal(shape.tris, tris, id); assert.equal(piece.tris, tris, id); assert.equal(piece.size, 1, id); assert.ok(tris <= BIG_PROPS.maxTris);
    assert.deepEqual(piece.scale, [0.9, 1.15], id); assert.equal(piece.ob, 'edge', id); assert.deepEqual({ ...piece.slots }, PIECES[id].slots, `${id} slots`);
    const { x0, x1, z0, z1 } = shape.rect;
    near(x1 - x0, w, 0.06, `${id} width`); near(z1 - z0, d, 0.06, `${id} depth`); near(shape.height, h, 0.06, `${id} height`); near(shape.radius, radius, 0.06, `${id} radius`);
  }
});

test('the cabin and the cable\'s holds are the artist\'s', () => {
  const part = merge(CABIN());
  same(part, PIECES.cabin.build().body, 'cabin'); assert.equal(part.tris, 156); assert.equal(LIBRARY.cableway.cabin.tris, 156);
  assert.deepEqual({ ...LIBRARY.cableway.cabin.slots }, PIECES.cabin.slots);
  assert.deepEqual(Object.fromEntries(Object.entries(HANG).map(([k, v]) => [k, [...v]])), REF_HANG);
});

test('colours: only keys every set has; alpine-day offers the seven, the test sets show them in the Meadow and Island palettes', () => {
  for (const p of [...IDS.map(id => LIBRARY.bigProps[id]), ...Object.values(LIBRARY.cableway)]) for (const [slot, k] of Object.entries(p.slots)) assert.ok(!(k in OPTIONAL_PALETTE_KEYS) || (slot === 'inside' && k === 'indoor'), k); // (MP2: a station's inside, the trunk made darker in a set without the key)
  for (const id of IDS) assert.ok(alpine.bigProps.includes(id), id);
  for (const set of Object.values(BIOMES)) { const look = pieceColours(set, LIBRARY); for (const [g, ids] of [['bigProps', IDS], ['cableway', ['cabin', 'cable']]]) for (const id of ids) for (const c of Object.values(look(g, id))) assert.ok(parseColour(c), `${set.id} ${id}`); }
  for (const id of ['test-mountain-meadow', 'test-mountain-island']) { assert.doesNotThrow(() => validateBiomeSet(BIOMES[id], LIBRARY)); assert.ok(IDS.every(p => resolveBiome(id).bigProps.includes(p)), id); }
});

test('the OB rule: up to the real edge, no part of one ever in play; the windmill and today\'s chalets keep the box', () => {
  const hole = { id: 'x', surfaceAt: x => (x >= 0 ? 'rough' : 'ob'), heightAt: () => 0, scenery: { stakes: { xs: [-100, 100], z0: 100, z1: -100 } } };
  const err = p => bigPropsError(hole, [p], alpine, LIBRARY);
  for (const id of IDS) {
    const { rect } = bigPropShape(id), edge = -(rect.x1 + BIG_PROPS.edgeClear); // its +x side toward the course
    assert.equal(err({ id, x: edge - 0.01, z: 0 }), null, id);
    assert.match(err({ id, x: edge + 0.05, z: 0 }), /would stand in play: the rough .*it keeps 0\.5 m/, id);
    assert.match(err({ id, x: 0, z: 0 }), /part of it is on the rough/, id);
    assert.match(err({ id, x: edge - 0.01, z: 0, scale: 1.15 }), /would stand in play/, id);
    assert.match(err({ id, x: -60, z: 0, scale: 1.2 }), /scale must be 0\.9–1\.15/, id);
    assert.equal(scaleBigProps(hole, [{ id, x: edge + 0.05, z: 0 }], 1, LIBRARY).clipped.length, 1, id); // nor drawn there
  }
  for (const id of ['chalet', 'chaletTall']) assert.match(err({ id, x: -50, z: 0 }), /comes within 5 m of the OB box/);
  for (const id of ['windmill', 'chalet', 'chaletTall', 'beachHut', 'cow']) assert.equal(LIBRARY.bigProps[id].ob, undefined, id);
});

test('narrow shadows for the firewood and the pylon, a circle for the others; both stand on the ground under their own rectangle', () => {
  for (const id of IDS) {
    const p = { id, x: 3, z: 4, turn: 0.7, scale: 1.1 }, s = propShadow(p, 0.9), long = ['pylon', 'woodPile'].includes(id);
    assert.equal(bigPropShape(id).long, long, id);
    if (!long) { assert.deepEqual(s, { x: 3, z: 4, r: 0.9 * footprintOf(p) }); continue; }
    assert.equal(s.pts.length, 2); near(s.r, 0.9 * 2.5 * 1.1, 0.03, id); near(Math.atan2(-(s.pts[1][1] - s.pts[0][1]), s.pts[1][0] - s.pts[0][0]), 0.7, 1e-9, id);
  }
  const [p] = placeBigProps([{ id: 'pylon', x: 0, z: 0 }], (x, z) => 0.2 * z); near(p.y, -0.2 * 2.5 - BIG_PROPS.longSink, 0.01, 'pylon');
});

test('the dev spot shows all seven and a line of 8 cabins, valid, in no set or menu, under budget; no real hole has one yet', () => {
  const hole = DEV_HOLES[DEV_MOUNTAIN_PROPS_ID], sc = hole.scenery;
  assert.ok(!Object.hasOwn(HOLES, DEV_MOUNTAIN_PROPS_ID));
  assert.doesNotThrow(() => validateHole(hole)); assert.doesNotThrow(() => checkHoleLooks(hole));
  assert.deepEqual([...new Set([...sc.bigProps, ...sc.cableway.towers].map(p => p.id))].sort(), [...IDS].sort()); assert.equal(sc.cableway.cabins, 8);
  const e = estimateTriangles(hole, createHolePlay(hole, { seed: 1 }), resolveBiome('alpine-day'));
  assert.ok(e.tee < PERF_BUDGET.triangles && e.flyover < PERF_BUDGET.triangles);
  assert.equal(e.parts.bigProps, 138 + 438 + 720 + 266 + 428 + 600 + 2 * 168);
  assert.equal(e.parts.cableway, 8 * 156 + 2 * (3 * 20 + 2) * 8); // the cabins; two cables of 3 spans, and a piece into each station
});
