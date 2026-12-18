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
import {
  ROLES, PIECE_ROLE, realBiomes, rolePieces, roleOfPiece, markerInfo, treeCanopy, bigPropRadius, herdSpots, defaultTreeCanopy, upgradeSketch,
  lieAt, reachFor, chainClick, aimAngle, moveShape, outlineDistance, BAG, ROLL_BAND, NO_PIECE_RADIUS,
} from '../tools/sketch/sketch-core.js';
import { BIOMES } from '../src/biomes/dev-index.js';
import { LIBRARY } from '../src/biomes/library.js';
import { CLUBS, lieFor } from '../src/core/clubs.js';
import { BASE_SURFACES } from '../src/core/surfaces.js';
import { oak, pine, smoothClosed, blobR, outlineGap } from '../src/holes/kit/index.js';
import { MDW, HOLES, COURSES } from '../src/holes/sets.js';
import { holeFile } from '../tools/sketch/hole-load.js';
import { staticImports } from '../tools/modulepreload.mjs';

const HOLES_URL = new URL('../src/holes/', import.meta.url).href;
const io = { readText: u => readFile(new URL(u), 'utf8'), moduleUrl: src => 'data:text/javascript,' + encodeURIComponent(src) };
const REAL = COURSES.flatMap(c => c.holes.map(h => h.id));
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
    assert.deepEqual(of('rock').map(r => r.blob), (s.rocks ?? []).map(r => ({ ...r, h: r.h ?? 1.2 })), `${id} rocks keep their exact numbers`);
    assert.equal(sk.meta.skipped.rocks, undefined, `${id} rocks are shapes, not skipped`);
    assert.equal(of('open').length, (s.land?.open ?? []).length, `${id} open`);
    assert.deepEqual(of('fence').map(f => f.pts), (s.scenery?.fences ?? []).map(f => f.points), `${id} fences`);
    assert.deepEqual(sk.markers.filter(m => m.role !== 'tree').map(m => m.piece), (s.scenery?.bigProps ?? []).map(p => p.id), `${id} bigProps`);
    assert.equal(sk.markers.filter(m => m.role === 'tree').length, (s.obstacles ?? []).filter(o => o.type === 'tree').length, `${id} trees`);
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
  hand.markers.push({ role: 'tree', piece: null, x: 10, z: -60, s: 1.3 }, { role: 'animals', piece: 'cow', x: 60, z: -50, turn: 1, scale: 1, count: 4 },
    { role: 'clump', piece: null, x: -40, z: -90, r: 9 }, { role: 'landmark', piece: null, x: 70, z: -200, turn: 0, scale: 1 });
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
  assert.equal(f.version, 2); assert.equal(f.markers.length, 4);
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
  const src = "import { a } from './course.js';\nimport { ss } from \"../../core/terrain.js\";\nconst s = 'from ./x.js';";
  const out = rewriteHoleSource(src, 'http://h.test/src/holes/meadows/mdw-09.js', { 'http://h.test/src/holes/meadows/course.js': 'blob:shim' });
  assert.equal(out, "import { a } from \"blob:shim\";\nimport { ss } from \"http://h.test/src/core/terrain.js\";\nconst s = 'from ./x.js';");
});

// L3 (M5): the sketch tool reaches the course kit through one stable import point, and finds every course hole's file
test('the sketch tool imports the course kit only through src/holes/kit/index.js, and every course hole has its file', async () => {
  for (const f of ['sketch-core.js', 'hole-load.js', 'app.js', 'trace.js']) {
    const src = await readFile(new URL(`../tools/sketch/${f}`, import.meta.url), 'utf8');
    for (const spec of staticImports(src).filter(p => p.includes('/src/holes/'))) {
      assert.ok(['../../src/holes/kit/index.js', '../../src/holes/sets.js'].includes(spec), `tools/sketch/${f} imports ${spec}: use src/holes/kit/index.js (or sets.js)`);
    }
  }
  // the kit's pieces are what the sketch draws (a hole file's oak / pine is this one)
  assert.equal(oak(0, 0).look, 'roundCanopy');
  assert.equal(pine(0, 0).type, 'tree');
  assert.equal(REAL.length, COURSES.reduce((n, c) => n + c.holes.length, 0));
  for (const c of COURSES) {
    await readFile(new URL(`../src/holes/${c.dir}/course.js`, import.meta.url), 'utf8');
    for (const h of c.holes) {
      assert.deepEqual(holeFile(h.id), { course: `${c.dir}/course.js`, hole: `${c.dir}/${h.id}.js` });
      await readFile(new URL(`../src/holes/${holeFile(h.id).hole}`, import.meta.url), 'utf8');
    }
  }
  assert.equal(holeFile('pl-01'), null);
  await assert.rejects(loadHoleSpec('pl-01', HOLES_URL, io), /in no course folder/);
});

