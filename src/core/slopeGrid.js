// SG1 (owner 2026-11-30, DESIGN "Slope grid (SG1)"): the slope grid, a viewing aid only. The hole's heightAt
// sampled on a square grid (a box round the landing marker on a full shot, or round the ball and the cup on a
// putt): per node the grade and the downhill direction, per line segment a severity (the colour band) and a
// flow speed (the white pulses travelling downhill along the line). Pure: no Three.js, no DOM. The game
// (src/game/slopeGrid.js) packs it into one small texture and draws it with one shader mesh.
import { SLOPE_GRID, TUNE } from './config.js';

export const SLOPE_BANDS = Object.freeze(['flat', 'gentle', 'moderate', 'steep']);
const TOP = SLOPE_BANDS.length - 1;

// The live settings (TUNE.SLOPE_GRID_*, ?tune=)
export function slopeGridOptions(tune = TUNE) {
  const flat = tune.SLOPE_GRID_FLAT, gentle = Math.max(flat, tune.SLOPE_GRID_GENTLE), steep = Math.max(gentle, tune.SLOPE_GRID_STEEP);
  return { size: tune.SLOPE_GRID_SIZE, step: tune.SLOPE_GRID_STEP, margin: tune.SLOPE_GRID_MARGIN, thresholds: [flat, gentle, steep], flow: tune.SLOPE_GRID_FLOW };
}

// Severity of a grade (in %): a continuous 0..3 that passes 1 at the flat threshold, 2 at gentle and 3 at
// steep (linear between), so floor() is the band and the fraction says how close the next band is (the
// shader blends the last part of each band into the next: "a few smooth steps").
export function slopeSeverity(pct, [flat, gentle, steep]) {
  const g = Math.abs(pct);
  const pts = [0, flat, gentle, steep];
  for (let k = 1; k <= TOP; k++) {
    if (g < pts[k]) { const span = pts[k] - pts[k - 1]; return k - 1 + (span > 0 ? (g - pts[k - 1]) / span : 1); }
  }
  return TOP;
}
export const slopeBand = (pct, th) => Math.min(TOP, Math.floor(slopeSeverity(pct, th)));

// Signed flow speed (m/s) along a line whose downhill grade along it is `alongPct` (% , positive = downhill
// towards +x / +z): `flow` m/s at 10%, capped; nothing on (nearly) flat ground (below the flat threshold).
export function flowSpeed(alongPct, flat, flow, maxSpeed = SLOPE_GRID.flow.maxSpeed) {
  const a = Math.abs(alongPct);
  if (!(a >= flat) || a === 0 || flow <= 0) return 0;
  return Math.sign(alongPct) * Math.min(maxSpeed, flow * a / 10);
}

// The grid's box on a full shot: `size` m across round (cx, cz). The centre snaps to snapSteps × step, so
// the grid moves with the aim in jumps (and its lines stay on whole multiples of the step: the same lines
// as it moves). nx / nz = nodes per side (cells + 1).
export function gridBoxAround(cx, cz, size, step, snapSteps = SLOPE_GRID.snapSteps) {
  const snap = step * snapSteps, half = Math.max(1, Math.round(size / 2 / step)) * step;
  const sx = Math.round(cx / snap) * snap, sz = Math.round(cz / snap) * snap;
  const cells = Math.min(SLOPE_GRID.maxCells, Math.round(2 * half / step));
  return { x0: sx - half, z0: sz - half, step, nx: cells + 1, nz: cells + 1 };
}

// The grid's box on a putt: every point (the ball and the cup) plus `margin` m round them, on whole steps;
// at most maxCells per side (a very long putt keeps the middle of the box).
export function gridBoxCovering(points, margin, step, maxCells = SLOPE_GRID.maxCells) {
  const xs = points.map(p => p.x), zs = points.map(p => p.z);
  const side = (lo, hi) => {
    let a = Math.floor((lo - margin) / step), b = Math.ceil((hi + margin) / step);
    if (b - a < 1) b = a + 1;
    if (b - a > maxCells) { const mid = Math.round((a + b) / 2); a = mid - Math.floor(maxCells / 2); b = a + maxCells; }
    return [a * step, b - a + 1];
  };
  const [x0, nx] = side(Math.min(...xs), Math.max(...xs)), [z0, nz] = side(Math.min(...zs), Math.max(...zs));
  return { x0, z0, step, nx, nz };
}

