// CS1: the course sketch tool's logic (tools/sketch/sketch-core.js, hole-load.js): every real hole opens as a sketch
// with its source shapes, the export / import round trip is exact, and outlines are rounded as the game rounds them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  rounded, blobOutline, holeToSketch, toFile, fromFile, canonical, polyArea, holeLengths, nearestEdge, fitEllipse,
  rewriteHoleSource, newSketch, FORMAT, ROUNDS,
} from '../tools/sketch/sketch-core.js';
import { loadHoleSpec } from '../tools/sketch/hole-load.js';
import { smoothClosed, blobR, outlineGap } from '../src/holes/mtn-course.js';
import { MDW, MTN, HOLES } from '../src/holes/sets.js';

const HOLES_URL = new URL('../src/holes/', import.meta.url).href;
const io = { readText: u => readFile(new URL(u), 'utf8'), moduleUrl: src => 'data:text/javascript,' + encodeURIComponent(src) };
const REAL = [...MDW, ...MTN].map(h => h.id);
const specs = {};
const spec = async id => (specs[id] ??= await loadHoleSpec(id, HOLES_URL, io));
const xz = p => (Array.isArray(p) ? p : [p.x, p.z]);

test('every real kit hole opens as a sketch with its source shapes', async () => {
  for (const id of REAL) {
    const s = await spec(id), sk = holeToSketch(s);
    const of = k => sk.shapes.filter(x => x.kind === k);
    assert.equal(s.id, id);
    assert.deepEqual(sk.cup, xz(s.cup), id);
    assert.deepEqual(sk.tee, xz(s.tee), id);
    if (s.land) assert.deepEqual(of('land')[0].pts, s.land.pts.map(xz), `${id} land`);
    assert.deepEqual(of('fairway').filter(f => !f.from).map(f => f.pts), (s.fairwayShapes ?? []).map(f => f.pts.map(xz)), `${id} fairwayShapes`);
    assert.equal(of('fairway').length, (s.fairwayShapes ?? []).length + (s.fairways ?? []).length, `${id} fairways`);
    assert.equal(of('green').length, 1, id);
    assert.equal(of('bunker').length, (s.bunkers ?? []).length, `${id} bunkers`);
    assert.equal(of('water').length, (s.ponds ?? []).length + (s.creek ? 1 : 0), `${id} water`);
    assert.equal(of('deep').length, (s.deepRoughs ?? []).length, `${id} deep rough`);
    assert.equal(of('open').length, (s.land?.open ?? []).length, `${id} open`);
    assert.deepEqual(of('fence').map(f => f.pts), (s.scenery?.fences ?? []).map(f => f.points), `${id} fences`);
    assert.deepEqual(sk.props, s.scenery?.bigProps ?? [], `${id} bigProps`);
    assert.equal(sk.trees.length, (s.obstacles ?? []).filter(o => o.type === 'tree').length, `${id} trees`);
    // a blob keeps its exact numbers (the green, bunkers, ponds as in the file)
    assert.equal(of('green')[0].blob.cx, s.green.cx);
    for (const sh of sk.shapes) assert.ok(sh.pts.length >= (sh.kind === 'fence' || sh.kind === 'play' ? 2 : 3), `${id} ${sh.kind} has points`);
  }
});

test('the source spec is the same hole the game builds (same id, par, cup)', async () => {
  for (const id of REAL) {
    const s = await spec(id), h = HOLES[id];
    assert.equal(s.par, h.par); assert.deepEqual(s.cup, h.cup); assert.equal(s.biome ?? 'mtn-default', h.biome);
  }
});

test('a loaded blob is drawn on its own edge (blobR = 1)', async () => {
  for (const id of ['mdw-01', 'mdw-04', 'mdw-06', 'mtn-07']) {
    for (const sh of holeToSketch(await spec(id)).shapes.filter(x => x.blob)) {
      for (const [x, z] of blobOutline(sh.blob, 36)) {
        const r = blobR(x, z, sh.blob);
        assert.ok(r > 0.85 && r < 1.02, `${id} ${sh.kind}: blobR ${r.toFixed(3)} on the drawn edge`);
      }
    }
  }
});

