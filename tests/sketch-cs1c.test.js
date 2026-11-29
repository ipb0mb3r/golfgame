// CS1c: the sketch tool's picture calibration, click-to-trace, resize / rotate / mirror and par length check
// (tools/sketch/sketch-core.js, tools/sketch/trace.js). No DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newSketch, toFile, fromFile, restoreSketch, newPicture, picToWorld, worldToPic, calibratePicture, refitPicture, cleanPicture, picPointsToWorld,
  transformSketch, scaleFactor, holeLengths, lengthCheck, PAR_LENGTHS, ringLabelAngle, YD_TO_M, polyArea,
} from '../tools/sketch/sketch-core.js';
import { M2Y } from '../src/core/config.js';
import { floodFill, fillHoles, smoothMask, keepComponent, traceContour, simplifyClosed, simplifyTo, traceRegion, scaleUp } from '../tools/sketch/trace.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

// ---- picture ----
test('picture pixel <-> world round trip, with rotation', () => {
  const p = { ...newPicture('a.png', 400, 200, [10, -50]), scale: 0.5, rot: 33 };
  for (const [u, v] of [[0, 0], [400, 200], [123, 45]]) {
    const [x, z] = picToWorld(p, u, v), [u2, v2] = worldToPic(p, x, z);
    near(u2, u); near(v2, v);
  }
  assert.deepEqual(picToWorld({ ...p, rot: 0 }, 200, 100).map(Math.round), [10, -50]); // the middle sits at x, z
});
test('calibrate: two clicked points end up exactly the typed distance apart (m and yd), the middle stays', () => {
  const p = { ...newPicture('a.png', 1000, 500), rot: 20 };
  const a = [100, 100], b = [400, 300];
  for (const [d, unit, m] of [[250, 'm', 250], [250, 'yd', 250 / M2Y]]) {
    const q = calibratePicture(p, a, b, d, unit);
    const A = picToWorld(q, ...a), B = picToWorld(q, ...b);
    near(Math.hypot(B[0] - A[0], B[1] - A[1]), m, 1e-9);
    const M0 = picToWorld(p, 250, 200), M1 = picToWorld(q, 250, 200);
    near(M0[0], M1[0], 1e-9); near(M0[1], M1[1], 1e-9);
  }
  assert.equal(YD_TO_M, 1 / M2Y);
  assert.throws(() => calibratePicture(p, a, a, 10), /different points/);
  assert.throws(() => calibratePicture(p, a, b, 0), /bigger than zero/);
});
test('refit keeps the width in metres for a file of another size; clean rejects junk; autosave keeps the placement', () => {
  const p = { ...newPicture('a.png', 1000, 500), scale: 0.4 };
  const r = refitPicture(p, 'b.png', 2000, 900);
  near(r.w * r.scale, p.w * p.scale);
  assert.equal(cleanPicture({ w: 0 }), null);
  assert.equal(cleanPicture('x'), null);
  assert.equal(cleanPicture({ ...p, opacity: 7 }).opacity, 1);
  const sk = newSketch(); sk.picture = { ...p, rot: 12, locked: true };
  const back = restoreSketch(JSON.parse(JSON.stringify(sk)));
  assert.deepEqual(back.picture, sk.picture);
});
test('the picture is not in the exported file, a CS1b file still imports', () => {
  const sk = newSketch(); sk.picture = newPicture('x.png', 10, 10); sk.cup = [0, -100];
  const f = toFile(sk);
  assert.ok(!JSON.stringify(f).includes('x.png') && !('picture' in f));
  assert.equal(f.version, 2);
  const back = fromFile(JSON.parse(JSON.stringify(f)));
  assert.deepEqual(back.cup, [0, -100]);
  assert.equal(back.picture, undefined);
  // a CS1b-shaped file (no picture, no par)
  assert.doesNotThrow(() => fromFile({ format: 'pocket-links-sketch', version: 2, hole: { biome: 'meadow-day' }, tee: [0, 0], cup: [0, -150], markers: [], land: { pts: [] } }));
});
test('picture points -> metres on the 0.5 m grid', () => {
  const p = { ...newPicture('a.png', 100, 100, [0, 0]), scale: 1 };
  assert.deepEqual(picPointsToWorld(p, [[50, 50], [60.3, 20.8]]), [[0, 0], [10.5, -29]]);
});

