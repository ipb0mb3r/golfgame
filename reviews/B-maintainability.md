# Gate B: maintainability review (main at 1dae851)

Scope skimmed: AGENTS.md, DESIGN/TASKS (size only), config.js, session.js, main.js, scene.js, mtn-course.js, tools/sketch, baseline test files, HANDBOOK. No browser. Core/game separation is clean: `src/core` has no Three.js or DOM (only comments mention them) and no `Math.random`. Good.

## Findings

**M1 (High) `src/game/session.js:42-555`: `createHoleSession` is one ~510-line function.**
Scene, HUD bindings, timers, camera, slope grid, flyover, rival and round wiring share one closure, with a 20-key options bag in the signature. A change to one feature (flyover, layup, slopes) touches shared locals, so it can break the others.
Fix: split by concern into factories that take `play` and a small ctx (HUD bindings, timers, camera rig, shot flow). Keep the options as one documented ctx object.

**M2 (High) `docs/DESIGN.md` (170 KB), `docs/TASKS.md` (100 KB); 9 DESIGN lines over 1,500 chars (e.g. line 534, the water spec).**
Agents must "read DESIGN first", but it is a changelog mixed with the spec: history, owner quotes and PR numbers sit inside rules. This costs tokens, hides the current rule and invites contradictions between old and new paragraphs.
Fix: add a short "current rules" digest per section; move history and quotes to `docs/history/`; break long paragraphs into bullets.

**M3 (High) `src/core/config.js` (763 lines, 83 exports) and `src/core/play.js` (598).**
config.js mixes physics, camera, HUD thresholds, game timing (ms), sky/backdrop look, water look and the TUNABLES table. Art constants sit beside feel constants, so an art edit can quietly move baselines. `play.js` imports about 15 names from it.
Fix: split into `config/physics.js`, `look.js`, `ui.js`, `camera.js`, with `config.js` re-exporting for now. Mark which files can move baselines.

**M4 (Med) `tests/baseline-exceptions.js:6-22` plus `tests/fixtures/baseline-v2.json` / `baseline-v2.shots.js`.**
One intentional physics change needs edits in the exceptions file (v1 frozen), a v2 re-record, and often `terrain-heights.json` (`RECORD_TERRAIN=1`): three fixtures to keep in sync. Exceptions are keyed by shot number (`1:`, `5:`, `14:`), so inserting a shot silently shifts them (the name check only catches it afterwards).
Fix: key exceptions by shot name; have the record script print a diff; document the trio in one place (HANDBOOK or AGENTS).

**M5 (Med) `tools/sketch/app.js` (986 lines) and `sketch-core.js:8-9`.**
The tool reuses the engine (good), but imports `smoothClosed`, `blobR`, `pine` from `mtn-course.js` and `oak` from `mdw-course.js`, so moving those course-file helpers breaks the tool and no test would notice. `app.js` mixes UI, canvas drawing and file I/O, and builds HTML by string (line 639).
Fix: move the shared geometry helpers and `pine`/`oak` to one `src/holes/geom.js`; add a node test that imports `sketch-core.js`; split `app.js` into view / state / io.

**M6 (Med) `src/holes/mtn-course.js:205-639`: 640 lines, with `buildMtnHole` about 280 lines (227-507).**
Geometry helpers, hole builder, forest planting and intro cards live together, and Meadow wraps it (`mdw-course.js`). It is an engine kit under a "holes data" folder. The course designer role is told to write data only, but must understand this code.
Fix: move into `src/holes/kit/` (geometry, forest, intro), keep `makeMtnHole` as a thin composer, and give it a neutral name.

**M7 (Med) `src/game/scene.js:63-560` and `src/game/main.js`.**
`buildScene` calls many `add*` helpers that share long positional parameter lists (`scene, spots, t, heightAt, biome, look, toon, stakes`), so each new feature threads another argument through several helpers. `main.js` is flat functions over module variables; the app state (menu / playing / paused / round) is implicit.
Fix: pass one `ctx` object to the helpers. Write the app states as a small table in DESIGN (or a testable core module).

**M8 (Low) Duplicated helpers: `clamp`, `clamp01`.**
`src/core/vec.js:16` exports `clamp`; `views.js:12`, `trees.js:14` and `backdrop.js:10` define their own. Harmless now, but copies drift.
Fix: import from vec.js; add `clamp01` there.

**M9 (Low) Magic numbers outside config: `src/game/props.js:297` (golden angle `Math.PI * (3 - Math.sqrt(5))`), `tools/sketch/sketch-core.js:210` (`2.39996`, same constant again), plus inline look/layout numbers in `session.js`, `scene.js`, `props.js`.**
These are where an art tweak gets lost.
Fix: add `GOLDEN_ANGLE` to vec.js and use it in both places; move look numbers to config when next touched.

**M10 (Low) Docs drift: AGENTS.md "Current state" and DESIGN's architecture block (~line 629).**
"Current state" is a growing per-phase log (Phase 0 ... AP6a) that every agent must read: history, not state. The architecture block lists `main.js` and `session.js` but not the newer `src/game/` modules (`ballRoll.js`, `cows.js`, `eventProps.js`, `fences.js`, `slopeGrid.js`, `smallProps.js`, `bigProps.js`, `coursePainter.js`), so a new agent cannot tell where a feature lives.
Fix: replace "Current state" with a 10-line module map (file -> responsibility) and keep the history in TASKS.

## Top 3 recommendations
1. Split `createHoleSession` (M1) and pass a ctx object to the scene helpers (M7): this is where one feature most often breaks another.
2. Trim DESIGN.md and AGENTS.md into a short current-rules digest plus a module map, and move history out (M2, M10): fewer tokens, fewer contradictions.
3. Break up `config.js` by concern (feel vs look vs UI) and key baseline exceptions by name (M3, M4), so art edits cannot move physics baselines and shot-list edits cannot shift exceptions.

— Agent: reviewer-maintainability