// ---- CS1b ----
test('the biome list is every real set (no test-* sets), and every library big prop has a role', () => {
  const real = realBiomes();
  assert.ok(real.includes('meadow-day') && real.includes('alpine-day') && real.includes('island-day'));
  assert.ok(real.every(id => !id.startsWith('test-') && BIOMES[id]), 'only real sets');
  assert.equal(real.length, Object.keys(BIOMES).filter(id => !id.startsWith('test-')).length);
  for (const id of Object.keys(LIBRARY.bigProps)) assert.ok(ROLES[roleOfPiece(id)], `${id} has a role`);
  for (const id of Object.keys(PIECE_ROLE)) assert.ok(LIBRARY.bigProps[id], `PIECE_ROLE names a real piece: ${id}`);
});

test('role mapping from a set: every offered big prop lands under exactly one role, trees come from onTrees', () => {
  for (const id of realBiomes()) {
    const set = BIOMES[id], offered = (set.bigProps ?? []).map(p => p.id ?? p);
    const byRole = ['landmark', 'building', 'animals'].flatMap(r => rolePieces(id, r));
    assert.deepEqual([...byRole].sort(), [...offered].sort(), `${id}: big props by role`);
    assert.deepEqual(rolePieces(id, 'tree'), (set.onTrees ?? []).map(p => p.id ?? p), `${id}: trees`);
    assert.deepEqual(rolePieces(id, 'clump'), rolePieces(id, 'tree'));
  }
  // a piece the artist adds later shows up by itself, under Landmark unless the role table says otherwise
  assert.equal(roleOfPiece('someNewStatue'), 'landmark');
  assert.ok(rolePieces('meadow-day', 'animals').every(id => roleOfPiece(id) === 'animals'));
  assert.ok(rolePieces('alpine-day', 'building').length >= 1 && rolePieces('island-day', 'building').length >= 1);
  assert.deepEqual(rolePieces('mtn-default', 'landmark'), []);
});

test('footprints: real size from the library (size x scale x the BIG_PROP_SCALE default), designer picks = the largest', () => {
  const wind = bigPropRadius('windmill', 1), cow = bigPropRadius('cow', 1);
  assert.ok(wind > 10 && wind < 40, `windmill radius ${wind}`);
  assert.ok(cow > 1 && cow < 5, `cow radius ${cow}`);
  assert.ok(Math.abs(bigPropRadius('windmill', 1.1) - wind * 1.1) < 1e-9, 'scale is linear');
  const locked = markerInfo({ role: 'landmark', piece: 'windmill', x: 0, z: 0, scale: 1 }, 'meadow-day');
  assert.equal(locked.radius, wind); assert.equal(locked.piece, 'windmill');
  assert.equal(markerInfo({ role: 'landmark', piece: null, x: 0, z: 0, scale: 1 }, 'meadow-day').radius, wind, 'designer picks: the only landmark');
  // alpine: two chalets; designer picks the larger one
  const sizes = rolePieces('alpine-day', 'building').map(id => bigPropRadius(id, 1));
  assert.equal(markerInfo({ role: 'building', piece: null, x: 0, z: 0, scale: 1 }, 'alpine-day').radius, Math.max(...sizes));
  // a role the set has no piece for: a default size, flagged
  const none = markerInfo({ role: 'building', piece: null, x: 0, z: 0 }, 'meadow-day');
  assert.equal(none.radius, NO_PIECE_RADIUS); assert.equal(none.noPiece, true);
  // trees: the kit's own sizes; s multiplies; the biggest tree of the set when nothing is locked
  assert.equal(treeCanopy('roundCanopy'), oak(0, 0, 1).canopyR); assert.equal(treeCanopy('pineTree'), pine(0, 0, 1).canopyR);
  assert.equal(markerInfo({ role: 'tree', piece: null, s: 1.5, x: 0, z: 0 }, 'meadow-day').radius, 1.5 * Math.max(treeCanopy('roundCanopy'), treeCanopy('pineTree')));
  assert.equal(markerInfo({ role: 'tree', piece: 'pineTree', s: 2, x: 0, z: 0 }, 'meadow-day').radius, 2 * treeCanopy('pineTree'));
  assert.equal(markerInfo({ role: 'clump', r: 11, x: 0, z: 0 }, 'meadow-day').radius, 11);
  // a herd covers all its animals
  const one = markerInfo({ role: 'animals', piece: 'cow', count: 1, x: 0, z: 0 }, 'meadow-day'), five = markerInfo({ role: 'animals', piece: 'cow', count: 5, x: 0, z: 0 }, 'meadow-day');
  assert.equal(one.radius, one.unit); assert.ok(five.radius > 2 * five.unit);
  for (const [x, z] of herdSpots(5, five.unit)) assert.ok(Math.hypot(x, z) + five.unit <= five.radius + 1e-9);
  assert.ok(defaultTreeCanopy('mtn-default') > 0);
});