// ---- trace: a synthetic 40 x 30 picture: green background, a brown rectangle with a blue pond in it, and a stray dot ----
function synth() {
  const w = 40, h = 30, data = new Uint8ClampedArray(w * h * 4);
  const put = (x, y, c) => { const i = (y * w + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, [60, 150, 60]);
  for (let y = 8; y < 22; y++) for (let x = 10; x < 30; x++) put(x, y, [200, 170, 90]);
  for (let y = 12; y < 16; y++) for (let x = 16; x < 22; x++) put(x, y, [40, 80, 200]); // a pond inside
  put(32, 3, [200, 170, 90]); // a speck of the same colour, not connected
  put(12, 9, [205, 175, 95]); // noise inside the rectangle
  return { data, w, h };
}
test('flood fill takes the area of similar colour and stops at the edge; tolerance widens it', () => {
  const img = synth(), m = floodFill(img, 12, 18, 20);
  assert.equal(m[18 * 40 + 12], 1);
  assert.equal(m[3 * 40 + 32], 0, 'the unconnected speck is not taken');
  assert.equal(m[14 * 40 + 18], 0, 'the pond is not taken');
  assert.equal(m[2 * 40 + 2], 0, 'nor the grass');
  const wide = floodFill(img, 12, 18, 300);
  assert.equal(wide[2 * 40 + 2], 1, 'a big tolerance takes the grass too');
  const tight = floodFill(img, 12, 18, 0);
  assert.equal(tight[9 * 40 + 12], 0, 'noise outside tolerance 0');
});
test('holes are filled, specks go, one piece is kept', () => {
  const img = synth(), raw = floodFill(img, 12, 18, 20), filled = fillHoles(raw, 40, 30);
  assert.equal(filled[14 * 40 + 18], 1);
  const clean = keepComponent(smoothMask(Uint8Array.from(filled), 40, 30, 1), 40, 30, 12, 18);
  assert.equal(clean[3 * 40 + 32], 0);
  assert.equal(clean[18 * 40 + 12], 1);
});
test('contour + simplify: the rectangle becomes a few points whose area is about the rectangle', () => {
  const img = synth(), t = traceRegion(img, 12, 18, 20);
  assert.ok(t, 'traced');
  assert.ok(t.pts.length >= 4 && t.pts.length <= 20, `points ${t.pts.length}`);
  const A = polyArea(t.pts);
  assert.ok(Math.abs(A - 20 * 14) < 60, `area ${A} vs 280 (pond filled)`);
  const xs = t.pts.map(p => p[0]), ys = t.pts.map(p => p[1]);
  assert.ok(Math.min(...xs) >= 9 && Math.max(...xs) <= 31 && Math.min(...ys) >= 7 && Math.max(...ys) <= 23);
});
test('a speck is ignored, a click on a one-pixel dot traces nothing', () => {
  const img = synth();
  for (let y = 2; y <= 4; y++) for (let x = 31; x <= 33; x++) { const i = (y * 40 + x) * 4; img.data[i] = 250; img.data[i + 1] = 0; img.data[i + 2] = 0; }
  assert.equal(traceRegion(img, 32, 3, 20), null);
});
test('a round blob is simplified to at most 20 points and stays close to the circle', () => {
  const w = 80, h = 80, data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(x - 40, y - 40) < 25) { const i = (y * w + x) * 4; data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; }
  const t = traceRegion({ data, w, h }, 40, 40, 30);
  assert.ok(t.pts.length <= 20 && t.pts.length >= 8, `points ${t.pts.length}`);
  for (const [x, y] of t.pts) assert.ok(Math.abs(Math.hypot(x - 40, y - 40) - 25) < 2.5);
  const mask = floodFill({ data, w, h }, 40, 40, 30), c = traceContour(mask, w, h);
  assert.ok(c.length > 100);
  assert.ok(simplifyClosed(c, 1).length < c.length);
  assert.ok(simplifyTo(c, 12).length <= 12);
  assert.deepEqual(scaleUp([[10, 20]], 0.5, 0.5), [[20, 40]]);
});

