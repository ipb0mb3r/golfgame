# Sketch file format (CS1)

What the course sketch tool (`tools/sketch/index.html`, served from the repo root or
https://ipb0mb3r.github.io/golfgame/tools/sketch/) exports with **Copy** or **Download .json**, and reads back
with **Import .json**. Logic and tests: `tools/sketch/sketch-core.js`, `tests/sketch.test.js`.

Same axes and units as the game: metres, x right, z toward the tee, holes play toward −z, tee at (0, 0).
Every point is `[x, z]`, the **raw points the owner placed** (snapped to 0.5 m), never the rounded curve.
Field names follow the hole kit (docs/course/HANDBOOK.md §2), so most fields paste straight into a hole file.

```js
{
  "format": "pocket-links-sketch", "version": 1,
  "hole": { "hole": "mdw-06", "name": "…", "par": 3, "biome": "meadow-day",   // where it came from (empty for a new sketch)
            "ob": { "x0", "x1", "z0", "z1" }, "deepBand": { … } },            // copied from the hole file, not editable
  "tee": [0, 0],                    // spec.tee (the kit's convention is (0, 0); TEE_DRESS assumes it)
  "cup": [12, -188],                // spec.cup, or null
  "land": { "pts": [[x, z], …],     // land.pts (closed, Chaikin-rounded by the game)
            "open": [shape] },      // land.open (no trees)
  "fairwayShapes": [{ "pts": … }],  // fairwayShapes, as they are
  "green": shape | null,            // green
  "bunkers": [shape], "ponds": [shape], "deepRoughs": [shape],
  "trees": [{ "x", "z", "s", "kind": "oak" | "pine" }],         // obstacles: oak(x, z, s) / pine(x, z, s)
  "scenery": { "bigProps": [{ "id", "x", "z", "turn", "scale", … }],  // scenery.bigProps, as they are
               "fences": [{ "id": "railFence", "points": [[x, z], …] }] },  // scenery.fences (open polylines)
  "playLine": [[x, z], …],          // the play line's own points (tee and cup not repeated); spec.playLine
  "notes":  [{ "x", "z", "text" }],                    // height notes for the designer, not terrain
  "arrows": [{ "from": [x, z], "to": [x, z], "drop": 18 }]  // slope: from = high, to = low; drop (m) optional
}
```

**`shape`** (green, bunkers, ponds, deep roughs, open views) = `{ "pts": [[x, z], …], "blob"?, "fit"?, "from"? }`:
- `blob`: the hole file's exact blob (`{ cx, cz, rx, rz, rot, wob, seed, blend, lobes, … }`) when the shape came
  from a real hole and was **not edited**: keep it as it is. `pts` are then points sampled on its edge.
- `fit`: when the owner drew or edited the outline, the blob that best matches it (`{ cx, cz, rx, rz, rot }`, an
  ellipse of the same area moments). The kit has no outline greens / bunkers / ponds, so start from `fit` and add
  lobes / `wob` / `blend` until the blob follows `pts`.
- `from: "strip"`: an approximate outline of a centre line in the hole file (a Mountain 9 `fairways` spine, the creek,
  a deep-rough strip). Fairways with `from` are listed in `fairwayShapes` too.

Not in a sketch (left in the hole file): heights (`base`, `hills`, `teePad`, green `contour`), rocks, paths,
`roughs`, boulders, `forest`, event props. The tool lists what it left out when it opens a hole.
