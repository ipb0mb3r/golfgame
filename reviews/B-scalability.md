# Gate B: scalability review

Reviewer: reviewer-scalability. Main at 1dae851. Ran `node tools/perf-check.mjs --hole mdw-09` and `node tools/aim-cost.mjs` once each. The full `perf-check` run did not finish inside 2 minutes (see S2).

Measured: mdw-09 tee view 295k triangles, flyover peak 293k, 32 draw calls, 23.6 MB graphics memory (7.1 geometry + 16.5 textures), map 2104 px, 10.9 s per hole in headless. aim-cost: the worst cases are mtn-04 "shaped" (total mean 21.8 ms, p95 54 ms, max 117 ms; aimMarks alone p95 45 ms) and mtn-07 "centre" (max 44 ms, from aimMarks).

What already scales well: per-frame work in cows, windmills, big props and event props hoists its Matrix4, Vector3 and Quaternion out of the loop. The slope grid is bounded (at most 65 x 65 nodes, rebuilt at most every 120 ms). Holes build lazily (`lazy.js`). Sets are free-length playlists. The terrain mesh is LOD'd.

## Findings (most important first)

**S1 · High · `src/core/config.js:27` (PERF_BUDGET), `tools/perf-check.mjs`**
Problem: the triangle budget has no headroom. mdw-09 is at 295k of 300k and the artist's sets sit at 288-294k on mtn-07. The budget is enforced only offline, on a flyover of each hole, and nothing at run time reacts when a hole or set goes over. Each new biome piece, fence, prop or tree look must be hand-tuned to squeeze under.
Why it matters: Alpine and Island holes with more trees, water and props will not fit, and the owner's phone is the real limit. The budget will block content and not just warn.
Fix: add a run-time quality ladder driven by one number (a triangle cap per hole). When over, it first drops the far-tree density, then the small-prop `maxTris`, then the terrain `roughTol` and far step. Keep the ladder in `TERRAIN_LOD` and `SMALL_PROPS`, and have perf-check report which rung each hole needs.

**S2 · Med · `tools/perf-check.mjs`**
Problem: it takes about 11 s per hole in a headless browser, so 3 holes already exceeded 2 minutes. It is not a `node --test` test. At 18 holes x 4 courses (72+) a full run is over 12 minutes.
Why it matters: the budget gets checked rarely, so regressions land unnoticed. Meadows plus Mountain is 18 holes now.
Fix: add a core-only triangle estimate (terrainMesh and the tree and prop counts are all in core, no WebGL needed) that runs in `node --test` for every hole. Keep the browser run for `--course` / one hole and as a spot check.

**S3 · Med · `src/holes/sets.js:3-30`**
Problem: every hole file is a static import, and `HOLES` and the per-course arrays (`MTN`, `MDW`) are hand-listed. Each new course adds N import lines plus array edits. X12 makes the build lazy, but all modules still parse and load on the first page view (the 18 hole specs are about 1.2k lines now, and 72 holes would be about 5k).
Why it matters: it is a merge-conflict hotspot (parallel course PRs all edit one file) and a download cost that grows with every course (budget 8 MB per course).
Fix: one `src/holes/<course>/index.js` per course exporting `{ id, name, holes }`, and `sets.js` imports courses only. Longer term, `import()` a course when it is picked. The light meta for the menu can sit in the course index.

**S4 · Med · `src/holes/mtn-course.js` (639 lines; heightAt at ~393, surfaceAt at ~416)**
Problem: `makeMtnHole` is the shared hole builder for Meadows too and is named after one course. Every `heightAt` and `surfaceAt` call loops over all bunkers, ponds and rocks, plus the creek grid and the ellipse tests. `heightAt` has 171 call sites in core and game, and sits in the ball step, the 65 x 65 slope-grid sample, the terrain mesh, validate and the aim marks. aim-cost shows aimMarks of 45 ms p95 on the 101-obstacle mtn-04, already noticeable on a phone. Alpine (cliffs, snow) and Island (coast, sand) will add feature kinds and counts to these loops.
Why it matters: cost per call grows with features per hole, and the callers multiply it. A new surface or terrain feature means editing this one file's if-chains.
Fix: rename it to a neutral course kit. Give each feature a precomputed bounding box (the `blobBeyond` early-out already does this for blobs, so extend it to rocks and the creek). Where bulk sampling runs (slope grid, mesh), sample once into a cached height grid and reuse it. Add per-feature-kind plug-in functions, not more branches.

**S5 · Med · `src/core/ground.js:14` (KINDS, KIND_KEYS), `src/game/coursePainter.js:10` (SURFACE_KEYS), `src/core/biome.js:16`, `src/core/surfaces.js:15`**
Problem: a new surface (snow, ice, mud, wet sand) must be added by hand in at least surfaces, ground KINDS and KIND_KEYS, coursePainter SURFACE_KEYS, the biome palette key list and its readability rules, plus the minimap and `hud.js:320` (which special-cases `'deepRough'`). 11 src files mention `'fairway'`. Rain (Phase 5) also needs wetness in `getEffectiveSurface`.
Why it matters: each surface is a 6 to 8 file change where one omission shows up as a wrong colour (not as an error). Alpine and Island are both likely to want a new surface.
Fix: one surface registry (id, physics, ground kind, palette key, minimap rule) that all of these derive from, with a test that every `BASE_SURFACES` id appears in every derived table.

