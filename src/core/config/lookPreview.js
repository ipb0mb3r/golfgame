// src/core/config/lookPreview.js: VA1, the look preview (course variety plan): five look changes the owner compares on
// his phone with ?tune=. Part of the tunables, split by concern (L2); src/core/config.js re-exports every file.
// Looks only and OFF by default: with no ?tune= the game draws exactly as before. Used by core/lookPreview.js.

// ?tune=LOOK:1..3 = everything on at once; the number picks the meadow's land colour (1 dark green as today, 2 light
// green, 3 yellow). A key named in the same link wins over the bundle (e.g. LOOK:3,TREE_GROVES:0). core/tune.js applies it.
const bundle = land => Object.freeze({ HORIZON_TURN: 1, TREE_GROVES: 1, TEE_OVAL: 1, VIGNETTE: 0.2, LAND_COLOR: land });
export const LOOK_BUNDLES = Object.freeze([null, bundle(0), bundle(1), bundle(2)]);

// HORIZON_TURN: the mountains / hills and the clouds are turned round the hole so that, seen along the tee's line, their front
// stands at this angle (rad, + = to the right of the line), per backdrop piece, by the hole's number (1 = the first entry, starting over
// at the end). hornPeaks' front is its big peak: hole 1 has it straight ahead. Neighbours are at least 0.3 apart (a phone in
// portrait sees about ±0.24). A backdrop not listed never turns (ocean: its sea has set sides).
export const HORIZON_AT = Object.freeze({
  hornPeaks: Object.freeze([0, 0.3, -0.45, -0.1, 0.42, -0.28, 0.6, -0.55, 0.15]),
  hazeHills: Object.freeze([0.35, -0.3, 0.1, 0.6, -0.15, -0.6, 0.25, -0.45, 0.5, -0.2, 0.4, -0.55, 0.15, 0.55, -0.35, 0.05, -0.5, 0.3]),
});

// LAND_COLOR: the ground beyond OB per biome set, by choice (0 = the set's own colour). Only the painted land and the far
// ground plane change; the palette stays, so the deep rough in play and the grass blades keep their colours.
export const LAND_COLOURS = Object.freeze({
  'meadow-day': Object.freeze([null, '#c4d874', '#faee60']),
});

// TREE_GROVES: the trees beyond OB in groups with openings (m). At most today's number of trees × share.
//   gap: the room between two groves [from, spread]; radius: a grove's half-length [from, spread] (small ones are more common);
//   narrow: its half-width as a share of that [from, spread]; room: m between trunks × the two trees' mean size; perTree: m² of
//   (half-length × half-width) per tree; size: from the middle to the edge, ± vary, never under min; giant: the odd big one in the
//   middle (chance, size [from, spread]); lone: the share of single trees; near: every possible grove within this many m of the
//   course is kept, of the farther ones only the share far; mix: the share of a grove's second kind of tree; overhang: m a canopy
//   may reach over the course's edge (as today's); canopyR = a size-1 canopy's radius; tries: the most places looked at
export const GROVES = Object.freeze({
  share: 0.95, gap: Object.freeze([10, 24]), radius: Object.freeze([9, 20]), narrow: Object.freeze([0.45, 0.45]), room: 4.4, perTree: 11,
  size: Object.freeze({ centre: 1.5, edge: 0.75, vary: 0.35, min: 0.5 }), giant: Object.freeze({ chance: 0.3, size: Object.freeze([1.9, 0.5]) }),
  lone: 0.12, loneSize: Object.freeze([0.6, 1.2]), far: 0.7, near: 30, mix: 0.2, overhang: 1.5, canopyR: 3, tries: 6000,
});

// TEE_OVAL: every hole's tee surface is a box of ±hx by ±hz m; the oval drawn is the largest one inside it
export const TEE_BOX = Object.freeze({ hx: 3.5, hz: 4 });