// Sample heightAt on the box (one extra ring round it, so every node's grade is a central difference over
// one step each way). Node (i, j) is at (x0 + i·step, z0 + j·step), index j·nx + i.
//   heights, grade (%), dirX / dirZ (the unit downhill direction, 0 / 0 where the ground is exactly flat);
//   segments: h* from node (i, j) to (i + 1, j) (index j·(nx − 1) + i), v* from (i, j) to (i, j + 1) (index j·nx + i):
//   *Sev = the severity of the mean grade of its two nodes, *Band = its band, *Flow = signed m/s along +x / +z.
export function sampleSlopeGrid(heightAt, box, { thresholds, flow } = slopeGridOptions()) {
  const { x0, z0, step, nx, nz } = box, W = nx + 2;
  const raw = new Float64Array(W * (nz + 2));
  for (let j = -1; j <= nz; j++) for (let i = -1; i <= nx; i++) raw[(j + 1) * W + i + 1] = heightAt(x0 + i * step, z0 + j * step);
  const H = (i, j) => raw[(j + 1) * W + i + 1];
  const n = nx * nz, heights = new Float32Array(n), grade = new Float32Array(n), dirX = new Float32Array(n), dirZ = new Float32Array(n);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, gx = (H(i + 1, j) - H(i - 1, j)) / (2 * step), gz = (H(i, j + 1) - H(i, j - 1)) / (2 * step), g = Math.hypot(gx, gz);
    heights[k] = H(i, j); grade[k] = g * 100;
    if (g > 0) { dirX[k] = -gx / g; dirZ[k] = -gz / g; }
  }
  const flat = thresholds[0];
  const hN = (nx - 1) * nz, vN = nx * (nz - 1);
  const hSev = new Float32Array(hN), hBand = new Uint8Array(hN), hFlow = new Float32Array(hN);
  const vSev = new Float32Array(vN), vBand = new Uint8Array(vN), vFlow = new Float32Array(vN);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i < nx - 1) {
      const s = j * (nx - 1) + i, mean = (grade[k] + grade[k + 1]) / 2;
      hSev[s] = slopeSeverity(mean, thresholds); hBand[s] = slopeBand(mean, thresholds);
      hFlow[s] = flowSpeed((heights[k] - heights[k + 1]) / step * 100, flat, flow);
    }
    if (j < nz - 1) {
      const mean = (grade[k] + grade[k + nx]) / 2;
      vSev[k] = slopeSeverity(mean, thresholds); vBand[k] = slopeBand(mean, thresholds);
      vFlow[k] = flowSpeed((heights[k] - heights[k + nx]) / step * 100, flat, flow);
    }
  }
  return { ...box, heights, grade, dirX, dirZ, hSev, hBand, hFlow, vSev, vBand, vFlow };
}

// Pack the segments into RGBA bytes for the shader: texel (i, j) of a texW-wide texture holds the segment
// from node (i, j) along +x (R severity × 85, G flow: 128 ± flow / maxSpeed × 127) and along +z (B, A).
// A missing segment (the last column / row) is flat with no flow. `out` is reused (≥ texW × rows × 4).
export function packSlopeGrid(grid, out, texW, maxSpeed = SLOPE_GRID.flow.maxSpeed) {
  const { nx, nz } = grid, sev = v => Math.round(Math.min(TOP, Math.max(0, v)) * 85), fl = v => Math.round(128 + Math.max(-1, Math.min(1, v / maxSpeed)) * 127);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const o = (j * texW + i) * 4, hs = j * (nx - 1) + i, vs = j * nx + i;
    out[o] = i < nx - 1 ? sev(grid.hSev[hs]) : 0; out[o + 1] = i < nx - 1 ? fl(grid.hFlow[hs]) : 128;
    out[o + 2] = j < nz - 1 ? sev(grid.vSev[vs]) : 0; out[o + 3] = j < nz - 1 ? fl(grid.vFlow[vs]) : 128;
  }
  return out;
}