**S6 · Med · `src/core/ground.js` and `src/game/coursePainter.js` (course map, 4 px per m)**
Problem: the course map is 2104 px on the long side for a 526 m hole (mdw-09, 4 px per m). I found no cap or LOD on it, so the pixel count scales linearly with hole length and with area. The 512 px texture budget in PERF_BUDGET excludes it ("map (AP6)" is a separate column).
Why it matters: a 650 m par 5 or a wide island hole gives 2600 px and an area 50% bigger, and gets near the 4096 px canvas limit on older iOS devices. Memory is the 16.5 MB of textures in mdw-09 and grows with hole area.
Fix: add a `MAP_MAX_PX` clamp (lower px per m on very long holes, or tile the map in two halves) and put the map into PERF_BUDGET so perf-check flags it.

**S7 · Med · `src/biomes/index.js:3-22`, `src/biomes/library.js`**
Problem: the production page imports all 15 biome sets, including 10 dev/test sets, from a hand-edited list. `resolveBiome` runs `validateBiomeSet` and `normalizeBiomeSet` on every call, with no memo (called per hole load and in `checkHoleLooks`). The library is one 140-line file for every piece of every set.
Why it matters: each new set is a file plus two edits to `index.js`, and the dev sets ship to players. More sets means more startup validation work.
Fix: move the dev sets into a `dev-index.js` loaded only for `?biome=`. Memoise `resolveBiome` by id. Lazy-import real sets by hole biome id.

**S8 · Med · `tests/meadow.test.js:12`, `src/holes/scenarios.js` (321 lines), `tests/fixtures/baseline-v2.json` (2797 lines)**
Problem: per-hole facts are kept in side tables that grow per hole: a `PLAN` map of `[par, yards, ...]` in the meadow test, a single scenarios file keyed by hole, and a baseline fixture that is a hand-recorded list of shots per hole. All of them need edits for every new hole (and for every course).
Why it matters: 18-hole courses mean 18 PLAN rows and many scenario blocks per course. Fixture churn makes review diffs huge and conceals real changes.
Fix: put the plan numbers in the hole's own spec and have tests iterate over `SETS`. Move scenarios next to the course (`<course>/scenarios.js`, merged by `scenarios.js`). Record baselines per course so the diff stays local.

**S9 · Low · `src/holes/lazy.js:3-8`, `mtn-course.js:204` (MTN_HEAVY)**
Problem: the light / heavy field split is a hand-kept list. A new hole field is "not listed" and only throws when that hole is first built. `validateHole` plus `checkHoleLooks` also run on first play of a hole, which builds the whole hole.
Why it matters: a missing field is found only at play time on that hole (tests do build every hole, so CI catches it). More hole fields (weather, layups, event props) make the list a recurring edit.
Fix: derive `heavy` from the keys of the built hole minus `meta`, or have `makeMtnHole` own both lists in one place with a test that builds every hole. Keep the throw.

**S10 · Low · `src/core/config.js:360` (SLOPE_GRID), `src/game/slopeGrid.js:75`, layup aim (`play.defaultTarget`)**
Problem: the slope grid samples `heightAt` up to about 4.3k times per rebuild (65 x 65 plus the ring) on the main thread, every 120 ms while the box changes. The layup aim and `aimMarks` also scan the hole in steps with no shared height cache. Bounded today, but each cost is an independent copy of the sampling loop.
Why it matters: with S4's heavier `heightAt` on Alpine holes the rebuild is a visible hitch (aim-cost max is already 117 ms in the worst case, on a desktop CPU).
Fix: a shared small height-grid cache per hole (cell 1 m, bilinear, only for viewing aids, never physics), used by the slope grid, aim marks and layup scans.

## Top 3 recommendations

1. **Make the triangle budget cheap to check and able to react (S1, S2).** Add a core-only triangle estimate to `node --test` for every hole, and a run-time quality ladder (far trees, small props, terrain tolerance) so mdw-09 and the next Alpine / Island holes get headroom without hand-trimming art.
2. **Make a course a folder with its own index (S3, S8, S7).** One `index.js` per course exporting holes, plan numbers, scenarios and its biome id, and `sets.js` / `index.js` import courses only. Move dev biomes out of the production index. This removes the central edit hotspots before Alpine and Island start.
3. **One surface registry and a neutral, faster hole kit (S5, S4).** Derive ground kinds, painter keys, palette keys and minimap rules from one table, and rename `mtn-course.js` into a course kit with bounding-box early-outs, so rain, snow and the new feature types do not need edits in 8 places.

— Agent: reviewer-scalability
