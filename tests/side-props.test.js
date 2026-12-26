// VP1: the meadow's side props (DESIGN §8b "Side props", docs/art/meadow-props/SPEC.md): the seven big props and the stone
// wall against the artist's reference geometry, the hay palette keys, the real-OB-edge rule (no man-made prop is ever in
// play), the long shadows, the wall on slopes and the dev spot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY } from '../src/biomes/library.js';
import { BIOMES, resolveBiome } from '../src/biomes/dev-index.js';
import { OPTIONAL_PALETTE_KEYS, paletteColour, pieceColours, parseColour, validateBiomeSet } from '../src/core/biome.js';
import { BIG_PROPS, FENCES, TUNABLES, PERF_BUDGET } from '../src/core/config.js';
import { bigPropShape } from '../src/core/bigPropShapes.js';
import { fenceShape } from '../src/core/fenceShapes.js';
import { bigPropsError, scaleBigProps, placeBigProps, propShadow, footprintOf, obBoxOf, toBox } from '../src/core/bigProps.js';
import { fencesError, fenceLength, layFence, fenceShadows } from '../src/core/fences.js';
import { convexHull, placeOutline, runOutline, toOutline, inPlayUnder } from '../src/core/footprint.js';
import { blobShadows, lineShadows, shadowFalloff, toLine } from '../src/core/ground.js';
import { estimateTriangles } from '../src/core/triEstimate.js';
import { createHolePlay } from '../src/core/play.js';
import { validateHole } from '../src/core/validate.js';
import { HOLES, DEV_HOLES, getHole, checkHoleLooks, readyHole } from '../src/holes/sets.js';
import { DEV_SIDE_PROPS_ID } from '../src/holes/dev/dev-side-props.js';
import { MOUNTAIN_SHAPES } from '../src/core/mountainPropShapes.js';
import { PIECES, WALL, NEW_KEYS } from '../docs/art/meadow-props/pieces.js';

const HAY = ['haycock', 'roundBale', 'baleStack', 'hayCart'], WALLS = ['wallEnd', 'wallStile', 'fieldGate'];
// SPEC §1: triangles, size, drawn w × d × h, footprint radius
const SPEC = {
  haycock: [150, 1.8, 7.2, 6.9, 5.4, 3.6], roundBale: [240, 1.8, 3.5, 4.4, 4.5, 2.6], baleStack: [960, 1.8, 13.7, 3.5, 12.2, 7.0], hayCart: [784, 1.8, 11.1, 6.2, 10.6, 5.7],
  wallEnd: [110, 1.5, 8.3, 3.8, 2.4, 5.3], wallStile: [268, 1.5, 6.0, 4.0, 3.6, 3.1], fieldGate: [189, 1.6, 13.8, 3.9, 10.0, 7.2],
};
const meadow = BIOMES['meadow-day'];
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('the seven pieces are the artist\'s: every vertex, triangle, colour weight, slot, size and scale of the spec', () => {
  for (const [id, [tris, size, w, d, h, radius]] of Object.entries(SPEC)) {
    const piece = LIBRARY.bigProps[id], shape = bigPropShape(id), ref = PIECES[id].build().body, part = shape.parts.body;
    assert.deepEqual(Object.keys(shape.parts), ['body'], id);
    assert.equal(shape.tris, tris, id); assert.equal(piece.tris, tris, id); assert.equal(piece.size, size, id);
    assert.deepEqual(piece.scale, [0.9, 1.15], id);
    assert.deepEqual(part.positions, ref.flatMap(p => p.positions), `${id} vertices`);
    assert.deepEqual(part.w, ref.flatMap(p => p.w), `${id} weights`);
    assert.deepEqual(part.lo, ref.flatMap(p => p.w.map(() => p.lo)), `${id} lo slots`); assert.deepEqual(part.hi, ref.flatMap(p => p.w.map(() => p.hi)), `${id} hi slots`);
    assert.deepEqual({ ...piece.slots }, PIECES[id].slots, `${id} slots`);
    const { x0, x1, z0, z1 } = shape.rect;
    near((x1 - x0) * size, w, 0.06, `${id} width`); near((z1 - z0) * size, d, 0.06, `${id} depth`); near(shape.height * size, h, 0.06, `${id} height`); near(shape.radius * size, radius, 0.06, `${id} radius`);
  }
});

