// src/core/config/ground.js: The ground: painted course map, ground material and terrain mesh detail.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: no physics, swing or aim code reads these, so a change here never moves the shot baselines.

// AP6: the ground material (DESIGN §8b "The ground material"), after the artist's recipe docs/art/style-r2/paint.js.
// Looks only: the physics surfaces (surfaceAt) never change. Widths in m; amounts multiply the palette colour.
//   edge: the darker `edge` line drawn on the rough (or ob) side of the fairway, tee and fringe; lip: the darker
//   `lip` band just inside a bunker's edge; bank: the `bank` band on the land round water (not on green, tee, sand,
//   rock); deep: m from the shore at which water is full `waterDeep`.
//   sparkle: the water's ripple highlights ([threshold, share toward white], recipe).
//   shadow: a soft painted shadow under every tree in play: radius × canopyR, offset × canopyR away from the sun,
//   the colour = `shadow` mixed toward white by `light`, strength at the centre / at `mid` of the radius.
//   texture: the shared tiling greyscale detail texture (seeded, made in code): `size` px for `tile` m, speckle
//   cells per m, dab cells (m) and dab size (m), and the turn (rad) of its world mapping.
//   kinds: per drawn ground kind, the recipe's base multiplier (`base`), its soft large patches (`patch`: amount,
//   scale m), the fine speckle (`speck`) and brush dabs (`dab`) amounts.
// GB4 (Gate B compat B4, DESIGN §8b "Phone performance budget"): the painted course map is one canvas texture of
// (map size × paint.res) px. Its longer side never goes over min(maxSide, the GPU's MAX_TEXTURE_SIZE): over it, the
// px per m is lowered for that hole (core/ground.js paintRes). Every hole today fits, so none changes.
export const PAINT_LIMITS = Object.freeze({ maxSide: 4096 });

export const GROUND_LOOK = Object.freeze({
  seed: 66,
  edge: 0.6, lip: 0.5, bank: 1.4, deep: 6,
  sparkle: Object.freeze([[0.8, 0.45], [0.6, 0.15]]),
  shadow: Object.freeze({ radius: 1.15, offset: 0.55, light: 0.45, centre: 0.95, mid: 0.75, midAt: 0.7, stretch: 1.25, squash: 0.9,
    edge: 4 }), // X73: m inside the painted map's edge where the shadows fade out (ground.js restoreEdge)
  texture: Object.freeze({ size: 512, tile: 16, speck: 3, dabCell: 2, dabLen: 0.8, dabWid: 0.22, turn: 0.4 }),
  maskScale: 0.5,                 // the shader's surface mask: × the course map's resolution
  // the smooth edges (AP6 follow-up): a pixel where the surfaces change is sampled sub × sub times; a pixel
  // whose centre is less than `near` px from a band's outer line is blended too (a sample is ≤ 0.53 px away)
  aa: Object.freeze({ sub: 4, near: 0.75 }),
  kinds: Object.freeze({
    fairway:   Object.freeze({ base: 0.97, speck: 0.04, dab: 0.03 }),
    tee:       Object.freeze({ base: 0.97, speck: 0.04, dab: 0.03 }),
    fringe:    Object.freeze({ base: 0.98, speck: 0.04, dab: 0 }),
    edge:      Object.freeze({ base: 0.98, speck: 0.04, dab: 0 }),
    green:     Object.freeze({ base: 0.99, speck: 0.025, dab: 0 }),
    rough:     Object.freeze({ base: 0.9, patch: Object.freeze([0.1, 22]), speck: 0.05, dab: 0.05 }),
    // S24: deep rough, a denser grass than the rough: tighter patches, about twice the speckle and the dabs (≤ MASK_AMOUNT 0.1)
    deepRough: Object.freeze({ base: 0.92, patch: Object.freeze([0.12, 9]), speck: 0.09, dab: 0.1 }),
    ob:        Object.freeze({ base: 0.88, patch: Object.freeze([0.12, 28]), speck: 0.05, dab: 0.06 }),
    sand:      Object.freeze({ base: 0.98, patch: Object.freeze([0.02, 3]), speck: 0.05, dab: 0 }),
    lip:       Object.freeze({ base: 0.96, speck: 0.06, dab: 0 }),
    bank:      Object.freeze({ base: 0.96, speck: 0.06, dab: 0 }),
    rock:      Object.freeze({ base: 0.88, bands: Object.freeze([0.16, 2.4, 3]), speck: 0, dab: 0 }),
    water:     Object.freeze({ base: 1, speck: 0, dab: 0 }),
  }),
});

// AP1b: the terrain mesh's detail by distance (src/core/terrainMesh.js, DESIGN §5 "Terrain mesh").
// Looks only: the ball always uses heightAt.
export const TERRAIN_LOD = Object.freeze({
  tile: 8,          // m, the side of a tile in the fine area (each tile has one cell size)
  fineStep: 1,      // m, the cells in and around the play area (the green band keeps its own 0.5 m)
  steps: Object.freeze([8, 4, 2]), // m, the coarser cells tried away from the play area, coarsest first
  tol: 0.01,        // m, a coarser tile stays this close to heightAt on every 1 m point
  finerStep: 0.5,   // m, the cells of a steep tile (creek banks, bunker faces, rock edges)
  fineTol: 0.05,    // m, a play-area tile gets finerStep cells when 1 m cells miss heightAt by more than this
  roughTol: 0.12,   // m, the same for the other tiles (the ball is rarely there; the triangle budget)
  detailSurfaces: Object.freeze(['fairway', 'green', 'fringe', 'tee', 'sand']), // the play area (+ one tile of margin)
});