const drawn = () => {
  const sk = newSketch();
  sk.cup = [0, -150];
  sk.shapes.push(
    { kind: 'land', pts: [[-60, 20], [60, 20], [60, -200], [-60, -200]] },
    { kind: 'fairway', pts: [[-20, -20], [20, -20], [20, -120], [-20, -120]] },
    { kind: 'bunker', pts: [[-10, -60], [10, -60], [10, -75], [-10, -75]] },
    { kind: 'water', pts: [[30, -60], [50, -60], [50, -90], [30, -90]] },
    { kind: 'deep', pts: [[-55, -20], [-35, -20], [-35, -100], [-55, -100]] },
    { kind: 'green', pts: [[-12, -140], [12, -140], [12, -160], [-12, -160]] });
  return sk;
};

test('the lie under a spot comes from the drawing', () => {
  const sk = drawn();
  assert.equal(lieAt(sk, 0, 0), 'tee');
  assert.equal(lieAt(sk, 0, -40), 'fairway');
  assert.equal(lieAt(sk, 0, -68), 'sand');
  assert.equal(lieAt(sk, 40, -75), 'water');
  assert.equal(lieAt(sk, -45, -60), 'deepRough');
  assert.equal(lieAt(sk, 0, -150), 'green');
  assert.equal(lieAt(sk, 40, -150), 'rough');
  assert.equal(lieAt(sk, 100, -50), 'ob');
  assert.equal(lieAt(newSketch(), 90, -90), 'rough', 'no land drawn: no out of bounds');
});

test('reach: carry scaled by the lie power cap from the engine tables (club overrides included)', () => {
  const fair = reachFor('fairway'), sand = reachFor('sand');
  assert.deepEqual(fair.rings.map(r => r.id), BAG);
  for (const r of fair.rings) assert.equal(r.carry, CLUBS[r.id].carry * lieFor(CLUBS[r.id], 'fairway', BASE_SURFACES).maxPower);
  assert.equal(fair.rings.find(r => r.id === '7i').label, '7i 150');
  // sand: the surface's cap for most clubs, the S Wedge's own override
  for (const r of sand.rings) assert.equal(r.carry, CLUBS[r.id].carry * lieFor(CLUBS[r.id], 'sand', BASE_SURFACES).maxPower);
  assert.ok(sand.rings.find(r => r.id === 'sw').cap > sand.rings.find(r => r.id === '7i').cap, 'the S Wedge is made for sand');
  assert.equal(sand.rings.find(r => r.id === 'sw').label, `sw ${Math.round(75 * CLUBS.sw.lieOverrides.sand.maxPower)}`);
  assert.equal(reachFor('deepRough').rings.find(r => r.id === 'driver').carry, 215 * BASE_SURFACES.deepRough.maxPower);
  assert.equal(reachFor('rough').rings.find(r => r.id === '9i').carry, 125 * BASE_SURFACES.rough.maxPower);
  for (const r of fair.rings) assert.ok(Math.abs(r.band - r.carry * (1 + ROLL_BAND)) < 1e-9);
  assert.equal(reachFor('water').shot, false); assert.deepEqual(reachFor('ob').rings, []);
  // less curve where the lie allows less shaping; one club only
  assert.ok(sand.rings[0].start < fair.rings[0].start);
  assert.equal(reachFor('fairway', ['pw']).rings.length, 1);
  assert.deepEqual(reachFor('fairway', ['putter']).rings, [], 'the putter has no carry');
});

test('chaining shots: inside the reach adds shot 2, 3; outside starts over; each has its own lie', () => {
  const sk = drawn();
  let c = chainClick(sk, [], 0, 0);
  assert.equal(c.length, 1); assert.equal(c[0].lie, 'tee');
  c = chainClick(sk, c, 0, -70); // inside the driver's reach, a bunker
  assert.deepEqual(c.map(s => s.lie), ['tee', 'sand']);
  c = chainClick(sk, c, 0, -120);
  assert.equal(c.length, 3);
  c = chainClick(sk, c, 0, -400); // way out: starts a new chain
  assert.equal(c.length, 1);
  // a single club's reach is the limit
  assert.equal(chainClick(sk, chainClick(sk, [], 0, 0, ['pw']), 0, -150, ['pw']).length, 1, 'beyond the P Wedge: a new chain');
  assert.equal(chainClick(sk, chainClick(sk, [], 0, 0, ['pw']), 0, -60, ['pw']).length, 2);
  assert.ok(Math.abs(aimAngle(sk, [0, 0]) + Math.PI / 2) < 1e-9 && aimAngle(newSketch(), [0, 0]) === -Math.PI / 2);
});

