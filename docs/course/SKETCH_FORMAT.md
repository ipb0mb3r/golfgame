# Sketch file format (CS1, version 2 since CS1b; CS1c and rocks added keys only)

What the course sketch tool (`tools/sketch/index.html`, served from the repo root or
https://ipb0mb3r.github.io/golfgame/tools/sketch/) exports with **Copy** or **Download .json**, and reads back
with **Import .json**. Logic and tests: `tools/sketch/sketch-core.js`, `tests/sketch.test.js`.

Same axes and units as the game: metres, x right, z toward the tee, holes play toward −z, tee at (0, 0).
Every point is `[x, z]`, the **raw points the owner placed** (snapped to 0.5 m), never the rounded curve.
Field names follow the hole kit (docs/course/HANDBOOK.md §2), so most fields paste straight into a hole file.

```js
{
  "format": "pocket-links-sketch", "version": 2,
  "hole": { "hole": "mdw-06", "name": "…", "par": 3, "biome": "meadow-day",   // where it came from; "biome" = the set picked in the tool (any real set)
            "ob": { "x0", "x1", "z0", "z1" }, "deepBand": { … } },            // copied from the hole file, not editable
  "tee": [0, 0],                    // spec.tee (the kit's convention is (0, 0); TEE_DRESS assumes it)
  "cup": [12, -188],                // spec.cup, or null
  "land": { "pts": [[x, z], …],     // land.pts (closed, Chaikin-rounded by the game)
            "open": [shape] },      // land.open (no trees)
  "fairwayShapes": [{ "pts": … }],  // fairwayShapes, as they are
  "green": shape | null,            // green
  "bunkers": [shape], "ponds": [shape], "deepRoughs": [shape],
  "rocks": [shape + "h"],           // rock outcrops (below); spec.rocks
  "markers": [{ "role", "piece", "x", "z", … }],                 // trees and props, by role (below)
  "scenery": { "fences": [{ "id": "railFence", "points": [[x, z], …] }] },  // scenery.fences (open polylines)
  "playLine": [[x, z], …],          // the play line's own points (tee and cup not repeated); spec.playLine
  "notes":  [{ "x", "z", "text" }],                    // height notes for the designer, not terrain
  "arrows": [{ "from": [x, z], "to": [x, z], "drop": 18 }]  // slope: from = high, to = low; drop (m) optional
}
```

**`markers`** (version 2; the owner draws them at their real footprint size so he can see if they fit):
`{ "role", "piece", "x", "z", … }`, `role` is one of `landmark`, `building`, `animals`, `tree`, `clump`, and `piece` is
a library piece id, or **`null` = "designer picks"**: the course designer chooses a piece of that role from the hole's
biome (`biome` above; the roles of a set's pieces: `tools/sketch/sketch-core.js` `PIECE_ROLE`, every other big prop is a landmark).
- `landmark`, `building`: `{ turn, scale }` as `scenery.bigProps` (a locked `piece` is its `id`).
- `animals` (a herd): `{ count, turn, scale }`: `count` animals around the spot (`x, z` = the centre). Opened holes give one marker per cow
  (`count` 1, with its `pose` / `pattern` kept).
- `tree`: `{ s }`, a single tree at size `s` (1 = the canopy radius of its piece, or of the biggest tree the set offers when `piece` is
  `null`): `oak(x, z, s)` in the Meadow kit.
- `clump`: `{ r }`, a clump of trees inside a circle of radius `r` m (the designer fills it).

**Version 1 files (CS1) are still read** by Import: `trees` become `tree` markers (same canopy size on the canvas) and
`scenery.bigProps` become markers locked to their piece. The tool writes version 2. The **reach rings are a view aid and
are not exported.**

**Limits (Gate B GB1).** A sketch file is treated as untrusted data. Import keeps only the `hole` fields above (`hole`,
`name`, `biome`: text up to 80 characters; `par`: a whole number 1–9; `ob`, `deepBand`: numbers), and caps: 400 shapes,
4000 points per shape, 2000 markers (a herd up to 200 animals), 400 notes (2000 characters each), 400 slope arrows.
Over a cap the extra is dropped and the toast says so; a point more than 5000 m from the tee, or a field of the wrong
type, refuses the file. A `blob` or marker field that is not plain numbers / short text is dropped. Every string is
shown as text, never as HTML (`SKETCH_LIMITS` in `tools/sketch/sketch-core.js`).

**`shape`** (green, bunkers, ponds, deep roughs, open views, rocks) = `{ "pts": [[x, z], …], "blob"?, "fit"?, "from"? }`:
- `blob`: the hole file's exact blob (`{ cx, cz, rx, rz, rot, wob, seed, blend, lobes, … }`) when the shape came
  from a real hole and was **not edited**: keep it as it is. `pts` are then points sampled on its edge.
- `fit`: when the owner drew or edited the outline, the blob that best matches it (`{ cx, cz, rx, rz, rot }`, an
  ellipse of the same area moments). The kit has no outline greens / bunkers / ponds, so start from `fit` and add
  lobes / `wob` / `blend` until the blob follows `pts`.
- `from: "strip"`: an approximate outline of a centre line in the hole file (a Mountain 9 `fairways` spine, the creek,
  a deep-rough strip). Fairways with `from` are listed in `fairwayShapes` too.

Not in a sketch (left in the hole file): heights (`base`, `hills`, `teePad`, green `contour`), paths,
`roughs`, boulders, `forest`, event props. The tool lists what it left out when it opens a hole.

## CS1c additions (no version bump: no existing key changed)

- **`hole.par`** (3, 4 or 5): the par the owner picked in the tool's Hole panel (a hole opened from the game starts with its own par). The tool
  warns when tee → cup (along the play line if there is one) is outside the length guide of docs/HOLE_GUIDELINES.md. Absent in older files.
- **The background picture is not in the file.** The owner may lay a picture (any PNG / JPG / WebP, loaded from his own computer, never uploaded) under
  the drawing for inspiration and trace shapes from it; the traced shapes are ordinary shapes in the file. The picture's placement lives only in
  the tool's autosave (`picture`: `{ name, w, h, x, z, scale (m per image pixel), rot (degrees), opacity, locked }`), never the image data.
  Other tool actions (resize, rotate, mirror) just change the points as if he had drawn them that way. A shape that was a hole file's exact `blob`
  becomes an outline (with `fit`) when it is rotated or mirrored; resized with "keep sizes" on, it keeps its `blob` and only moves.

## Rock outcrops (`rocks`, no version bump: a new key only)

- **`rocks`**: `[{ "pts", "blob"?, "fit"?, "h" }]`, one per rock outcrop (`spec.rocks`, rock surface raised by `h`). Same `shape` rules as above:
  a rock opened from a hole and not edited keeps its exact `blob` (`{ cx, cz, rx, rz, rot?, h }`, the hole file's entry, paste it back as it is);
  a drawn or edited one has `fit` (`{ cx, cz, rx, rz, rot }`): the hole file's entry is then `{ ...fit, h }`.
- **`h`** (m, how far it rises) is always on the rock, also when it is an outline. A newly drawn rock gets **1.2 m** (`ROCK_DEFAULT_H`);
  the owner changes it in the Selected panel. Import refuses an `h` that is not a number up to ±20 m back to 1.2 with a warning.
- The tool paints rocks in the biome palette's `rock` colour with a dark edge. It draws them as the game makes them: **the kit reads a
  rock as a plain ellipse (`ell()`, no turn), so `rot` is kept in the file but does not turn the rock** in the game or in the tool.
- An older file without `rocks` reads as before (no rocks).
