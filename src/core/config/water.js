// src/core/config/water.js: The see-through water surface.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: no physics, swing or aim code reads these, so a change here never moves the shot baselines.

// X43c (owner on #133: "a little less prominent, more stylized: the bottom texture, and a transparent layer on the surface"): the web is fainter and thinner (WATER_LINES .35, WATER_WIDTH .45, WATER_LINE_PX 1.2, WATER_CELL 3.6) over a faint even sheen (WATER_TINT .05), option B of three.
// X43: the see-through water surface (DESIGN §8b "The water surface", core/water.js). Looks only.
//   step: m between the grid points the water is found on and drawn with; lift: m above the bed a wet point is drawn
//   at least; drop: m a body's flat level sits under its lowest shore point.
//   The soft edge (owner 2026-11-23: "it should blend better, even if the surface ends up a little bit on the rock"):
//   edge: [out, in] m: the surface fades from fully drawn `in` m inside the water's edge to nothing `out` m onto the
//   bank (smooth, per pixel, from each vertex's distance to the real edge); hug: m over the ground the mesh lies
//   where it reaches onto the bank (never under it, so the ground never cuts it); bisect: halvings of a grid step
//   that find the water's edge between a wet and a dry grid point (1 m / 2^4 ≈ 6 cm).
//   The caustic web (owner 2026-11-23: "something like a sunny swimming pool seen from above ... stylized and
//   see-through ... some kind of white see-through grid as the water surface"): thin, near-white wavy lines forming
//   irregular rounded cells (the distance to a Voronoi cell's border, in the shader, no texture), fully see-through
//   between them, so the painted bed reads. Two layers: the main web (WATER_CELL m cells) and a fainter, smaller one
//   that drifts past it; the cells' points wander slowly (× WATER_SPEED). The strength is WATER_LINES.
//   line: [sun share, width]: the lines' colour is the palette's `cloud` mixed this share toward `sun`; each line's
//   width as a share of the cell (close up), but never thinner than linePx pixels on screen (antialiased with fwidth
//   on the distance to the border, so a line is the same clean ~2 px at any distance and never breaks into flicker).
//   layer2: [scale, strength, drift m/s]: the second web's cell size (× WATER_CELL), strength (× the main web's) and drift.
//   wander: [amplitude, rad/s]: how far (share of a cell) and how fast each cell's point moves; warp: [amplitude,
//   frequency] a slow sine bend of the pattern (shares of a cell) so the lines are wavy, not straight; round: share of
//   a cell over which the borders blend (a smooth minimum), so the cells are rounded and the lines thicken where they meet.
//   Far water (owner on #131: "no web at all, just the blurred ground" from the tee): no fade by distance. Where a
//   web's cells get small on screen, a coarser web takes over instead: coarse: [scale, strength]: its cells are
//   × WATER_CELL (3.6 m → 12.6 m) and its lines × this strength. cellPx: [gone, full]: a web is fully drawn while
//   its cells are at least `full` px on screen (along the most squashed screen direction) and gone at `gone` px; the
//   main web hands over to the coarse one over the same range (the fainter drifting web goes with the main one).
//   dim: [strength, px]: lines whose cells are small on screen are this much weaker, back to full when the cells
//   are `px` px or more, so far water reads as a calm pattern, not a sparkle. The web is gone only in the fog.
//   ballClear: [from, to] m: the lines are gone within `from` m of the ball and full beyond `to` m (the ball is white).
//   renderOrder: drawn first among the see-through things (the aim marks, rings and the ball's shadow come after,
//   so they read on top); the ball is drawn after the water too (props.js).

export const WATER_LOOK = Object.freeze({
  step: 1, lift: 0.08, drop: 0.05,
  edge: Object.freeze([0.5, 0.9]), hug: 0.06, bisect: 4,
  line: Object.freeze([0.5, 0.035]),
  layer2: Object.freeze([0.62, 0.45, 0.12]),
  wander: Object.freeze([0.36, 0.35]), warp: Object.freeze([0.06, 4.5]), round: 0.12,
  coarse: Object.freeze([3.5, 0.8]), cellPx: Object.freeze([8, 20]), dim: Object.freeze([0.55, 60]),
  ballClear: Object.freeze([0.7, 1.5]),
  renderOrder: -0.2,
});