test('the stone wall is the artist\'s fence look: 170 triangles a segment (its own limit; the others keep 100), 2.4 m high', () => {
  const s = fenceShape('stoneWall'), piece = LIBRARY.fences.stoneWall;
  assert.equal(s.tris, 170); assert.equal(piece.tris, 170); assert.equal(piece.spacing, WALL.spacing);
  assert.deepEqual({ ...FENCES.maxTrisOf }, { stoneWall: 170 }); assert.equal(FENCES.maxTris, 100);
  assert.deepEqual(s.post.positions, WALL.post().flatMap(p => p.positions)); assert.deepEqual(s.span.positions, WALL.span().flatMap(p => p.positions));
  near(s.height * TUNABLES.FENCE_SCALE.def, 2.4, 0.06, 'height');
});

test('hay and hayLow: optional palette keys with fixed colours, so every set reads them and none has to change', () => {
  assert.equal(OPTIONAL_PALETTE_KEYS.hay, NEW_KEYS.hay); assert.equal(OPTIONAL_PALETTE_KEYS.hayLow, NEW_KEYS.hayLow);
  for (const id of ['meadow-day', 'alpine-day', 'island-day']) assert.equal(paletteColour(BIOMES[id].palette, 'hay'), '#ffc21a', id);
  const own = { ...meadow, palette: { ...meadow.palette, hay: '#ffffff' } };
  assert.equal(pieceColours(own, LIBRARY)('bigProps', 'haycock').hay, '#ffffff'); // a set may have its own
});

test('meadow-day offers the seven pieces and the wall; the test sets show them in the Alpine and Island palettes', () => {
  for (const id of [...HAY, ...WALLS]) assert.ok(meadow.bigProps.includes(id), id);
  assert.ok(meadow.fences.includes('stoneWall'));
  for (const id of ['test-side-alpine', 'test-side-island']) {
    assert.doesNotThrow(() => validateBiomeSet(BIOMES[id], LIBRARY), id);
    const set = resolveBiome(id), look = pieceColours(set, LIBRARY);
    for (const p of [...HAY, ...WALLS]) { assert.ok(set.bigProps.includes(p), `${id} ${p}`); for (const c of Object.values(look('bigProps', p))) assert.ok(parseColour(c), `${id} ${p}`); }
    assert.ok(set.fences.includes('stoneWall'), id);
  }
});

// a flat hole whose in-play ground is x ≥ 0, deep inside a big stakes' box
const flat = (surfaceAt = x => (x >= 0 ? 'rough' : 'ob')) => ({ id: 'x', surfaceAt, heightAt: () => 0, scenery: { stakes: { xs: [-100, 100], z0: 100, z1: -100 } } });
const err = (p, hole = flat()) => bigPropsError(hole, [p], meadow, LIBRARY);

test('which rule: decided per piece in the library. Hay, walls and the gate = the real OB edge, the buildings and the cow = the box', () => {
  assert.deepEqual(Object.keys(LIBRARY.bigProps).filter(id => LIBRARY.bigProps[id].ob === 'edge' && !MOUNTAIN_SHAPES[id]), [...HAY, ...WALLS]); // MP1's: tests/mountain-props.test.js
  assert.deepEqual(Object.keys(LIBRARY.fences).filter(id => LIBRARY.fences[id].ob === 'edge'), ['stoneWall']);
  // the same out-of-bounds spot inside the box: fine for the side props, refused for the windmill
  for (const id of [...HAY, ...WALLS]) { assert.equal(err({ id, x: -40, z: 0 }), null, id); assert.match(err({ id, x: 0, z: 0 }), /would stand in play/, id); }
  for (const id of ['windmill', 'cow']) assert.match(err({ id, x: -40, z: 0 }), /comes within 5 m of the OB box/, id);
  assert.match(fencesError(flat(), [{ id: 'railFence', points: [[-40, 0], [-40, 20]] }]), /from the OB box/);
  assert.equal(fencesError(flat(), [{ id: 'stoneWall', points: [[-40, 0], [-40, 20]] }]), null);
});

