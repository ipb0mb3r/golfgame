# AGENTS.md: start here

You are working on **Pocket Links**, a browser-based 3-click arcade golf game (in the style of Hot Shots Golf / Mario Golf), built with Three.js.

## Read before you work
1. `docs/DESIGN.md`: how the game must behave, and the architecture (§9 module map). **This is the source of truth.**
2. `docs/TASKS.md`: open tasks with IDs. Work only on the task IDs you were given. Done tasks: `docs/TASKS_DONE.md`.
3. `docs/AGENT_PROMPTS.md`: the roles and workflow. Check which role you are.
- History (who decided what, when, old values, PR numbers) is in `docs/HISTORY.md`. Read it only when you need the "why".

## Team roles
| Role | Who | Writes code? |
|---|---|---|
| Owner / Game designer | Alexis | No. Owns the game vision and feel, playtests before each merge, approves every merge to `main` |
| Project manager | Claude (PM thread) | No. Maintains `docs/`, plans tasks, writes prompts, reviews PRs against the plan |
| Engine developer | Dev agent | Yes. Works on `dev/*` branches |
| Course designer | Agent, one hole at a time, co-designs with the owner | Hole data only (`src/holes/`, scenarios, sets), never engine code. Works on `course/<hole-id>` branches |
| Artist | Agent, co-designs with the owner | No game code. Art style, palettes, biome kits: `docs/ART_STYLE.md`, `docs/art/`, `assets/`, and **biome set data files `src/biomes/<id>.js`**: a real set is registered in `src/biomes/index.js`, a dev / test set (`test-*`) in `src/biomes/dev-index.js` (its import + list entry). Not `src/biomes/library.js`, which is engine code. Every set must pass `validateBiomeSet`. Works on `art/<slug>` branches |
| UI designer | Agent, co-designs with the owner | No game code. Menus and HUD (function and look) as specs and clickable mock-ups: `docs/UI.md`, `docs/ui/`. The dev builds them. Works on `ui/<slug>` branches |
| QA / playtester | Independent agent, after each dev PR | No. Plays the PR build in a headless browser and writes a report in `reviews/` |
| Reviewers (Security, Scalability, Maintainability, Compatibility, Testing) | Independent agents | No. They write reports in `reviews/` |
| Tech lead | Independent agent, runs last | No. Writes a report in `reviews/` |

## Tech stack
- **Language:** plain JavaScript (ES modules). **No build step, no bundler, no framework.**
- **3D:** Three.js 0.187.0 (r187), committed in `vendor/three-0.187.0/` (`three.module.js`, which imports `three.core.js`), loaded through the import map in `index.html` (no CDN, works offline).
  - **Add-ons** from the same release in `vendor/three-0.187.0/addons/`, imported as `three/addons/...`: `loaders/GLTFLoader.js` (+ `utils/BufferGeometryUtils.js`, `utils/SkeletonUtils.js`) and `libs/meshopt_decoder.module.js` (used on first need by `src/game/assets.js`).
  - Never edit these files: an upgrade swaps the folder (steps in its README); `tests/vendor.test.js` checks every file's sha256.
  - The frame clock is `THREE.Timer` (Clock is deprecated since r183).
- **Hosting:** GitHub Pages serves the `main` branch root → https://ipb0mb3r.github.io/golfgame/
- **Tests:** Node's built-in test runner (`node --test`, Node 20+). No npm install is needed. Test files are `tests/*.test.js`. `node --test` is the fast run, `FULL=1 node --test` the full one (Commands).
- **Units:** meters and seconds internally. Yards are only for display (`M2Y = 1.09361`).
- **Axes:** x = right, y = up, z = toward the tee (holes play toward −z).

