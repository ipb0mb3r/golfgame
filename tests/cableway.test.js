// MP1: the cableway (core/cableway.js, DESIGN §8b "The cableway"): two cables that never cross, one loop for the cabins, the
// turn at its ends out of sight, the placement rules with their messages, and what is hidden close to the camera.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY } from '../src/biomes/library.js';
import { BIOMES, resolveBiome } from '../src/biomes/dev-index.js';
import { CABLEWAY as C, MAX_FRAME_DT } from '../src/core/config.js';
import { HANG } from '../src/core/mountainPropShapes.js';
import { cabinAt, cabinBox, cableGeometry, cablewayClear, cablewayEndError, cablewayError, cablewayFormatError, cablewayTowers, layCableway, loopPoint, placedTowers } from '../src/core/cableway.js';
import { blocksView } from '../src/core/nearProps.js';
import { sceneLayout } from '../src/core/sceneLayout.js';
import { createHolePlay } from '../src/core/play.js';
import { validateHole } from '../src/core/validate.js';
import { HOLES, DEV_HOLES, checkHoleLooks, readyHole } from '../src/holes/sets.js';

const alpine = BIOMES['alpine-day'], dev = DEV_HOLES['dev-mountain-props'], near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const P = (x, z, o) => ({ id: 'pylon', x, z, ...o }), M = (x, z, o) => ({ id: 'mountainStation', x, z, ...o }), V = (x, z, o) => ({ id: 'valleyStation', x, z, ...o });
// a flat hole: play is a lane |x| < 30 from z 20 to −300, the tee at 0, the flag at −250; everything else is out of bounds
const flat = (cableway, { heightAt = () => 0, obstacles = [], ...rest } = {}) => ({
  id: 'x', par: 4, tee: { x: 0, z: 0 }, cup: { x: 0, z: -250 }, aimTarget: { x: 0, z: -150 }, heightAt, obstacles, map: { x0: -40, x1: 40, z0: -310, z1: 30 },
  surfaceAt: (x, z) => (Math.abs(x) < 30 && z < 20 && z > -300 ? 'rough' : 'ob'), scenery: { stakes: { xs: [-40, 40], z0: 30, z1: -310 }, cableway }, ...rest,
});
const GOOD = { towers: [M(60, 0), P(60, -120), P(60, -240), V(60, -360)] };
const err = (cw, o) => cablewayError(flat(cw, o), alpine, LIBRARY), lay = cw => layCableway(placedTowers(flat(cw), cablewayTowers(cw), LIBRARY));

