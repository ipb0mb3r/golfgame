// SG1: the slope grid (core/slopeGrid.js), a viewing aid only
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLOPE_GRID, SLOPE_GRID_COLORS, TUNABLES } from '../src/core/config.js';
import { slopeSeverity, slopeBand, flowSpeed, gridBoxAround, gridBoxCovering, sampleSlopeGrid, packSlopeGrid, slopeGridOptions, SLOPE_BANDS, heightValues, packHeightValues } from '../src/core/slopeGrid.js';

const TH = [1, 2.5, 5];
const OPTS = { thresholds: TH, flow: 1 };

test('severity bands: flat → gentle → moderate → steep at the % thresholds, continuous between', () => {
  assert.equal(slopeBand(0, TH), 0); assert.equal(slopeBand(0.99, TH), 0);
  assert.equal(slopeBand(1, TH), 1); assert.equal(slopeBand(2.4, TH), 1);
  assert.equal(slopeBand(2.5, TH), 2); assert.equal(slopeBand(4.9, TH), 2);
  assert.equal(slopeBand(5, TH), 3); assert.equal(slopeBand(40, TH), 3);
  assert.equal(slopeBand(-3, TH), 2, 'the sign does not matter');
  assert.ok(Math.abs(slopeSeverity(0.5, TH) - 0.5) < 1e-9 && Math.abs(slopeSeverity(1.75, TH) - 1.5) < 1e-9);
  for (let g = 0; g < 8; g += 0.1) assert.ok(slopeSeverity(g + 0.1, TH) >= slopeSeverity(g, TH), 'never falls as the grade grows');
  assert.equal(SLOPE_BANDS.length, 4);
});

test('flow: downhill sign, faster when steeper, none on flat ground, capped', () => {
  assert.equal(flowSpeed(0.5, 1, 1), 0);
  assert.equal(flowSpeed(0, 1, 1), 0);
  assert.ok(flowSpeed(3, 1, 1) > 0 && flowSpeed(-3, 1, 1) < 0);
  assert.ok(Math.abs(flowSpeed(6, 1, 1)) > Math.abs(flowSpeed(3, 1, 1)));
  assert.equal(flowSpeed(500, 1, 1), SLOPE_GRID.flow.maxSpeed);
  assert.equal(flowSpeed(5, 1, 0), 0, 'SLOPE_GRID_FLOW 0 = no pulses');
});

test('box round the landing marker: size / step nodes, snapped centre, same lines as it moves', () => {
  const b = gridBoxAround(10.3, -150.6, 20, 1);
  assert.deepEqual(b, { x0: 0, z0: -161, step: 1, nx: 21, nz: 21 });
  const c = gridBoxAround(10.45, -150.55, 20, 1);
  assert.deepEqual(c, b, 'a small aim change does not move it');
  const d = gridBoxAround(7.2, 3.3, 12, 2);
  assert.equal((d.x0 / 2) % 1, 0); assert.equal(d.nx, 7);
});

test('box on a putt covers the ball, the cup and the margin, capped at maxCells', () => {
  const b = gridBoxCovering([{ x: 2.4, z: -3.2 }, { x: -1.1, z: 6.7 }], 3, 1);
  assert.ok(b.x0 <= -1.1 - 3 && b.x0 + (b.nx - 1) >= 2.4 + 3);
  assert.ok(b.z0 <= -3.2 - 3 && b.z0 + (b.nz - 1) >= 6.7 + 3);
  const long = gridBoxCovering([{ x: 0, z: 0 }, { x: 0, z: -200 }], 3, 1);
  assert.equal(long.nz, SLOPE_GRID.maxCells + 1);
});