## Commands
| What | Command |
|---|---|
| Run locally | `python3 -m http.server 8000`, then open http://localhost:8000 (the main menu), `/?hole=pl-02` (one hole) or `/?set=test9` (a round). ES modules don't load from `file://` |
| Run tests, **fast** (while you work) | `node --test` from the repo root (every `tests/*.test.js`). About a minute: heavy sweeps check a fixed sample (`tests/helpers.js` `sampled`; skipped tests say "full suite only") |
| Run tests, **full** (before a PR / merge) | `FULL=1 node --test`: every sweep in full (a few minutes). **Dev PRs and QA run the full suite before a PR / a merge** |
| Check the old-pages baseline in a browser | `node tools/baseline.mjs check` (dev/QA only, needs Playwright, see Tools) |
| Re-record baseline v2 | `node tools/record-baseline-v2.mjs` (only for an intentional feel change, see coding rule 8; `--dry` shows what would move) |
| Check hole load/unload | `node tools/session-check.mjs` (dev/QA only, needs Playwright) |
| Check the menus (every path, pause, quit, play again) | `node tools/menu-check.mjs` (dev/QA only, needs Playwright) |
| Check every hole against the phone budget | `node tools/perf-check.mjs` (reports, exit 0; `--strict` exits 1 over budget; `--hole mtn-07`, `--breakdown`, `--estimate` = the measured triangles next to the node --test estimate; dev/QA only, needs Playwright) |
| Estimate every hole's triangles (plain Node) | `node tools/tri-estimate.mjs` (`--hole id`, `--parts`; `--write` refreshes `tests/fixtures/tri-estimate.json`, which keeps the fast `node --test` quick) |
| Study every real hole with a good-not-perfect player | `node tools/hole-study.mjs` (plain Node; `--hole id`, `--seeds N`, `--json`, `--write` refreshes `tests/fixtures/hole-study.json`; run it before a course PR) |
| The AI rivals' expected totals | `node tools/rival-study.mjs` (plain Node; Easy / Normal / Hard on meadows + mountain9) |
| Time one aim step per hole (JS only) | `node tools/aim-cost.mjs` (plain Node; `--hole mtn-09`, repeatable) |
| Check a biome set's readability | `node tools/biome-check.mjs [id]` (plain Node: ΔE / ΔL of every ART_STYLE §4.4 rule, per set) |

