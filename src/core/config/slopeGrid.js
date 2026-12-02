// src/core/config/slopeGrid.js: The slope grid (a viewing aid).
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: no physics, swing or aim code reads these, so a change here never moves the shot baselines.

// SG1 (owner 2026-11-30, DESIGN "Slope grid (SG1)"): the see-through slope grid, a viewing aid only (no physics).
// The size, spacing, margin, thresholds, flow and palette are TUNABLES (SLOPE_GRID_*, ?tune=); the fixed parts are here.
//   snapSteps: the grid's centre snaps to this many grid steps (it moves with the aim in jumps, never every frame);
//   rebuildMs: and at most once per this many ms while the aim moves; maxCells: cells per side at most (a long putt);
//   lift: m above heightAt (plus a polygon offset); ballClear / cupClear: [from, to] m, the lines are gone within
//   `from` of the ball / cup and full beyond `to` (never hides them); edge: m over which the grid fades at its border;
//   lodPx: [gone, full] px between two lines on screen: far away the lines fade out instead of turning to noise;
//   flow: { spacing m between two pulses along a line, dash = a pulse's length (share of the spacing), maxSpeed m/s,
//   white = the pulses' strength }; renderOrder: after the sky, before the aim marks, rings and the ball (drawn on top).
// SLOPE_GRID_COLORS: the palettes, flat → gentle → moderate → steep (TUNE.SLOPE_GRID_PALETTE picks one). Each steps up
// in warmth AND changes lightness, so the bands also read without hue (colour-blind players) and on every grass.
export const SLOPE_GRID = Object.freeze({
  snapSteps: 1, rebuildMs: 120, maxCells: 64, lift: 0.05,
  ballClear: Object.freeze([0.25, 0.6]), cupClear: Object.freeze([0.3, 0.7]), edge: 1.5,
  lodPx: Object.freeze([4, 9]),
  flow: Object.freeze({ spacing: 2, dash: 0.22, maxSpeed: 3, white: 0.9 }),
  renderOrder: -0.2,
});
// SLOPE_GRID_HEIGHT_COLORS: the colour ramp of the height modes (TUNE.SLOPE_GRID_COLOR_MODE 1 and 2): low → middle → high.
// Mode 1 (height vs the ball / landing marker): below = dark blue, the same height = light grey, above = orange (blue vs
// orange stays apart in red-green colour blindness, and the ends differ in lightness: L* ≈ 38 / 85 / 68). Mode 2 (lowest →
// highest node of the grid) uses the same ramp, the middle at half way.
export const SLOPE_GRID_HEIGHT_COLORS = Object.freeze(['#1d4fc4', '#d8d8d8', '#ff8c1a']);
export const SLOPE_GRID_COLORS = Object.freeze([
  // 0 "cool → warm": ice → sky blue → orange → raspberry (L* ≈ 96 → 76 → 70 → 47; blue vs orange keeps its contrast with red-green colour blindness; orange, not amber, so it is not the yellow aim dots)
  Object.freeze({ name: 'cool-warm', colors: Object.freeze(['#eaf6ff', '#6cc4ff', '#ff8c1a', '#d6145a']) }),
  // 1 "heat": white → yellow → orange → red (lightness falls steadily: L* ≈ 100 → 93 → 72 → 52)
  Object.freeze({ name: 'heat', colors: Object.freeze(['#ffffff', '#fff06a', '#ff9a2e', '#e8271c']) }),
  // 2 "mono": white → light grey → dark grey → near black (lightness only)
  Object.freeze({ name: 'mono', colors: Object.freeze(['#ffffff', '#c8c8c8', '#6e6e6e', '#141414']) }),
]);