test('outlines are rounded exactly as the game rounds land and fairwayShapes', async () => {
  const pts = [[0, 0], [20, -10], [30, -60], [-5, -70]];
  const r = rounded({ kind: 'fairway', pts });
  assert.deepEqual(r, smoothClosed(pts, ROUNDS).map(p => [p.x, p.z]));
  // and against the built hole: well inside the rounded land is in play, well outside it is OB
  for (const id of MDW.map(h => h.id)) {
    const sk = holeToSketch(await spec(id)), land = rounded(sk.shapes.find(s => s.kind === 'land')).map(([x, z]) => ({ x, z }));
    const h = HOLES[id], m = h.map;
    for (let x = m.x0; x <= m.x1; x += 7) for (let z = m.z0; z <= m.z1; z += 7) {
      const g = outlineGap(x, z, land), s = h.surfaceAt(x, z);
      if (g < -3) assert.notEqual(s, 'ob', `${id} (${x}, ${z}) inside the land`);
      if (g > 3) assert.equal(s, 'ob', `${id} (${x}, ${z}) outside the land`);
    }
  }
  // an edited blob is an outline: rounded by Chaikin, no longer the blob
  const b = { kind: 'bunker', pts: [[0, 0], [10, 0], [10, 10], [0, 10]] };
  assert.equal(rounded(b).length, 4 * 2 ** ROUNDS);
  // fences and the play line are not rounded
  assert.deepEqual(rounded({ kind: 'fence', pts: [[1, 2], [3, 4]] }), [[1, 2], [3, 4]]);
});

test('export → import → export is exact for every real hole and a hand-made sketch', async () => {
  const sketches = await Promise.all(REAL.map(async id => holeToSketch(await spec(id))));
  const hand = newSketch();
  hand.cup = [5, -150];
  hand.shapes.push({ kind: 'land', pts: [[-20, 10], [20, 10], [30, -170], [-30, -170]] }, { kind: 'green', pts: [[0, -140], [12, -150], [0, -160], [-12, -150]] },
    { kind: 'play', pts: [[0, -80]] }, { kind: 'fence', id: 'railFence', pts: [[40, 0], [40, -100]] });
  hand.trees.push({ x: 10, z: -60, s: 1.3, kind: 'oak' });
  hand.props.push({ id: 'cow', x: 60, z: -50, turn: 1, scale: 1 });
  hand.notes.push({ x: 0, z: -150, text: 'green tilts down-left' });
  hand.arrows.push({ from: [0, 0], to: [0, -150], drop: 18 }, { from: [5, 5], to: [9, 9] });
  for (const sk of [...sketches, hand]) {
    const f = toFile(sk), text = JSON.stringify(f);
    assert.equal(f.format, FORMAT);
    assert.deepEqual(toFile(fromFile(JSON.parse(text))), f);
    assert.deepEqual(canonical(canonical(sk)), canonical(sk));
  }
  const f = toFile(hand);
  assert.deepEqual(f.land.pts, hand.shapes[0].pts);
  assert.deepEqual(f.playLine, [[0, -80]]);
  assert.equal(f.arrows[0].drop, 18); assert.equal('drop' in f.arrows[1], false);
  assert.ok(f.green.fit && f.green.fit.rx > 8 && f.green.fit.rx < 13, 'a drawn green gets a fitted blob hint');
  assert.throws(() => fromFile({ hello: 1 }), /not a Pocket Links sketch/);
  assert.throws(() => fromFile({ format: FORMAT, version: 99 }), /newer/);
  assert.throws(() => fromFile({ format: FORMAT, version: 1, bunkers: [{ pts: [[1, 'a']] }] }), /\[x, z\]/);
});

test('readouts: lengths, areas, nearest edge, ellipse fit', () => {
  const sk = newSketch();
  assert.equal(holeLengths(sk), null);
  sk.cup = [30, -40];
  assert.equal(holeLengths(sk).straight, 50);
  assert.equal(holeLengths(sk).along, null);
  sk.shapes.push({ kind: 'play', pts: [[0, -40]] });
  assert.equal(holeLengths(sk).along, 70);
  assert.equal(polyArea([[0, 0], [10, 0], [10, 5], [0, 5]]), 50);
  assert.deepEqual(nearestEdge([[0, 0], [10, 0], [10, 10], [0, 10]], 5, 1, true).index, 1);
  assert.deepEqual(nearestEdge([[0, 0], [10, 0], [10, 10], [0, 10]], 1, 5, true).index, 4);
  const e = fitEllipse({ kind: 'green', blob: { cx: 3, cz: -100, rx: 20, rz: 8, rot: 0.5 }, pts: [] });
  assert.ok(Math.abs(e.rx - 20) < 1.5 && Math.abs(e.rz - 8) < 1 && Math.abs(e.rot - 0.5) < 0.05 && Math.abs(e.cx - 3) < 0.5, JSON.stringify(e));
});

test('reading a hole file only re-points its imports', () => {
  const src = "import { a } from './mdw-course.js';\nimport { ss } from \"../core/terrain.js\";\nconst s = 'from ./x.js';";
  const out = rewriteHoleSource(src, 'http://h.test/src/holes/mdw-09.js', { 'mdw-course.js': 'blob:shim' });
  assert.equal(out, "import { a } from \"blob:shim\";\nimport { ss } from \"http://h.test/src/core/terrain.js\";\nconst s = 'from ./x.js';");
});
