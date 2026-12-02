// src/core/config/trees.js: The gradient tree pieces.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks only: no physics, swing or aim code reads these, so a change here never moves the shot baselines (the palm collider rule is a validateHole check).

// AP7a: the gradient tree pieces (pineTree, spruceTree, palmTree; core/trees.js builds them, DESIGN §8b).
// Shapes are in UNIT spaces so an in-play tree fits its collider (obstacles.js): the trunk in the trunk
// cylinder's (radius 1, y 0 → 1), the canopy in the canopy ellipsoid's (radius 1 across, y −1 → 1).
// Gradient: a per-vertex weight 0 (bottom, leafLow) → 0.5 (the mid colour: pine / leafAlt / leaf, library slots) → 1 (top, leafTop); `dark` lowers the
// weight of each tier's droop tip and underside so the tiers read. scenery = the size of a scenery tree
// (offTrees, before its random 0.8–1.5 scale), in the obstacle format (m); lod = what a scenery tree draws
// with fewer sides, rings, tiers or lobes (there are hundreds; ~100–170 triangles each); far = the cheaper
// version beyond TREE_FAR.from (AP7b), merged over lod.
// tiers: [bottom y, top y, radius]. tierProfile: the tier's outline from its top pole, as [r × radius,
// depth × tier height]: the rounded shoulder (2 points), the skirt edge, the droop tip; then the underside
// pole at `underside` × height.
// A scenery tier's lighter outline (lod.tierProfile): one shoulder point, the skirt edge, the droop tip
const FAR_TIER = Object.freeze([[0.55, 0.2], [1, 0.8], [0.88, 1]]);
export const TREE_LOOK = Object.freeze({
  tierProfile: Object.freeze([[0.42, 0.1], [0.78, 0.38], [1, 0.84], [0.9, 1]]), underside: 0.62,
  // wobble: the skirt's radius waves by ± this fraction around the tier (3 lobes), so no tier is a perfect circle
  pineTree: Object.freeze({
    // AP7b (artist on #105, less "lollipop"): 4 fuller, overlapping tiers, the widest skirt on the
    // collider's floor (was 3 tiers, the lowest ending at −0.12)
    segs: 10, trunkSegs: 6, trunkTop: 0.7, dark: 0.16, wobble: 0.06,
    tiers: Object.freeze([[-1, -0.3, 1.04], [-0.6, 0.15, 0.88], [-0.2, 0.58, 0.68], [0.22, 1, 0.44]]),
    scenery: Object.freeze({ trunkR: 0.3, trunkH: 3, canopyR: 2.5, canopyH: 6.4 }), lod: Object.freeze({ segs: 5, trunkSegs: 3, tierProfile: FAR_TIER, tiers: Object.freeze([[-1, -0.12, 1.02], [-0.5, 0.45, 0.82], [0.05, 1, 0.56]]) }),
    far: Object.freeze({ tiers: Object.freeze([[-1, 0.05, 1], [-0.4, 1, 0.64]]) }),
  }),
  spruceTree: Object.freeze({
    segs: 9, trunkSegs: 6, trunkTop: 0.65, dark: 0.18, wobble: 0.07,
    tiers: Object.freeze([[-1, -0.38, 0.92], [-0.66, -0.02, 0.78], [-0.3, 0.34, 0.64], [0.06, 0.68, 0.5], [0.4, 1, 0.34]]),
    scenery: Object.freeze({ trunkR: 0.26, trunkH: 3.6, canopyR: 1.8, canopyH: 8.6 }), lod: Object.freeze({ segs: 5, trunkSegs: 3, tierProfile: FAR_TIER, tiers: Object.freeze([[-1, -0.2, 0.9], [-0.45, 0.4, 0.66], [0.15, 1, 0.4]]) }),
    far: Object.freeze({ tiers: Object.freeze([[-1, 0, 0.88], [-0.3, 1, 0.56]]) }),
  }),
  palmTree: Object.freeze({
    lean: 0.2, // rad: scenery palms lean more than the others (TREE_VARIETY.sceneryLean)
    trunkSegs: 6, rings: 8, trunkTop: 0.7, bend: 1.6, ringBulge: 0.12, // bend: the trunk's sideways bow (trunk radii)
    // AP7b, the owner-approved crown "C + a little B" (docs/art/palm/SPEC.md, every number from there):
    // fronds per layer: count, reach (× canopy radius), start / peak / end height, where the peak is (0..1
    // along), bend (the droop's power), curl (the outer part pulled in and down), width (× radius), droop
    // (how much lower the edges hang than the spine, × width), stations, turn (rad). tuft: a small round
    // lathe in the centre (radius, height, sides); cap: where the fronds meet. fit: the crown is scaled
    // across so its widest frond reaches this × the canopy radius (the collider's edge).
    fronds: Object.freeze([
      Object.freeze({ n: 4, reach: 0.78, y0: 0.14, peak: 0.75, tp: 0.5, end: 0.2, bend: 1, curl: 0.8, width: 0.33, droop: 0.55, steps: 5, turn: 0.6 }),
      Object.freeze({ n: 7, reach: 1, y0: 0.06, peak: 0.58, tp: 0.5, end: -0.25, bend: 1, curl: 0.9, width: 0.36, droop: 0.6, steps: 5, turn: 0.15 }),
    ]),
    tuft: Object.freeze({ r: 0.16, h: 0.32, segs: 6 }), cap: Object.freeze({ r: 0.13, segs: 6 }), fit: 0.95,
    // The palm collider rule (AP7b, no "hitting air"): a palm's canopy collider is wide and flat, its
    // half-height = aspect × its radius (spec 0.65); validateHole fails one taller than maxAspect × radius
    // (core/trees.js palmColliderError). The crown as built spans y −0.57 … +0.70 of the canopy space.
    collider: Object.freeze({ aspect: 0.65, maxAspect: 0.8 }),
    // scenery: the same flat proportion as in play (canopyH = 2 × 0.65 × canopyR)
    scenery: Object.freeze({ trunkR: 0.24, trunkH: 7.5, canopyR: 3.2, canopyH: 4.2 }),
    lod: Object.freeze({ trunkSegs: 4, rings: 4, frondSteps: 3, tuft: Object.freeze({ r: 0.16, h: 0.32, segs: 4 }), cap: Object.freeze({ r: 0.13, segs: 4 }) }),
    // far (AP7b): 3 + 5 fronds of 2 stations, a 3-sided trunk
    far: Object.freeze({
      trunkSegs: 3, rings: 2, frondSteps: 2, cap: Object.freeze({ r: 0.13, segs: 3 }),
      fronds: Object.freeze([
        Object.freeze({ n: 3, reach: 0.78, y0: 0.14, peak: 0.75, tp: 0.5, end: 0.2, bend: 1, curl: 0.8, width: 0.36, droop: 0.55, steps: 5, turn: 0.6 }),
        Object.freeze({ n: 5, reach: 1, y0: 0.06, peak: 0.58, tp: 0.5, end: -0.25, bend: 1, curl: 0.9, width: 0.4, droop: 0.6, steps: 5, turn: 0.15 }),
      ]),
    }),
  }),
  // Round canopy (the artist's round tree). AP7b (artist + QA on #105: less "lollipop", no egg in tall
  // colliders): the lobes are STACKED to fill the collider, never stretched. They are built round in
  // the collider's own proportions (`aspect` = the canopy collider's half-height / radius, so 1.25 on
  // the mountain holes, 1.5 on pl-01/02) and the number of layers grows with it: a ring of `base` lobes
  // sitting on the collider's floor (flat-ish bottoms), `mid` rings in between (one per `step` of
  // height, counted in canopy radii), a `top` dome touching its top. Lobes [n around, r (× canopy
  // radius), radial (how far out from the axis), segs, rows]; squat: a lobe's height above its centre
  // = r × squat (a bit wider than tall); flat: the lower half's height × this; turn: each ring's
  // rotation (rad) so the lobes of one ring sit over the gaps of the one below; jitter: each lobe of a
  // ring sits up to this much higher (canopy radii), so the rings never read as flat layers. A mid lobe's radius
  // follows the spacing of the rings (× midFill, within [midMin, its r]).
  // aspects: the collider proportions an in-play tree is built for (the nearest is used: one draw call
  // per proportion a hole uses, today one per hole); the default (tests, menus) is the mountain's.
  roundCanopy: Object.freeze({
    trunkSegs: 7, trunkTop: 0.75, flat: 0.7, dark: 0.12, squat: 1, aspect: 1.25,
    aspects: Object.freeze([0.9, 1.25, 1.5]),
    stack: Object.freeze({
      base: Object.freeze([3, 0.6, 0.42, 9, 5]), mid: Object.freeze([3, 0.6, 0.4, 7, 4]), top: Object.freeze([1, 0.76, 0, 11, 6]),
      step: 0.8, midFill: 0.85, midMin: 0.5, turn: 1.05, jitter: 0.08,
      // AP7b (artist on #110): at most maxRows rows (the base ring + the dome; no "tower of blobs"). In a
      // tall collider the lobes grow instead, the dome up to grow[1] and the base lobes up to grow[0]
      // (pulled in so lobe + radial ≤ reach), until the rows overlap by `overlap` (canopy radii); still
      // short (the 1.5 colliders), the dome may be up to domeTall × as tall as wide
      maxRows: 2, grow: Object.freeze([0.66, 1.02]), reach: 1.04, overlap: 0.2, domeTall: 1.12,
    }),
    // lod (AP7b, artist via PM: lighter scenery, ~100 triangles): 3 base lobes of 5 sides, a 6-sided dome
    scenery: Object.freeze({ trunkR: 0.32, trunkH: 5, canopyR: 3, canopyH: 6 }),
    lod: Object.freeze({ trunkSegs: 3, midRings: 0, stack: Object.freeze({
      base: Object.freeze([3, 0.6, 0.42, 5, 3]), mid: Object.freeze([0, 0, 0, 0, 0]), top: Object.freeze([1, 0.76, 0, 6, 4]),
      step: 0.8, midFill: 0, midMin: 0, turn: 0, jitter: 0.08, maxRows: 2, grow: Object.freeze([0.66, 1.02]), reach: 1.04, overlap: 0.2, domeTall: 1.12 }) }),
    far: Object.freeze({ stack: Object.freeze({ base: Object.freeze([2, 0.66, 0.36, 5, 3]), mid: Object.freeze([0, 0, 0, 0, 0]), top: Object.freeze([1, 0.8, 0, 6, 3]), step: 1, midFill: 0, midMin: 0, turn: 0, jitter: 0 }) }),
  }),
  // Birch (Alpine): a slim pale trunk (trunkAlt) with dark bark marks (`mark` bands [from, to] of its
  // height), a light airy canopy of small lobes with gaps (lift: the canopy weights are raised, lighter)
  birchTree: Object.freeze({
    trunkSegs: 4, trunkTop: 0.6, marks: Object.freeze([[0.14, 0.18], [0.36, 0.39], [0.56, 0.61], [0.78, 0.81]]),
    flat: 0.7, dark: 0.1, lift: 0.12,
    // AP7b (artist on #110): lower and a bit wider, 5 lobes in two rows (2 up, 3 low, gaps between), the
    // canopy starting at ~40–45 % of the tree's height (a mountain collider), the pale trunk seen below
    blobs: Object.freeze([[0.14, 0.42, 0.16, 0.5, 0.55, 8, 5], [0.54, -0.28, 0.04, 0.42, 0.46, 6, 5], [-0.3, -0.22, 0.46, 0.42, 0.46, 6, 5], [-0.24, 0.3, -0.24, 0.44, 0.5, 8, 5], [-0.3, -0.34, -0.46, 0.42, 0.46, 6, 5]]),
    scenery: Object.freeze({ trunkR: 0.16, trunkH: 4.5, canopyR: 2, canopyH: 5 }), lod: Object.freeze({ segScale: 0.6, rowsLess: 1, blobCount: 3, trunkSegs: 3, marks: Object.freeze([[0.3, 0.34], [0.62, 0.66]]) }),
    far: Object.freeze({ segScale: 0.6, rowsLess: 2, blobCount: 2, marks: Object.freeze([]) }),
  }),
});
// AP7a: per-copy variety of the gradient trees (looks only; their own seeded streams, never physics).
// In play: a random turn and a canopy lean up to canopyLean rad (inside its collider). Scenery: the
// spot's size × a width factor [from, spread], a turn, a lean up to sceneryLean rad (or the piece's `lean`).
// AP7b: the cheap far trees (DESIGN §8b "Gradient tree pieces"). A scenery tree standing more than `from` m
// outside the course's OB box (the stakes' box) is drawn with its piece's `far` version (TREE_LOOK[id].far,
// on top of its lod: 2 tiers / 3 lobes, ~60–110 triangles, the same size, colours and fog), so the forests
// keep their density within the 300k budget. Every gradient piece has one (the palm since AP7b).
export const TREE_FAR = Object.freeze({ from: 35 });
export const TREE_VARIETY = Object.freeze({ seed: 78, canopyLean: 0.06, sceneryLean: 0.07, width: Object.freeze([0.86, 0.28]) });