// ---- resize / rotate / mirror ----
function hole() {
  const sk = newSketch();
  sk.tee = [0, 0]; sk.cup = [0, -300];
  sk.shapes = [
    { kind: 'fairway', pts: [[-10, -20], [10, -20], [10, -280], [-10, -280]] },
    { kind: 'green', pts: [[-10, -290], [10, -290], [10, -310], [-10, -310]], blob: { cx: 0, cz: -300, rx: 10, rz: 10 } },
    { kind: 'bunker', pts: [[20, -150], [30, -150], [30, -160], [20, -160]] },
    { kind: 'play', pts: [[0, -100], [5, -200]] },
  ];
  sk.markers = [{ role: 'tree', piece: null, x: 15, z: -100, s: 1 }, { role: 'building', piece: null, x: -40, z: -200, turn: 0.5, scale: 1 }];
  sk.notes = [{ x: 0, z: -150, text: 'hi' }];
  sk.arrows = [{ from: [0, -50], to: [0, -100] }];
  sk.meta.ob = { x0: -50, x1: 50, z0: -400, z1: 20 };
  return sk;
}
const ext = pts => [Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1]))];
test('scale to a length: whole hole, keep sizes: fairway stretches, green / bunker / markers keep their size and follow by centre', () => {
  const sk = hole(), f = scaleFactor(sk, { length: 450 });
  near(f, 1.5);
  const o = transformSketch(sk, { type: 'scale', f, mode: 'whole', keepSizes: true });
  assert.deepEqual(o.cup, [0, -450]);
  assert.deepEqual(ext(o.shapes[0].pts), [-15, 15, -420, -30]); // stretched both ways
  assert.deepEqual(ext(o.shapes[1].pts), [-10, 10, -460, -440]); // same 20 x 20, centre -450
  assert.equal(o.shapes[1].blob.cz, -450, 'an exact blob keeps its shape and moves');
  assert.deepEqual(ext(o.shapes[2].pts), [32.5, 42.5, -237.5, -227.5]); // same 10 x 10, centre moved
  assert.deepEqual(o.shapes[3].pts, [[0, -150], [7.5, -300]]);
  assert.deepEqual([o.markers[0].x, o.markers[0].z, o.markers[0].s], [22.5, -150, 1]);
  assert.deepEqual([o.notes[0].x, o.notes[0].z], [0, -225]);
  assert.deepEqual(o.arrows[0].to, [0, -150]);
  assert.equal(o.meta.ob, undefined);
  assert.equal(sk.cup[1], -300, 'the input is not changed');
  const all = transformSketch(sk, { type: 'scale', f, mode: 'whole', keepSizes: false });
  assert.deepEqual(ext(all.shapes[1].pts), [-15, 15, -465, -435]);
});
test('length only: scales along tee -> cup, width kept; also on a slanted hole', () => {
  const o = transformSketch(hole(), { type: 'scale', f: 2, mode: 'length', keepSizes: false });
  assert.deepEqual(o.cup, [0, -600]);
  assert.deepEqual(ext(o.shapes[0].pts), [-10, 10, -560, -40]);
  const sk = hole(); sk.cup = [300, 0]; // along +x
  const s = transformSketch(sk, { type: 'scale', f: 0.5, mode: 'length', keepSizes: false });
  assert.deepEqual(s.cup, [150, 0]);
  assert.deepEqual(s.markers[0].z, -100, 'across the hole stays');
  assert.equal(s.markers[0].x, 7.5);
});
test('percent, limits and selection (one thing only)', () => {
  const sk = hole();
  near(scaleFactor(sk, { percent: 80 }), 0.8);
  assert.throws(() => scaleFactor(sk, { percent: 5000 }), /too big/);
  assert.throws(() => scaleFactor({ ...sk, cup: null }, { length: 100 }), /cup/);
  const o = transformSketch(sk, { type: 'scale', f: 2, mode: 'whole', keepSizes: true }, { type: 'marker', i: 0 });
  assert.deepEqual([o.markers[0].x, o.markers[0].z], [30, -200]);
  assert.deepEqual(o.markers[1], sk.markers[1]);
  assert.deepEqual(o.cup, sk.cup);
  assert.deepEqual(o.shapes, sk.shapes);
  assert.deepEqual(o.meta.ob, sk.meta.ob, 'the OB box stays when only one thing moves');
});
test('rotate around the tee (clockwise on screen) and mirror left / right', () => {
  const sk = hole();
  const r = transformSketch(sk, { type: 'rotate', deg: 90 });
  assert.deepEqual(r.cup, [300, 0]); // straight up the screen turns to the right
  assert.deepEqual(r.tee, [0, 0]);
  near(r.markers[1].turn, 0.5 - Math.PI / 2, 1e-3);
  const back = transformSketch(r, { type: 'rotate', deg: -90 });
  assert.deepEqual(back.cup, sk.cup);
  for (let i = 0; i < sk.shapes.length; i++) assert.deepEqual(back.shapes[i].pts.map(p => p.map(Math.round)), sk.shapes[i].pts);
  const m = transformSketch(sk, { type: 'mirror' });
  assert.deepEqual(m.markers[0].x, -15);
  assert.deepEqual([m.markers[1].x, m.markers[1].turn], [40, -0.5]);
  assert.deepEqual(m.shapes[3].pts, [[0, -100], [-5, -200]]);
  assert.equal(m.shapes[1].blob, undefined, 'a mirrored blob becomes an outline');
  assert.deepEqual(transformSketch(m, { type: 'mirror' }).shapes[2].pts, sk.shapes[2].pts);
  // the mirror is about the tee's own x
  const off = hole(); off.tee = [10, 0];
  assert.equal(transformSketch(off, { type: 'mirror' }).markers[0].x, 5);
});