test('the edge rule reads the real shape: a gate fits side-on where its circle would not, and fails where its end reaches play', () => {
  const { rect } = bigPropShape('fieldGate'), k = LIBRARY.bigProps.fieldGate.size, halfL = rect.x1 * k, halfD = rect.z1 * k, m = BIG_PROPS.edgeClear;
  assert.ok(halfL > 3 * halfD);
  // turned a quarter it is parallel to the edge: its half depth + the margin is enough
  assert.equal(err({ id: 'fieldGate', x: -(halfD + m + 0.01), z: 0, turn: Math.PI / 2 }), null);
  assert.match(err({ id: 'fieldGate', x: -(halfD + m - 0.05), z: 0, turn: Math.PI / 2 }), /\(fieldGate\) at .* would stand in play: the rough at .* is 0\.\d+ m from it \(it keeps 0\.5 m\)/);
  // across the edge its centre is well out of bounds, but its end is not
  assert.equal(err({ id: 'fieldGate', x: -(halfL + m + 0.01), z: 0 }), null);
  assert.match(err({ id: 'fieldGate', x: -(halfL - 0.5), z: 0 }), /would stand in play: part of it is on the rough at \(\d.*Every part of it must be on out-of-bounds ground/);
  assert.match(err({ id: 'fieldGate', x: -(halfL + m + 0.01), z: 0, scale: 1.15 }), /would stand in play/); // the scale counts
  // a narrow tongue of play (0.6 m) that only a corner touches, or that runs right under the middle
  const tongue = z0 => flat((x, z) => (Math.abs(z - z0) < 0.3 ? 'fairway' : 'ob'));
  assert.match(err({ id: 'fieldGate', x: 0, z: 0 }, tongue(0)), /on the fairway/);
  assert.match(err({ id: 'fieldGate', x: 0, z: 0 }, tongue(halfD + 0.5)), /the fairway at .* is 0\.\d+ m from it/);
  assert.equal(err({ id: 'fieldGate', x: 0, z: 0 }, tongue(halfD + m + 0.35)), null);
  // every in-play surface counts, also water and sand
  for (const s of ['tee', 'fairway', 'fringe', 'green', 'rough', 'deepRough', 'sand', 'water']) assert.match(err({ id: 'wallStile', x: 0, z: 0 }, flat(() => s)), new RegExp(`on the ${s} `), s);
  // the drawing refuses the same spots (a bigger BIG_PROP_SCALE), so it never puts one in play either
  const spot = { id: 'fieldGate', x: -(halfL + m + 0.01), z: 0 };
  assert.equal(scaleBigProps(flat(), [spot], 1, LIBRARY).keep.length, 1); assert.deepEqual(scaleBigProps(flat(), [spot], 1.3, LIBRARY).clipped, [spot]);
});

test('the edge rule on a wall: every leg with its thickness, both ends and any crossing in between; validateHole names it', () => {
  const half = fenceShape('stoneWall').halfWidth * TUNABLES.FENCE_SCALE.def, x = -(half + BIG_PROPS.edgeClear);
  const wall = (points, hole) => fencesError(hole ?? flat(), [{ id: 'stoneWall', points }]);
  assert.equal(wall([[x - 0.01, 0], [x - 0.01, 50]]), null);
  assert.match(wall([[x + 0.05, 0], [x + 0.05, 50]]), /scenery\.fences\[0\] \(stoneWall\) leg 1 .* would stand in play: the rough/);
  assert.match(wall([[-20, 0], [-20, 30], [x + 0.2, 30]]), /leg 2 .* would stand in play/);          // the end of a corner's second leg
  assert.match(wall([[-20, 0], [20, 0]]), /leg 1 .* part of it is on the rough/);
  assert.match(wall([[-20, 0], [20, 0]], flat((a, b) => (Math.abs(a) < 0.4 ? 'deepRough' : 'ob'))), /on the deepRough at/); // a strip crossed half way
  // still a fence: legs of 1 m or more, at most 600 m
  assert.match(wall([[-20, 0], [-20, 0.5]]), /at least 1 m/); assert.match(wall([[-20, 0], [-20, 90], [-30, 90], [-30, 0], [-40, 0], [-40, 90], [-50, 90], [-50, 0], [-60, 0], [-60, 90], [-70, 90], [-70, 0], [-80, 0], [-80, 5]]), /at most 600 m/);
  const mdw = readyHole(HOLES['mdw-01']);
  assert.throws(() => validateHole({ ...mdw, scenery: { ...mdw.scenery, fences: [{ id: 'stoneWall', points: [[-22, -100], [-12, -100]] }] } }, { shots: false }), /hole "mdw-01": scenery\.fences\[0\] \(stoneWall\) leg 1 .* would stand in play/);
});

test('no real hole has a man-made prop in play: every big prop and fence is all on out-of-bounds ground', () => {
  for (const hole of Object.values(HOLES)) {
    const at = (x, z) => hole.surfaceAt(x, z);
    for (const p of scaleBigProps(hole, hole.scenery.bigProps ?? [], 1, LIBRARY).keep) assert.equal(inPlayUnder(at, placeOutline(p, bigPropShape(p.id).outline), 0, 1), null, `${hole.id} ${p.id}`);
    for (const f of hole.scenery.fences ?? []) f.points.slice(1).forEach((b, i) => assert.equal(inPlayUnder(at, runOutline(f.points[i], b, 0.3), 0, 1), null, `${hole.id} ${f.id}`));
  }
});

test('footprint maths: hull, distance, a placed outline turns as Three.js does', () => {
  const sq = convexHull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1], [1, 0]]);
  assert.equal(sq.length, 4); assert.equal(toOutline(sq, 1, 1), 0); assert.equal(toOutline(sq, 4, 1), 2); near(toOutline(sq, 3, 3), Math.SQRT2, 1e-9, 'corner');
  const [[x, z]] = placeOutline({ x: 10, z: 5, turn: Math.PI / 2, scale: 2 }, [[1, 0]]); near(x, 10, 1e-9, 'x'); near(z, 3, 1e-9, 'z'); // local +x → −z
  const run = runOutline([0, 0], [10, 0], 1); assert.equal(toOutline(run, -1, 1), 0); assert.equal(toOutline(run, 13, 0), 2);
});