test('the format: towers in order, stations only at the ends, a whole number of cabins; validateHole names the field', () => {
  assert.equal(cablewayFormatError(undefined), null); assert.equal(cablewayFormatError(GOOD), null); assert.equal(cablewayFormatError({ ...GOOD, cabins: 4 }), null);
  for (const [cw, re] of [[[], /must be \{ towers/], [{}, /at least 2 towers/], [{ towers: [P(0, 0)] }, /at least 2 towers/], [{ ...GOOD, sag: 1 }, /unknown key "sag"/], [{ towers: [P(0, 0), { id: 'pylon', x: 0 }] }, /towers\[1\] \(pylon\)\.z must be a number/],
    [{ towers: [P(0, 0), { id: 'chapel', x: 0, z: 9 }] }, /not a cableway tower \(use mountainStation, valleyStation, pylon\)/], [{ towers: [P(0, 0), M(0, -50), P(0, -99)] }, /a station can only be the first or the last/],
    [{ ...GOOD, cabins: 0 }, /cabins must be a whole number, 1–16/], [{ ...GOOD, cabins: 2.5 }, /whole number/], [{ ...GOOD, cabins: 17 }, /1–16/]]) assert.match(cablewayFormatError(cw), re);
  const h = readyHole(HOLES['alp-01']);
  assert.throws(() => validateHole({ ...h, scenery: { ...h.scenery, cableway: { towers: [] } } }, { shots: false }), /hole "alp-01": scenery\.cableway\.towers must list at least 2/);
});

test('without a turn every tower follows the line: a station\'s front faces the next tower, a pylon splits the bend evenly', () => {
  const t = cablewayTowers({ towers: [M(0, 0), P(0, -100), P(100, -100), V(100, -300, { turn: 0.2 })] });
  near(Math.abs(t[0].turn), Math.PI, 1e-9, 'station'); near(t[1].turn, Math.atan2(1, -1), 1e-9, 'corner'); assert.equal(t[3].turn, 0.2);
  assert.equal(err({ towers: [M(60, 0), P(60, -120), V(100, -250)] }), null);
});

test('two cables: held where the artist says, sagging 3.5 % of the span, never crossing, whichever way a pylon is turned', () => {
  for (const flip of [0, Math.PI]) {
    const cw = { towers: [M(60, 0, { turn: Math.PI }), P(60, -120, { turn: flip }), P(70, -240, { turn: Math.PI }), V(70, -360, { turn: 0 })] }, { lines } = lay(cw);
    assert.equal(lines.length, 2); // both ends in a station
    const [a, b] = lines.map(l => l.slice(1, -1));
    assert.equal(a.length, 3 * C.pieces + 1);
    const s = Math.sign(a[0][0] - b[0][0]);
    for (let i = 0; i < a.length; i++) { assert.ok(s * (a[i][0] - b[i][0]) > 5, `apart at ${i}`); }
    near(Math.abs(a[C.pieces][0] - 60), 5, 1e-6, 'gap'); near(a[C.pieces][1], 25.5 - 0.1, 1e-6, 'height on the pylon'); near(a[0][1], 10, 1e-6, 'height at the station'); near(a[0][2], -9, 1e-6, 'at its front');
    const p = a[C.pieces], q = a[2 * C.pieces], L = Math.hypot(...p.map((v, i) => v - q[i])); near(a[1.5 * C.pieces][1], (p[1] + q[1]) / 2 - 0.035 * L, 1e-6, 'sag');
  }
});

test('one loop at 4 m/s: evenly spaced cabins hang straight down, face along the cable, move without a jump and close the loop', () => {
  assert.equal(C.speed, 4);
  const { loop } = lay(GOOD), n = 8;
  near(Math.hypot(...loopPoint(loop, loop.length - 1e-6).map((v, i) => v - loopPoint(loop, 0)[i])), 0, 1e-5, 'closed');
  for (let i = 0; i < n; i++) { const a = cabinAt(loop, i, n, 0), b = cabinAt(loop, (i + 1) % n, n, -loop.length / n); near(a.x, b.x, 1e-6, 'x'); near(a.z, b.z, 1e-6, 'z'); }
  const step = C.speed * MAX_FRAME_DT; // the longest a cabin ever moves in one frame
  let up = 0, down = 0; const side = new Set();
  for (let s = 0; s < loop.length; s += step) {
    const a = cabinAt(loop, 0, n, s), b = cabinAt(loop, 0, n, s + step);
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) <= step + 1e-9);
    const spin = Math.abs(((b.turn - a.turn) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    if (a.y > 11) assert.ok(spin < 0.06, `turns ${spin} at ${s}`); // out on the line (inside a station nobody sees it)
    if (a.z < -20 && a.z > -340) { const way = Math.cos(a.turn); assert.ok(Math.abs(way) > 0.99); if (way > 0) up++; else down++; side.add(`${way > 0} ${a.x > 60}`); }
  }
  near(up, down, 3, 'as many up as down'); assert.equal(side.size, 2); // up one cable, down the other
  assert.deepEqual(Object.keys(cabinAt(loop, 0, n, 5)), ['x', 'y', 'z', 'turn']); // no lean
});

test('in a station a cabin turns under the floor: while it swings round, all of it is inside the stone base', () => {
  const [t] = placedTowers(flat(GOOD), cablewayTowers(GOOD), LIBRARY), { loop } = lay(GOOD), base = t.y + 4.3; // the base: 15 × 17 m, its top 4.3 m up
  let sunk = 0;
  for (let s = 0; s < loop.length; s += 0.1) {
    const c = cabinAt(loop, 0, 1, s), dz = t.z - c.z; // the front is toward −z
    if (dz > 6) continue;
    const spin = Math.abs(Math.sin(c.turn)), front = dz + C.cabin.halfD * Math.abs(Math.cos(c.turn)) + C.cabin.halfW * spin;
    if (c.y < t.y + 9.9) assert.ok(front < 8.5, `sinks inside the base (${front} at ${s})`);
    if (spin > 0.15) assert.ok(c.y - 2.9 < base, `the cabin is under the floor before it turns (${spin} at ${c.y})`);
    if (spin > 0.5) { sunk++; assert.ok(c.y + C.cabin.up < base, `turned ${spin} at ${c.y}`); assert.ok(Math.abs(c.x - t.x) + 4 < 7.5); }
  }
  assert.ok(sunk > 20);
});

test('the towers keep the big props\' OB rule, and the message names the tower', () => {
  assert.equal(err(GOOD), null); assert.equal(err(undefined), null);
  assert.match(err({ towers: [M(60, 0), P(35, -120), V(60, -360)] }), /scenery\.cableway\.towers\[1\] \(pylon\) at \(35, -120\) would stand in play: .*rough/);
  assert.match(err({ towers: [M(60, 0, { scale: 1.3 }), V(60, -360)] }), /towers\[0\] \(mountainStation\)\.scale must be 0\.9–1\.15/);
  assert.match(cablewayError(flat(GOOD), BIOMES['meadow-day'], LIBRARY), /biome set "meadow-day" does not offer it/);
  assert.match(cablewayError(flat(GOOD, { scenery: { ...flat(GOOD).scenery, mesh: { xs: [[-50, 60, 1]], zs: [[-400, 40, 1]] } } }), alpine, LIBRARY), /stands off the drawn land/);
});

test('nothing hangs over the course or across the line of play; a line must be long enough and its towers turned along it', () => {
  assert.match(err({ towers: [M(60, 0), P(60, -150), V(-60, -200)] }), /the line from tower 1 \(pylon\) to tower 2 \(valleyStation\) would hang over the course: the rough at/);
  assert.match(err({ towers: [M(60, 0), P(42, -120), V(20, -240)] }), /would hang over the course|stand in play/);
  // the cable, not only the towers' line: a pylon's cabins reach 7.25 m to the side
  assert.equal(err({ towers: [M(60, 0), P(37.8, -120, { turn: 0 }), P(37.8, -240, { turn: 0 }), V(60, -360)] }), null);
  assert.match(err({ towers: [M(60, 0), P(37.7, -120, { turn: 0 }), P(37.7, -240, { turn: 0 }), V(60, -360)] }), /would hang over the course: .* is 0\.\d+ m from it/);
  // out of bounds all the way under it, but between the tee and the flag
  const island = { surfaceAt: (x, z) => (Math.hypot(x, z) < 15 || Math.hypot(x, z + 250) < 20 ? 'rough' : 'ob') };
  assert.match(err({ towers: [M(-80, -100), P(0, -110), V(90, -120)] }, island), /crosses the line of play \(from the tee\)/);
  assert.match(err({ towers: [M(60, 0, { turn: 0 }), P(60, -120), V(60, -360)] }), /towers\[0\] \(mountainStation\) is turned 3\.14 rad off the line .*its open front must face the next tower; leave out `turn`/);
  assert.match(err({ towers: [M(60, 0), P(60, -120, { turn: 1.5 }), V(60, -360)] }), /the cables run along its z; leave out/);
  assert.match(err({ towers: [M(60, 0), P(60, -120), V(180, -100)] }), /the line bends too sharply here/);
  assert.match(err({ towers: [M(60, 0), P(60, -20), V(60, -360)] }), /is 20\.0 m long \(at least 25 m\)/);
});

test('the cabins clear the ground and the trees in play, and are not too close together', () => {
  assert.match(err({ towers: [M(60, 0), V(60, -200)] }), /a cabin would be .* (under the ground|over the ground) .*add a pylon/);
  assert.match(err(GOOD, { heightAt: (x, z) => 20 * Math.max(0, 1 - Math.hypot(x - 60, z + 180) / 40) }), /a cabin would be [\d.]+ m under the ground/);
  const tree = (x, trunkH) => ({ obstacles: [{ type: 'tree', x, z: -180, trunkR: 0.4, trunkH, canopyR: 4, canopyH: 8 }] });
  assert.match(err({ towers: [M(60, 0), P(38, -120), P(38, -240), V(60, -360)] }, tree(29, 12)), /would brush the tree in play at \(29, -180\).*forest\.clear/);
  assert.equal(err({ towers: [M(60, 0), P(38, -120), P(38, -240), V(60, -360)] }, tree(29, 5)), null); assert.equal(err({ towers: [M(60, 0), P(38, -120), P(38, -240), V(60, -360)] }, tree(20, 12)), null);
  assert.match(err({ towers: [M(60, 0), P(60, -40), V(60, -80)], cabins: 16 }), /16 cabins on a [\d.]+ m loop are [\d.]+ m apart \(at least 15 m\): use \d+ or fewer/);
});

test('no hidden end, no line: a pylon at the end must be behind a hill from everywhere; validateHole fails it (node --test)', () => {
  assert.equal(cablewayEndError(flat(GOOD), LIBRARY), null);
  const open = { towers: [M(60, 0), P(60, -120), P(60, -420)] };
  assert.match(cablewayEndError(flat(open), LIBRARY), /the line has no hidden end at tower 2 \(pylon, at \(60, -420\)\).*End the line at a mountainStation or valleyStation/);
  assert.match(cablewayEndError(flat({ towers: [...open.towers].reverse() }), LIBRARY), /no hidden end at tower 0/);
  // the same tower behind a ridge higher than every camera
  const ridge = top => ({ heightAt: (x, z) => top * Math.max(0, 1 - Math.abs(z + 360) / 30) });
  assert.equal(cablewayEndError(flat(open, ridge(60)), LIBRARY), null); assert.match(cablewayEndError(flat(open, ridge(25)), LIBRARY), /no hidden end/);
  const cw = { towers: dev.scenery.cableway.towers.slice(0, 3) }, h = { ...dev, scenery: { ...dev.scenery, cableway: cw } };
  assert.throws(() => validateHole(h), /hole "dev-mountain-props": scenery\.cableway: the line has no hidden end at tower 2/);
  assert.throws(() => checkHoleLooks({ ...h, scenery: { ...h.scenery, cableway: { towers: [P(0, -60), P(0, -120)] } } }), /hole "dev-mountain-props": scenery\.cableway\.towers\[0\] .*in play/);
});

test('drawn as one merged mesh; a cabin in the camera\'s way is hidden, a cable only when the camera is against it', () => {
  const { lines, loop } = lay(GOOD), g = cableGeometry(lines);
  assert.equal(g.tris, 2 * 62 * 8); assert.equal(g.positions.length / 3, g.w.length); assert.equal(g.segments.length, 124); assert.deepEqual(g.segments.at(-1).ranges[0][1], g.indices.length);
  assert.ok(g.positions.every(Number.isFinite));
  const c = cabinAt(loop, 0, 1, 40), box = cabinBox(c), view = { pos: { x: c.x, y: c.y - 5, z: c.z + 5 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, forward: { x: 0, y: 0, z: -1 }, tanX: 0.24, tanY: 0.52 };
  assert.equal(blocksView(box, view, { x: c.x, y: c.y - 5, z: c.z - 30 }), true); // between the camera and the ball
  assert.equal(blocksView(box, view, { x: c.x, y: c.y - 5, z: c.z + 4 }), false); // beyond the ball: it stays
  const s = g.segments[30].box, mid = { x: s.x + Math.cos(s.turn) * s.x1 / 2, z: s.z - Math.sin(s.turn) * s.x1 / 2, y: (s.y0 + s.y1) / 2 }, at = d => ({ ...view, pos: { ...mid, x: mid.x + d } });
  assert.equal(blocksView(s, at(0.9), { x: mid.x - 9, y: mid.y, z: mid.z }), true); assert.equal(blocksView(s, at(2), { x: mid.x - 9, y: mid.y, z: mid.z }), false);
});

test('an end pylon\'s cable goes round the bend beyond the tower, away from the line', () => {
  const { lines, loop } = lay({ towers: [M(60, 0), P(60, -120)] });
  assert.equal(lines.length, 3); assert.ok(Math.min(...loop.pts.map(p => p[2])) < -124.9);
});

test('the scene: the towers join the hole\'s big props, no scenery tree under the line; a set without them draws no line at all', () => {
  const terrain = createHolePlay(dev, { seed: 1 }).terrain, L = sceneLayout(dev, terrain, resolveBiome('alpine-day'));
  assert.equal(L.towers.length, 4); assert.deepEqual(L.bigList.slice(-4), L.towers);
  const free = cablewayClear(L.towers); assert.ok(L.trees.spots.every(([x, z]) => free(x, z))); assert.equal(free(58, -100), false);
  assert.equal(sceneLayout(dev, terrain, resolveBiome('meadow-day')).towers.length, 0);
  const pl = HOLES['alp-01']; assert.deepEqual(sceneLayout(pl, createHolePlay(pl, { seed: 1 }).terrain, resolveBiome('alpine-day')).towers, []); assert.equal(cablewayClear([]), null);
  for (const h of Object.values(HOLES)) assert.equal(h.scenery.cableway, undefined, h.id); // MP3 places them
  assert.ok(HANG.pylon);
});