## What exists (short; details in DESIGN, history in `docs/HISTORY.md`)
- **The game:** `index.html` opens on the main menu (Solo, vs AI with 5 rivals, Practice, Settings, How to Play) and plays rounds of any length (never assume 9 holes). `hole2.html` only forwards old links to `index.html?hole=pl-02`.
- **Layers** (DESIGN §9 has the full module map): rules in `src/core/` (pure, tested in Node); holes as data in one folder per course under `src/holes/` (built with the course kit `src/holes/kit/`), sets and test spots in `src/holes/`; biome sets as data in `src/biomes/`; Three.js and the page in `src/game/`.
- **App and sessions:** `src/game/main.js` is the long-lived app; each hole is a disposable session (`src/game/session.js`). The hole flow is decided in core (`play.swing` / `play.next` / `play.proceed`).
- **Courses:** prototype holes pl-01..03, Mountain 9 (`mtn-01..09`), Buttercup Meadows (`mdw-01..18`, par 72, meadow-day; one folder per course in `src/holes/`). Test sets `prototype3`, `test9`.
- **Looks:** every hole names a biome set (`biome: '<id>'`, DESIGN §8b); real sets in `src/biomes/index.js`, dev / test sets in `src/biomes/dev-index.js`. Ground material, see-through water, gradient trees, sky / backdrops, small and big props, fences, event props, cows, model pieces with fallbacks.
- **Dev links** skip the menu: `?hole=`, `?scenario=`, `?set=`, `?ai=easy|normal|hard`, `?seed=`, `?tune=`, `?debug=1|perf`, `?quality=auto|0..3` (L4 graphics rung), `?sound=0` (sound off for the visit; doesn't skip the menu), `?biome=<id>` (e.g. `?hole=mtn-07&biome=test-big-props`; an unknown id is ignored with a notice).
- **Assets:** every file under `assets/` is listed in `assets/CREDITS.md`.
- **Baselines:** `tests/fixtures/baseline.json` (vs the old pages, frozen) and `baseline-v2.json` (vs the engine); v1 exceptions for intentional physics changes in `tests/baseline-exceptions.js` (coding rules 8, 9).
- **Not built yet:** rain (Phase 5), golfers, a lip-out sound and UI sounds (SND1 wired the owner's picks: 10 sound files, swing whoosh, putt tap, ambience loops per biome + water), saving a round in progress. Open work: `docs/TASKS.md`.

## Tools (dev and QA only, never part of the game)
- **`tools/baseline.mjs`** plays scripted shots in a headless Chromium through `window.__golf.testHit` and compares where each ball stops. `check` replays the `tests/fixtures/baseline.json` shots against today's `index.html` and prints a table (`--fps 30|60|144`, `--pages old|new`). The page clock is a fixed frame time, so results don't depend on machine speed.
- **Install Playwright** (once, outside the repo or with `--no-save`): `npm install --no-save playwright && npx playwright install chromium`. Three.js is already in the repo, so nothing else is needed (the cloud containers have Playwright and Chromium pre-installed).
- **The QA agent uses it** to check a PR build in a real browser. The game and `node --test` never need Playwright; keep it out of `package.json` dependencies and out of `src/`.
- **`tools/record-baseline-v2.mjs`** (plain Node) writes `tests/fixtures/baseline-v2.json` from the current engine. See coding rule 8. It first prints a table of every shot that moved, is new or was removed (paste it in the PR); `--dry` only prints, and nothing is written when nothing changed.
- **`tools/session-check.mjs`** (Playwright). Run it after any change to `src/game/`. It fails if:
  - loading and unloading holes in place grows `renderer.info.memory`, binds input twice or lets an old hole's timer fire;
  - the test models (`tests/fixtures/models/cube.glb`, `cube-meshopt.glb`) don't load through the import map, draw and free;
  - the asset loader (`?set=prototype3&biome=test-models`) doesn't show the loading bar, fetch the model once, hit the cache on hole 2, return memory to the menu's level after a quit, or show the notice and fallback for a missing (404) file; or a hole without models shows the bar.
- **`tools/make-test-glb.mjs`** (plain Node) writes those two test models (a 1 m cube made in code; the second has its index buffer Meshopt-compressed by hand).
- **`tools/tri-estimate.mjs`** (plain Node, GB8) prints each hole's triangle estimate (`src/core/triEstimate.js`, counting the same placement the game draws, `src/core/sceneLayout.js`) against `PERF_BUDGET`. `node --test` fails a hole over the budget. After changing a hole, its scenery or the engine, run `node tools/tri-estimate.mjs --write` so the fast run reads the cached result (a stale hole costs ~0.7 s to work out).
- **`tools/perf-check.mjs`** (Playwright) opens every hole fresh at 390x844 and prints a table against `PERF_BUDGET` (`src/core/config.js`, DESIGN §8b "Phone performance budget"): draw calls and triangles in the tee view and the flyover's peak, geometries, textures, estimated graphics memory, time until Tee off. Reports only (exit 0); `--strict` exits 1 over budget; `--breakdown` lists draw calls by kind (`window.__golf.perfBreakdown()`); `--biome <id>` measures every hole in a set. Headless fps and the painted course map are printed but not rated. The same numbers are in `window.__golf.perf()` and the debug overlay (green ok / red over).
- **`tools/biome-check.mjs`** (plain Node) prints every readability rule (ART_STYLE §4.4) for each biome set (or one: `node tools/biome-check.mjs meadow-day`): ΔE / ΔL, the minimum, pass / FAIL / waived. `node --test` fails a set that breaks a rule it doesn't waive by name.
- **`tools/aim-cost.mjs`** (plain Node) times the JS work of one aim step from the tee (the tree warning, the aim marks and the landing point, with a fresh aim each step as when ◀/▶ is held), for a centre and an off-centre impact, per hole: mean / p95 / max ms. A phone's CPU is about 2–4× slower. Rendering is not measured.

## Branch and PR rules
- `main` must always be playable, because GitHub Pages serves it. **Nobody pushes directly to `main`.**
- **Branches are short-lived.** One branch per task group, deleted automatically when its PR is merged. There are no long-lived branches except `main` (no permanent `dev` or `docs` branch). The PM keeps **at most one** open docs PR at a time, so docs PRs never conflict with each other.
- Branch names:
  - `dev/<task-ids>-<slug>` for the dev agent (e.g. `dev/F-engine-refactor`, `dev/W1-W4-rain`)
  - `docs/<slug>` for the PM
  - `course/<hole-id>` for the course designer (one hole per PR)
  - `art/<slug>` for the artist, `ui/<slug>` for the UI designer
  - `review/<gate>-<role>` for reviewers, `review/qa-<branch>` for QA (reports only)
- One PR per task group. In the same PR: tick the boxes in `docs/TASKS.md` and update `docs/DESIGN.md` if any behaviour changed.
- The PR description lists the task IDs, what changed, how to test it, and any open questions for the PM or owner.

## Coding rules
1. **`src/core/` must never import Three.js or touch the DOM.** It has to run in Node tests.
2. **No magic numbers in logic.** Tunables go in `src/core/config/` (the file for their concern; import them only through `src/core/config.js`), clubs in `clubs.js`, surfaces in `surfaces.js`, and hole layout in `src/holes/`.
3. **Deterministic physics:** fixed timestep, and randomness only through the seeded RNG (`src/core/rng.js`).
4. **Adding a hole = a file in its course folder (`src/holes/<course>/`) + one line in that folder's `index.js`**, its test spots in that folder's `scenarios.js` and its par / length / difficulty in its `plan.js`. A new course = a new folder (`course.js` naming its biome, holes, `index.js`, `scenarios.js`, `plan.js`) + one entry in `COURSES` (`src/holes/sets.js`), nothing else central (TL4; the generated files still change: `index.html` modulepreload, `tests/fixtures/tri-estimate.json`, `tests/fixtures/hole-study.json`). It must never require copying engine code; shared hole helpers live in the course kit `src/holes/kit/`.
5. Run all tests before and after your change (the full suite, `FULL=1 node --test`, before a PR). Don't open a PR with failing tests.
6. Stay within your task. List any unrelated problems you find at the end of the PR instead of fixing them.
7. If the code and `docs/DESIGN.md` disagree, ask in the PR. Don't silently change either one.
8. **Baselines.** `tests/fixtures/baseline.json` (old pages → engine, 0.5 m tolerance) is frozen. **v1 checks physics only** (flight, bounce, roll, slopes): it replays with the old swing mapping (`tee/fairway/green.sweetScale:1,CURVE_SHAPE:1` via the tune system), and **v2 checks swing feel**. `tests/fixtures/baseline-v2.json` is recorded from the engine itself and must replay within **0.01 m**. A v2 shot is **defined only in `tests/baseline-v2.shots.js`** (the test plays that definition) and the JSON gives only its recorded end, matched by shot **name**: a name on one side only fails loudly, so adding, renaming or changing a shot = edit `baseline-v2.shots.js` + re-record. A PR that intentionally changes the feel re-records v2 (`node tools/record-baseline-v2.mjs`) and explains in the PR description what changed and why. A PR that isn't meant to change the feel must pass v2 untouched.
9. **Changing physics on purpose** (Gate A T4). Physics means flight, bounce, roll, rest, cup or slopes. v1 is frozen and can't be re-recorded, so: (a) say in the PR which v1 shots move and why, (b) add the exception to `tests/baseline-exceptions.js` **per shot, keyed by the shot's unique name** (`'<scenario> #<stroke>'`, e.g. `'h1 hook #1'`; old entries keyed by shot number still work and are checked by name, `tests/baseline-lookup.js`), **with a comment** naming the task ID and the expected new result, never a wider tolerance for all shots, (c) re-record v2 and explain it, (d) the PM approves the exceptions in the PR review.