// ---- par length check ----
test('par length check: ranges from HOLE_GUIDELINES, play line preferred, drivable par 4', () => {
  assert.deepEqual(PAR_LENGTHS[3], { min: 120, max: 210 });
  assert.deepEqual([PAR_LENGTHS[4].min, PAR_LENGTHS[4].max, PAR_LENGTHS[4].drivableMin], [285, 440, 260]);
  assert.deepEqual(PAR_LENGTHS[5], { min: 460, max: 550 });
  const sk = newSketch(); sk.cup = [0, -150];
  assert.equal(lengthCheck(sk, 3).status, 'ok');
  assert.equal(lengthCheck(sk, 4).status, 'short');
  assert.equal(lengthCheck(sk, 5).status, 'short');
  sk.cup = [0, -270]; assert.equal(lengthCheck(sk, 4).status, 'drivable');
  sk.cup = [0, -500]; assert.equal(lengthCheck(sk, 5).status, 'ok'); assert.equal(lengthCheck(sk, 4).status, 'long');
  assert.equal(lengthCheck(sk, 3).status, 'long');
  assert.match(lengthCheck(sk, 3).text, /too long for a par 3 \(120–210 m\)/);
  // the play line (a dog-leg) is longer than the straight line: 3-4 m past the edge
  const d = newSketch(); d.cup = [0, -200]; d.shapes.push({ kind: 'play', pts: [[150, -100]] });
  assert.ok(holeLengths(d).along > 210);
  assert.equal(lengthCheck(d, 3).status, 'long');
  assert.equal(lengthCheck(d, 3).basis, 'along the play line');
  assert.equal(lengthCheck(newSketch(), 4).status, 'none');
  d.meta.par = 4; assert.equal(lengthCheck(d).par, 4);
  assert.equal(lengthCheck(d, 9).status, 'none');
});
test('par is stored in the meta and survives the file', () => {
  const sk = newSketch(); sk.meta.par = 5; sk.cup = [0, -500];
  assert.equal(fromFile(toFile(sk)).meta.par, 5);
});

// ---- reach labels ----
test('reach ring labels sit on different angles so they do not stack', () => {
  const angles = Array.from({ length: 12 }, (_, i) => ringLabelAngle(i));
  assert.equal(new Set(angles.map(a => Math.round(a))).size, 12, 'every ring has its own angle');
  for (const a of angles) assert.ok(a >= -120 && a <= 30);
  // at 1 px per metre, rings 20 m apart: neighbouring labels are at least a label height apart
  for (let i = 1; i < 12; i++) {
    const p = k => { const r = 400 - 20 * k, a = ringLabelAngle(k) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
    const [x0, y0] = p(i - 1), [x1, y1] = p(i);
    assert.ok(Math.hypot(x1 - x0, y1 - y0) > 16, `labels ${i - 1}/${i}`);
  }
});