test('shadows: long and narrow under the stack, cart, gate and wall pieces; every other prop keeps its circle', () => {
  const at = { x: 3, z: 4, turn: 0.7, scale: 1.6 };
  for (const id of Object.keys(LIBRARY.bigProps).filter(k => !MOUNTAIN_SHAPES[k])) {
    const p = { id, ...at }, s = propShadow(p, 0.9);
    if (!['baleStack', 'hayCart', ...WALLS].includes(id)) { assert.deepEqual(s, { x: 3, z: 4, r: 0.9 * footprintOf(p) }, id); continue; }
    const { rect } = bigPropShape(id), [a, b] = s.pts;
    near(s.r, 0.9 * (rect.z1 - rect.z0) / 2 * 1.6, 1e-9, `${id} half width`);
    near(Math.hypot(b[0] - a[0], b[1] - a[1]) + 2 * s.r / 0.9, (rect.x1 - rect.x0) * 1.6, 1e-9, `${id} length`);
    assert.ok(s.r < 0.65 * footprintOf(p), id);
    near(Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0.7, 1e-9, `${id} lies along the piece`);
  }
  // the wall casts one line along it, the open fences none
  assert.deepEqual(fenceShadows([{ id: 'railFence', points: [[0, 0], [9, 0]] }, { id: 'stoneWall', points: [[0, 0], [9, 0], [9, 9]] }], 1.5, 0.9), [{ pts: [[0, 0], [9, 0], [9, 9]], r: 0.9 * fenceShape('stoneWall').halfWidth * 1.5 }]);
  // pushed away from the sun like the round ones, as dark in the middle, gone at its edge
  const sun = [40, 60, 30], [blob] = blobShadows([{ x: 1, z: 2, r: 3 }], sun), [line] = lineShadows([{ pts: [[1, 2], [11, 2]], r: 3 }], sun);
  near(line.pts[0][0], blob.x, 1e-9, 'x'); near(line.pts[0][1], blob.z, 1e-9, 'z');
  assert.equal(shadowFalloff(0), 0.95); near(shadowFalloff(0.7), 0.75, 1e-9, 'mid'); assert.equal(shadowFalloff(1), 0);
  assert.equal(toLine([[0, 0], [10, 0], [10, 10]], 5, 3), 3); assert.equal(toLine([[0, 0], [10, 0], [10, 10]], 13, 5), 3);
});