test('dragging a whole shape moves every point and an exact blob; outlineDistance finds the edge', () => {
  const s = { kind: 'bunker', pts: [[0, 0], [10, 0], [10, 10]], blob: { cx: 5, cz: 3, rx: 4, rz: 2, lobes: [{ cx: 8, cz: 4, rx: 2, rz: 2 }] } };
  moveShape(s, 2, -1);
  assert.deepEqual(s.pts, [[2, -1], [12, -1], [12, 9]]);
  assert.deepEqual([s.blob.cx, s.blob.cz, s.blob.lobes[0].cx, s.blob.lobes[0].cz], [7, 2, 10, 3]);
  const g = { kind: 'green', pts: [[0, 0], [20, 0], [20, 20], [0, 20]] };
  assert.ok(outlineDistance(g, 10, 0.4) < 1, 'on the edge');
  assert.ok(outlineDistance(g, 10, 10) > 5, 'inside, far from the edge');
});

test('format v1 (CS1) files still import: oaks become Tree markers, big props markers locked to their piece', () => {
  const v1 = { format: FORMAT, version: 1, hole: { hole: 'mdw-06', biome: 'meadow-day' }, tee: [0, 0], cup: [0, -100],
    land: { pts: [], open: [] },
    trees: [{ x: 10, z: -50, s: 1.2, kind: 'oak' }, { x: -10, z: -50, s: 1, kind: 'pine' }],
    scenery: { bigProps: [{ id: 'windmill', x: -28, z: -318, turn: 0.15, scale: 1.05 }, { id: 'cow', x: 60, z: -50, turn: 0, scale: 1, pose: 'graze' }], fences: [] } };
  const sk = fromFile(v1);
  assert.deepEqual(sk.markers.map(m => m.role), ['tree', 'tree', 'landmark', 'animals']);
  assert.equal(sk.markers[2].piece, 'windmill'); assert.equal(sk.markers[2].scale, 1.05);
  assert.equal(sk.markers[3].piece, 'cow'); assert.equal(sk.markers[3].pose, 'graze'); assert.equal(sk.markers[3].count, 1);
  // the old oak keeps its canopy size on the canvas (3.4 x 1.2), a pine its 2.6
  assert.ok(Math.abs(markerInfo(sk.markers[0], 'meadow-day').radius - oak(0, 0, 1.2).canopyR) < 0.05);
  assert.ok(Math.abs(markerInfo(sk.markers[1], 'meadow-day').radius - pine(0, 0, 1).canopyR) < 0.05);
  // a CS1 autosave (trees / props in the tool's own shape) upgrades the same way
  const old = { meta: { biome: 'meadow-day' }, tee: [0, 0], cup: null, shapes: [], trees: [{ x: 1, z: 2, s: 1, kind: 'oak' }], props: [{ id: 'windmill', x: 0, z: -300, turn: 0, scale: 1 }], notes: [], arrows: [] };
  const up = upgradeSketch(old);
  assert.equal(up.markers.length, 2); assert.equal('trees' in up, false);
  // and what comes out is v2, which reads back exactly
  const f = toFile(sk); assert.equal(f.version, 2);
  assert.deepEqual(toFile(fromFile(JSON.parse(JSON.stringify(f)))), f);
});

test('opening a real hole: oaks become Tree markers, bigProps markers locked to their piece, in the hole biome', async () => {
  const sk = holeToSketch(await spec('mdw-06'));
  assert.equal(sk.meta.biome, 'meadow-day');
  const wind = sk.markers.filter(m => m.piece === 'windmill');
  assert.equal(wind.length, 2); assert.ok(wind.every(m => m.role === 'landmark'));
  for (const id of REAL) {
    const k = holeToSketch(await spec(id)), s = await spec(id);
    for (const o of (s.obstacles ?? []).filter(o => o.type === 'tree')) {
      const m = k.markers.find(m => m.role === 'tree' && m.x === o.x && m.z === o.z);
      assert.ok(m, `${id} tree at ${o.x}, ${o.z}`);
      assert.ok(Math.abs(markerInfo(m, k.meta.biome).radius - o.canopyR) < 0.06 * o.canopyR + 0.02, `${id}: tree footprint ${o.canopyR}`);
    }
  }
});
