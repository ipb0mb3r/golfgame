# Gate B: Testing review

Reviewer: reviewer-testing · `main` @ `1dae851` · 2026-12-01. No code changed, browser not run.

## 1. Test run
`node --test`: **855 tests, 855 pass, 0 fail, 0 skipped, 5 min 0 s wall** (7.7 min CPU). At Gate A it was 133 tests / 0.8 s.
Per file (run alone): `flagpole.test.js` **145 s**, `meadow` 40 s, `shape-preview` 33 s, `rest` 27 s, `mtn` 15 s, `terrain-mesh` 14 s, `terrain-exact` 11 s, `fences` 11 s. Everything else is under 10 s.

## 2. Findings

**T1 · High · tests/flagpole.test.js:108-129** · One test ("the pole is not a tree") is about half of the suite's time. It loops over every hole and scenario, 2 impacts, 2 tune settings, every club, and builds a `createHolePlay` each time. Why it matters: 5 min means people skip the suite before a PR, and the cost grows with every hole added. Fix: sample (one tee per biome plus the scenarios that touch the pole); keep the full sweep behind an env flag.

**T2 · High · repo (no fast/slow split)** · Fix: move the heavy files (`flagpole`, `meadow`, `shape-preview`, `rest`, `terrain-mesh`, `terrain-exact`) to `tests/slow/` (or gate on `SLOW=1`). Plain `node --test` stays fast; run the slow set in CI and before a merge. Update the AGENTS.md command table.

**T3 · Med · src/core/play.js:69,531 + tests/flow.test.js:61,140** · Penalty on the last allowed stroke and `pickedUp` are tested, but only with one synthetic hole. Not covered: a penalty that pushes strokes past `maxStrokes` (clamp, `penalties` count), holing out on exactly the last stroke (holed vs pickedUp priority at play.js:531). Fix: 3 small cases on `testHole({ maxStrokes: 2 })`.

**T4 · Med · src/core/ball.js:194,217 + tests/ball.test.js** · No test pins "ball exactly on the cup edge" (`dist == CUP_R` does not drop, strict `<`) or the `CUP_R * CUP_FLY_IN` boundary, nor power exactly 0 and 1 through `play` (MIN_POWER clamp). Gate A flagged these (14 of 32 mutations survived). Fix: 4 one-line boundary asserts (cup edge ±1 mm, power 0 / 1 / 1.01).

**T5 · Med · src/core/validate.js:85-87 + tests/validate.test.js** · `layups` has behaviour tests (X63, including "lay-up behind the ball is ignored") but `validate.test.js` has no bad-data case for it (empty list, non-array, NaN point, off-map point). Fix: add those shapes next to the S18 default-aim cases.

**T6 · Med · tests/biome.test.js** · Optional keys are covered one by one (`propWood`, `light`, cow keys). No generic test "a set with only the required keys validates and every library piece resolves its slots with a fallback", so a new optional key or piece without a fallback is found only when an artist set breaks. Fix: build a minimal set and look up every library piece against it.

**T7 · Med · tests/mtn.test.js, tests/meadow.test.js** · The course tests encode designer intent as hard numbers (shot studies, "60 seeds, wind", per-hole par/length at meadow.test.js:15). They check real behaviour, but a normal retune of one hole breaks several asserts and needs an engine dev to fix. They are also why meadow takes 40 s. Fix: keep the par/length/validate table; make the shot studies tolerance bands with fewer seeds, and label them design tests.

**T8 · Low · tests/baseline-v2.shots.js + fixtures/baseline-v2.json** · The v2 pair is sound (deterministic, 0.01 m, one shot list shared by test and recorder, rename map documented). Gaps: every shot is on pl-01/pl-02, none on mtn/mdw (slopes, windmills) and none lands in a bunker on a slope beyond the one Gate A shot. v1 (0.5 m) is a subset of v2 per the Gate A probe; `baseline-v2.shots.js:9` still reads its fixture, so keep the data and retire `baseline.test.js` when convenient. Fix: add 3-4 v2 shots on mtn/mdw (slope roll, sloped bunker), re-record with a PR note.

**T9 · Low · missing edges from the brief** · Empty hole set / 0-hole round (only `getHole('nope')` fallback tested, core.test.js:91); ball landing in a bunker on a slope. Covered: steep slope at rest (rest.test.js:45), layup point behind the ball. Fix: one test each.

**T10 · Low · tests/core.test.js:105** · The purity guard (no Three.js, DOM or Math.random in `src/core`) is a regex over source: `Math['random']` or an import from `../game` would pass. `src/game/` flows are untested. Fix: also forbid `from '../game` and `three` imports.

## 3. Module table

| Module | Tests? | Q (1-5) | Missing cases |
|---|---|---|---|
| core/ball, swing, play, clubs, surfaces | yes (ball, swing, lie, flow, autopick, putt-cup, missed-clicks, rest, baselines) | 4 | cup edge, power 0/1, last-stroke penalty/hole (T3, T4) |
| core/aim + default-aim (layup, pickup cap) | yes (aim, aim-hazard, default-aim, pin-mark) | 4 | bad `layups` data (T5) |
| core/validate, biome, library, backdrop | yes (validate, biome, backdrop) | 4 | minimal set, no optional keys (T6) |
| core/ground, shape, slopeGrid, terrain, terrainMesh | yes (5 files) | 4 | slow meshes (T2) |
| core/round, rivals, menu, views | yes | 4 | empty set, 0-hole round (T9) |
| core/windmills, cows, fences, trees, props | yes | 4 | none notable |
| core/tune, config, rng, scoring, vec | yes | 4 | scoring extremes (albatross, 0 strokes) |
| holes/hole1-3, dev-* | yes (core, ball, baselines, flagpole) | 3 | sloped bunker landing |
| holes/mtn-course + mtn-01..09 | yes (mtn.test) | 4 | hard-coded design numbers (T7) |
| holes/mdw-course + mdw-01..09 | yes (meadow.test) | 4 | same (T7); slow |
| holes/scenarios, sets | yes (scenarios, validate) | 5 | none |
| biomes/* | yes (biome.test) | 4 | optional keys, generic (T6) |
| tools/sketch DOM-free (sketch-core, trace) | yes (sketch, sketch-cs1c) | 4 | not reviewed in depth |

Data-copying tests: X60 fixed the biome ones (they now check rules: CIE76, readability, library lookups). What is left is by design: the meadow par/length table and the baseline JSON.

## Top 3 recommendations
1. Cut `flagpole.test.js` from 145 s by sampling, and split slow files into `tests/slow/` (T1, T2): fast suite in the tens of seconds.
2. Add the Gate A boundary tests that are still missing: cup edge, power 0/1, last-stroke penalty/hole (T3, T4).
3. Add a minimal-biome-set test and `layups` validate cases (T5, T6) before more artists and designers add data; add mtn/mdw shots to baseline v2 (T8).

— Agent: reviewer-testing