test('a wall follows the ground all along, so no daylight shows under it; a long piece stands on the lowest ground under it', () => {
  const hills = (x, z) => 0.8 * Math.sin(x / 4) + 0.15 * z, g = layFence('stoneWall', [[0, 0], [30, 0], [30, 20]], hills, 1.5), s = fenceShape('stoneWall'), pv = s.post.positions.length / 3, sv = s.span.positions.length / 3;
  assert.equal(g.tris, g.posts * 10 + g.spans * 160);
  for (let k = 0; k < g.spans; k++) for (let i = 0; i < sv; i++) if (s.span.positions[i * 3 + 1] < 0.03) {
    const [x, y, z] = g.positions.slice((g.posts * pv + k * sv + i) * 3).slice(0, 3);
    assert.ok(y <= hills(x, z) + 1e-6, `span ${k}: ${y} over ${hills(x, z)}`);                      // the foot is never above the ground
    assert.ok(y > hills(x, z) - 0.6, `span ${k} is not buried`);
  }
  // the gate on a side slope: from its own rectangle (its circle would sink it 1 m deeper), sunk like the wall beside it
  const [p] = placeBigProps([{ id: 'fieldGate', x: 0, z: 0, scale: 1.6 }], (x, z) => 0.2 * z), half = -bigPropShape('fieldGate').rect.z0 * 1.6;
  near(p.y, -0.2 * half - BIG_PROPS.longSink, 1e-9, 'gate'); assert.equal(BIG_PROPS.longSink, FENCES.sink);
});

test('the dev spot shows all eight, valid, in no set or menu; the wall uses the real edge inside the box; under budget', () => {
  const hole = DEV_HOLES[DEV_SIDE_PROPS_ID], sc = hole.scenery;
  assert.equal(getHole(DEV_SIDE_PROPS_ID), hole); assert.ok(!Object.hasOwn(HOLES, DEV_SIDE_PROPS_ID));
  assert.doesNotThrow(() => validateHole(hole)); assert.doesNotThrow(() => checkHoleLooks(hole));
  assert.deepEqual(sc.bigProps.map(p => p.id).sort(), [...HAY, ...WALLS].sort()); assert.ok(sc.fences.every(f => f.id === 'stoneWall'));
  const box = obBoxOf(sc.stakes);
  for (const p of sc.bigProps) assert.equal(toBox(box, p.x, p.z) === 0, WALLS.includes(p.id), `${p.id} inside the box`);
  assert.ok(sc.fences.reduce((n, f) => n + fenceLength(f.points), 0) <= 60, 'SPEC §4: under 60 m of wall');
  const e = estimateTriangles(hole, createHolePlay(hole, { seed: 1 }), resolveBiome('meadow-day'));
  assert.ok(e.tee < PERF_BUDGET.triangles && e.flyover < PERF_BUDGET.triangles); assert.equal(e.parts.bigProps, 2701);
});