test('tilted plane: every node the same grade, downhill direction right, flow only along the fall line', () => {
  // 3% falling toward −x and 4% toward +z: grade 5%, downhill (−0.6, +0.8)
  const h = (x, z) => 0.03 * x - 0.04 * z;
  const g = sampleSlopeGrid(h, { x0: -5, z0: -5, step: 1, nx: 11, nz: 11 }, OPTS);
  for (let k = 0; k < g.grade.length; k++) {
    assert.ok(Math.abs(g.grade[k] - 5) < 1e-6);
    assert.ok(Math.abs(g.dirX[k] + 0.6) < 1e-6 && Math.abs(g.dirZ[k] - 0.8) < 1e-6);
  }
  assert.ok(g.hBand.every(b => b === 3) && g.vBand.every(b => b === 3), '5% is steep at 1 / 2.5 / 5');
  assert.ok(g.hFlow.every(v => v < 0), 'along x the water runs toward −x');
  assert.ok(g.vFlow.every(v => v > 0), 'along z it runs toward +z');
  assert.ok(Math.abs(g.vFlow[0]) > Math.abs(g.hFlow[0]), 'faster along the steeper direction');
  // flat ground: no flow, all flat
  const f = sampleSlopeGrid(() => 2, { x0: 0, z0: 0, step: 1, nx: 5, nz: 5 }, OPTS);
  assert.ok(f.hFlow.every(v => v === 0) && f.vFlow.every(v => v === 0) && f.hBand.every(b => b === 0));
  assert.ok(f.dirX.every(v => v === 0));
});

test('bowl: downhill points to the centre, steeper (higher band) further out', () => {
  const h = (x, z) => 0.004 * (x * x + z * z); // grade 0.8% per m from the centre
  const g = sampleSlopeGrid(h, { x0: -10, z0: -10, step: 1, nx: 21, nz: 21 }, OPTS);
  const at = (x, z) => (z + 10) * 21 + (x + 10);
  for (const [x, z] of [[6, 0], [-4, 3], [0, -8], [7, 7]]) {
    const k = at(x, z), r = Math.hypot(x, z);
    assert.ok(Math.abs(g.dirX[k] + x / r) < 1e-6 && Math.abs(g.dirZ[k] + z / r) < 1e-6, `(${x}, ${z}) points to the centre`);
  }
  assert.ok(g.grade[at(8, 0)] > g.grade[at(2, 0)]);
  const hb = (x, z) => g.hBand[(z + 10) * 20 + (x + 10)];
  assert.equal(hb(0, 0), 0, 'the bottom is flat');
  assert.equal(hb(8, 0), 3, 'the rim is steep');
  // flow runs inward on both sides
  const hf = (x, z) => g.hFlow[(z + 10) * 20 + (x + 10)];
  assert.ok(hf(5, 0) < 0 && hf(-6, 0) > 0);
});

test('pack: severity and flow bytes per segment, last column / row flat', () => {
  const g = sampleSlopeGrid((x, z) => 0.03 * x - 0.04 * z, { x0: 0, z0: 0, step: 1, nx: 3, nz: 2 }, OPTS);
  const out = packSlopeGrid(g, new Uint8Array(4 * 2 * 4), 4);
  assert.equal(out[0], 255); assert.ok(out[1] < 128); assert.equal(out[2], 255); assert.ok(out[3] > 128);
  const last = 2 * 4; // node (2, 0): no +x segment
  assert.equal(out[last], 0); assert.equal(out[last + 1], 128);
  const row1 = (1 * 4 + 0) * 4; // node (0, 1): no +z segment
  assert.equal(out[row1 + 2], 0); assert.equal(out[row1 + 3], 128);
});

