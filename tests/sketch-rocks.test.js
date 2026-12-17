// Rock outcrops in the course sketch tool (tools/sketch/sketch-core.js): a hole's `rocks` open as editable shapes with
// their exact numbers and height, are drawn where the game puts the rock surface, and survive export / import.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  holeToSketch, toFile, fromFile, readSketchFile, canonical, rounded, rockOutline, moveShape, transformSketch, lieAt, newSketch,
  KINDS, ROCK_DEFAULT_H, FORMAT,
} from '../tools/sketch/sketch-core.js';
import { ell } from '../src/core/terrain.js';
import { rockEll, rockBox, ellBox, outsideBox, blobR } from '../src/holes/kit/index.js';
import { makeMtnHole } from '../src/holes/mountain/course.js';

// The three outcrops of Edelweiss Peaks hole 5 (src/holes/alpine/alp-05.js, branch course/alp-05), as the hole file has them
const ALP05_ROCKS = [
  { cx: 62, cz: -146, rx: 10, rz: 8, rot: 0.4, h: 1.6 },
  { cx: 32, cz: -94, rx: 5.5, rz: 4.5, rot: -0.3, h: 1.2 },
  { cx: 108, cz: -268, rx: 6, rz: 9, rot: 0.2, h: 1.4 },
];
const alp05 = () => ({
  id: 'alp-05', name: 'Felsenecke', par: 4, biome: 'alpine-day', tee: [0, 0], cup: [110, -300],
  land: { pts: [[-60, 20], [60, 20], [170, -320], [60, -340]] },
  green: { cx: 110, cz: -300, rx: 12, rz: 10 },
  rocks: ALP05_ROCKS.map(r => ({ ...r })),
  paths: [{ pts: [{ x: 0, z: 0 }, { x: 5, z: -50 }], w: 1.4 }],
});

test('alp-05: the three rocks open as rock shapes with their exact blob numbers and height; skipped no longer lists rocks', () => {
  const sk = holeToSketch(alp05()), rocks = sk.shapes.filter(s => s.kind === 'rock');
  assert.equal(rocks.length, 3);
  assert.deepEqual(rocks.map(r => r.blob), ALP05_ROCKS);
  assert.deepEqual(rocks.map(r => r.h), [1.6, 1.2, 1.4]);
  for (const r of rocks) assert.ok(r.pts.length >= 12, 'editable points on its edge');
  assert.equal(sk.meta.skipped.rocks, undefined);
  assert.equal(sk.meta.skipped.paths, 1, 'other left-out things are still listed');
  assert.equal(KINDS.rock.colour, 'rock', 'painted with the biome palette rock colour');
});

test('alp-05: export lists the rocks, import → export is exact, the blob is the hole file entry', () => {
  const f = toFile(holeToSketch(alp05()));
  assert.equal(f.version, 2);
  assert.equal(f.rocks.length, 3);
  assert.deepEqual(f.rocks.map(r => r.blob), ALP05_ROCKS);
  assert.deepEqual(f.rocks.map(r => r.h), [1.6, 1.2, 1.4]);
  const text = JSON.stringify(f);
  assert.deepEqual(toFile(fromFile(JSON.parse(text))), f);
  const back = fromFile(JSON.parse(text)).shapes.filter(s => s.kind === 'rock');
  assert.deepEqual(back.map(r => r.blob), ALP05_ROCKS);
  assert.deepEqual(back.map(r => r.h), [1.6, 1.2, 1.4]);
});

test('a rock is drawn where the game makes rock: on the turned ellipse the kit reads with rockEll()', () => {
  for (const b of ALP05_ROCKS) {
    for (const [x, z] of rounded({ kind: 'rock', pts: [], blob: b })) assert.ok(Math.abs(rockEll(x, z, b) - 1) < 1e-9);
    for (const [x, z] of rockOutline(b, 8)) {
      const lie = lieAt({ ...newSketch(), shapes: [{ kind: 'rock', pts: rockOutline(b, 12), blob: b }] }, b.cx + (x - b.cx) * 0.9, b.cz + (z - b.cz) * 0.9);
      assert.equal(lie, 'rock', 'inside a rock the reach tool reads a rock lie');
    }
  }
});

test('moving a rock moves its blob; editing it keeps its height; a new rock gets the default height', () => {
  const sk = holeToSketch(alp05()), r = sk.shapes.find(s => s.kind === 'rock');
  moveShape(r, 5, -3);
  assert.deepEqual([r.blob.cx, r.blob.cz, r.h], [67, -149, 1.6]);
  assert.deepEqual(toFile(sk).rocks[0].blob, { ...ALP05_ROCKS[0], cx: 67, cz: -149 });
  // a moved point turns it into an outline: the file then has a fitted ellipse hint and still the height
  r.pts[0] = [r.pts[0][0] + 4, r.pts[0][1]]; delete r.blob; r.h = 2.5;
  const out = toFile(sk).rocks[0];
  assert.equal(out.blob, undefined);
  assert.equal(out.h, 2.5);
  assert.ok(out.fit && out.fit.rx > 7 && out.fit.rx < 13, `fit ${JSON.stringify(out.fit)}`);
  // a hand-drawn rock (no h yet) is written with the default height
  const hand = newSketch(); hand.shapes.push({ kind: 'rock', pts: [[0, -50], [4, -50], [4, -54], [0, -54]] });
  assert.equal(ROCK_DEFAULT_H, 1.2);
  assert.equal(toFile(hand).rocks[0].h, 1.2);
  assert.equal(canonical(hand).shapes[0].h, 1.2);
});