test('tunables and palettes: defaults, 4 colours per palette, the palette index in range', () => {
  const o = slopeGridOptions();
  assert.deepEqual(o, { size: 20, step: 1, margin: 3, thresholds: [1, 2.5, 5], flow: 1, colorMode: 1, heightRange: 0.25, heightRangeFull: 3 });
  assert.equal(TUNABLES.SLOPE_GRID_PALETTE.max, SLOPE_GRID_COLORS.length - 1);
  for (const p of SLOPE_GRID_COLORS) { assert.equal(p.colors.length, 4); for (const c of p.colors) assert.match(c, /^#[0-9a-f]{6}$/); }
  // thresholds out of order are put in order (a tune can't make a band negative)
  assert.deepEqual(slopeGridOptions({ ...o, SLOPE_GRID_SIZE: 20, SLOPE_GRID_STEP: 1, SLOPE_GRID_MARGIN: 3, SLOPE_GRID_FLAT: 3, SLOPE_GRID_GENTLE: 2, SLOPE_GRID_STEEP: 1, SLOPE_GRID_FLOW: 1 }).thresholds, [3, 3, 3]);
});

test('lightness steps: each palette changes lightness from flat to steep (colour-blind readable)', () => {
  const L = hex => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  for (const p of SLOPE_GRID_COLORS) assert.ok(L(p.colors[0]) - L(p.colors[3]) > 0.4, `${p.name}: flat is much lighter than steep`);
});

// SG1b: colour modes (0 steepness, 1 height vs the reference, 2 height across the grid)
test('colour mode 1: below the reference is negative, above positive, the reference 0, clamped at the range', () => {
  const plane = (x, z) => 0.1 * x; // rises towards +x
  const box = { x0: -5, z0: -5, step: 1, nx: 11, nz: 11 };
  const grid = sampleSlopeGrid(plane, box, slopeGridOptions());
  const v = heightValues(grid, 1, 0, 0.5), at = (x, z) => v[(z + 5) * 11 + (x + 5)];
  assert.ok(at(-3, 0) < 0 && at(3, 0) > 0);
  assert.ok(Math.abs(at(0, 2)) < 1e-6, 'same height as the reference');
  assert.ok(Math.abs(at(2, 0) - 0.4) < 1e-6 && Math.abs(at(-2, 3) + 0.4) < 1e-6);
  assert.equal(at(5, 0), 1); assert.equal(at(-5, 0), -1); // 0.5 m off = full, clamped beyond
  const hi = heightValues(grid, 1, 0.3, 0.5); assert.ok(Math.abs(hi[5 * 11 + 8]) < 1e-6, 'the reference moves the neutral line');
});
test('colour mode 2: lowest node 0, highest 1, linear between, flat ground all 0', () => {
  const grid = sampleSlopeGrid((x, z) => 0.1 * x, { x0: -5, z0: -5, step: 1, nx: 11, nz: 11 }, slopeGridOptions());
  const v = heightValues(grid, 2);
  assert.equal(Math.min(...v), 0); assert.equal(Math.max(...v), 1);
  assert.ok(Math.abs(v[5 * 11 + 5] - 0.5) < 1e-6 && Math.abs(v[5 * 11 + 7] - 0.7) < 1e-6);
  const flat = sampleSlopeGrid(() => 2, { x0: 0, z0: 0, step: 1, nx: 4, nz: 4 }, slopeGridOptions());
  assert.ok(heightValues(flat, 2).every(x => x === 0));
});
test('colour mode 0 unchanged: no height values, packing leaves the data alone, steepness bytes as before', () => {
  const grid = sampleSlopeGrid((x, z) => 0.1 * x, { x0: 0, z0: 0, step: 1, nx: 4, nz: 4 }, slopeGridOptions());
  assert.equal(heightValues(grid, 0), null);
  const out = new Uint8Array(8 * 8 * 4).fill(7);
  assert.strictEqual(packHeightValues(null, 0, 4, 4, out, 8), out); assert.ok(out.every(b => b === 7));
  const p = packSlopeGrid(grid, new Uint8Array(8 * 8 * 4), 8);
  assert.equal(p[0], Math.round(slopeSeverity(10, slopeGridOptions().thresholds) * 85));
});
test('height bytes: mode 1 maps -1..1 to 0..255 (neutral 128), mode 2 maps 0..1; defaults: mode 1, putt range 0.25, full 3', () => {
  const out = packHeightValues(new Float32Array([-1, 0, 1, 0.5]), 1, 2, 2, new Uint8Array(4 * 4 * 4), 4);
  assert.deepEqual([out[0], out[4], out[16], out[20]], [0, 128, 255, 191]);
  const o2 = packHeightValues(new Float32Array([0, 1, 0.5, 0.25]), 2, 2, 2, new Uint8Array(4 * 4 * 4), 4);
  assert.deepEqual([o2[0], o2[4], o2[16]], [0, 255, 128]);
  const o = slopeGridOptions();
  assert.equal(o.colorMode, 1); assert.equal(o.heightRange, 0.25); assert.equal(o.heightRangeFull, 3);
});