test('resize with "keep sizes" keeps a rock exact and only moves it; mirror makes it an outline with its height', () => {
  const sk = holeToSketch(alp05());
  const s = transformSketch(sk, { type: 'scale', f: 1.1, mode: 'whole', keepSizes: true });
  const r = s.shapes.find(x => x.kind === 'rock');
  assert.deepEqual([r.blob.rx, r.blob.rz, r.h], [10, 8, 1.6]);
  const m = transformSketch(sk, { type: 'mirror' }).shapes.find(x => x.kind === 'rock');
  assert.equal(m.blob, undefined);
  assert.equal(toFile({ ...sk, shapes: [m] }).rocks[0].h, 1.6);
});

test('a file\'s rock height is checked: a bad h falls back to the default with a warning; an older file without rocks still reads', () => {
  const base = { format: FORMAT, version: 2, hole: {}, tee: [0, 0], cup: [0, -150], land: { pts: [] } };
  const pts = [[0, 0], [3, 0], [3, 3]];
  const ok = readSketchFile({ ...base, rocks: [{ pts, h: 2 }] });
  assert.equal(ok.sketch.shapes[0].h, 2);
  for (const h of ['tall', 1e6]) {
    const r = readSketchFile({ ...base, rocks: [{ pts, h }] });
    assert.equal(r.sketch.shapes[0].h, ROCK_DEFAULT_H);
    assert.match(r.warnings.join(' '), /h set to 1\.2 m/);
  }
  // a blob's own h is used when the shape has none, and the two always agree after import
  const b = readSketchFile({ ...base, rocks: [{ pts, blob: { cx: 1, cz: 1, rx: 2, rz: 2, h: 0.8 } }] }).sketch.shapes[0];
  assert.deepEqual([b.h, b.blob.h], [0.8, 0.8]);
  assert.equal(fromFile(base).shapes.filter(s => s.kind === 'rock').length, 0);
});

// ---- the game: rocks turn by their rot, for the raised ground and the rock surface ----
const rockHole = rocks => makeMtnHole({
  id: 'x-rock', number: 1, name: 'x', par: 4, difficulty: 1, tee: { x: 0, z: 0 }, cup: { x: 0, z: -200 },
  green: { cx: 0, cz: -200, rx: 12, rz: 10, raise: 0.2, contour: () => 0 },
  fairways: [{ pts: [{ x: 0, z: -20, w: 8 }, { x: 0, z: -190, w: 8 }] }],
  ob: { x0: -80, x1: 80, z0: -240, z1: 15 },
  rocks,
});
test('a turned rock: rock surface and raised ground along its turned long axis, not along the unturned one', () => {
  const R = { cx: 40, cz: -100, rx: 12, rz: 3, h: 1.5 };
  const flat = rockHole([R]), turned = rockHole([{ ...R, rot: Math.PI / 2 }]), none = rockHole([]);
  // unturned: long along x
  assert.equal(flat.surfaceAt(50, -100), 'rock');
  assert.notEqual(flat.surfaceAt(40, -110), 'rock');
  // turned a quarter: long along z
  assert.equal(turned.surfaceAt(40, -110), 'rock');
  assert.notEqual(turned.surfaceAt(50, -100), 'rock');
  assert.ok(turned.heightAt(40, -104) - none.heightAt(40, -104) > 1, 'raised where the turned rock is');
  assert.ok(Math.abs((flat.heightAt(44, -100) - none.heightAt(44, -100)) - (turned.heightAt(40, -104) - none.heightAt(40, -104))) < 1e-9, '4 m along the long axis rises the same, turned or not');
  assert.ok(Math.abs(turned.heightAt(55, -100) - none.heightAt(55, -100)) < 1e-9, 'not raised where it no longer is');
  // the same way a bunker turns (blobR): rx runs along (cos rot, sin rot)
  const B = { cx: 40, cz: -100, rx: 12, rz: 3, rot: 0.4 };
  for (const [x, z] of [[50, -96], [45, -95], [38, -100], [44, -104]]) assert.equal(rockEll(x, z, B) < 1, blobR(x, z, B) < 1, `(${x}, ${z})`);
});
test('without a rot a rock is exactly as before (every bit); its box holds the turned ellipse', () => {
  const R = { cx: 3, cz: -7, rx: 6, rz: 4 };
  for (const [x, z] of [[0, 0], [5.3, -8.1], [9.9, -3]]) assert.equal(rockEll(x, z, R), ell(x, z, R));
  assert.deepEqual(rockBox(R, 1.25), ellBox(R, 1.25));
  assert.equal(rockEll(1, 1, { ...R, rot: 0 }), ell(1, 1, R));
  for (const rot of [0.4, -0.3, 1.2, Math.PI / 2]) {
    const T = { ...R, rot }, box = rockBox(T, 1.25);
    for (let x = box.x0 - 3; x <= box.x1 + 3; x += 0.25) for (let z = box.z0 - 3; z <= box.z1 + 3; z += 0.25) {
      if (outsideBox(box, x, z)) assert.ok(rockEll(x, z, T) >= 1.25 * 1.25, `rot ${rot} (${x}, ${z})`);
    }
  }
});
test('a rock can be a flat surface: h 0 gives rock lie and no raised ground', () => {
  const flat = rockHole([{ cx: 40, cz: -100, rx: 8, rz: 5, rot: 0.3, h: 0 }]), none = rockHole([]);
  assert.equal(flat.surfaceAt(40, -100), 'rock');
  for (const [x, z] of [[40, -100], [45, -98], [60, -100]]) assert.equal(flat.heightAt(x, z), none.heightAt(x, z));
  const sk = holeToSketch({ id: 'x', tee: [0, 0], rocks: [{ cx: 0, cz: -50, rx: 4, rz: 4, h: 0 }] });
  assert.equal(sk.shapes[0].h, 0);
  assert.equal(fromFile(toFile(sk)).shapes[0].h, 0, 'h 0 survives the file');
});
