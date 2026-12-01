# Gate B: security review (main at 1dae851)

Checked: vendor hash test (`node --test tests/vendor.test.js`: 6 pass), import map (only `./vendor/...`), URL params, localStorage, innerHTML sinks, sketch tool, assets/CREDITS, secrets grep (nothing found; no CI workflows). The game itself is in good shape. The risk is in the sketch tool and in what a future "load a user hole" feature would reuse.

## Findings

**S1 (Med) tools/sketch/app.js:622, 91, 647: imported JSON reaches innerHTML unescaped.**
`fromFile` copies `f.hole` into `sk.meta` (`{...f.hole}`, sketch-core.js:390). `meta.hole`, `meta.name`, `meta.par` and the keys of `meta.skipped` are written into `innerHTML` (app.js:622). The picture name (`Picture: ${sk.picture.name}`, from the local file name or from autosave via `cleanPicture`, which only does `String(p.name)`) goes into the legend row (app.js:91). A shared sketch file can run script on the tool's origin, which is the same origin as the game and its localStorage. Why it matters: sketch files are the planned way to share holes (CS2), so "open a stranger's file" is a real path. Fix: `textContent` or an `esc()` for every meta/picture string; whitelist and type-check `meta` fields (string length, `par` a number) in `fromFile`.

**S2 (Med) tools/sketch/hole-load.js:13, sketch-core.js:426: fetch, regex-rewrite, then `import()` of a Blob URL.**
The id is checked with `/^[a-z0-9-]+$/` and the base URL is the repo's own `src/holes/`, so today it only runs code with the same trust as the game. Weak points: the rewrite handles only static `from '...'` (side-effect `import './x.js'` or dynamic `import()` keep relative specifiers and break or resolve against a Blob URL); `holesUrl` comes from the page location. Why it matters: pointed at a user-supplied hole file (the natural CS2 step) this is arbitrary code execution by design. Fix: keep it dev-only and say so in the file header; user holes are data only (the sketch JSON, converted by a pure function), never evaluated.

**S3 (Med) future risk: no sketch schema or limits.**
`fromFile` checks format/version and `isPt` only. Numbers are not range-checked, point and marker counts are uncapped, and `blob`/`from` are copied through as-is (sketch-core.js:397). Why it matters: once a sketch feeds the physics, painter and slope grid, a huge or odd file can hang the tab or produce NaN. Fix: before CS2 add `validateSketch()` with caps (points, markers, coordinates within about 2 km), drop unknown keys, add a fuzz test.

**S4 (Low) src/game/hud.js:51, 53, 170: innerHTML with strings.**
`flash(text, sub)` and the intro card use innerHTML. Today every input is a code constant or a number; URL-param notices correctly use `textContent` (main.js:229). Why it matters: one future call with a hole name, rival name or user string becomes XSS. Fix: have `flash` build the `<small>` with DOM calls, or run both arguments through `esc`.

**S5 (Low) src/game/menus.js:16, roundUi.js:81: `esc` is defined or inlined separately and does not escape `'`.**
Safe now (double-quoted attributes only). Menu lists (`menuCourses`, `menuPracticeHoles`) are built from `sets`/`holes` data, which becomes user data with user holes. Fix: one shared `esc` that also escapes `'`, and a test that a hole name like `"><img onerror=x>` renders inert.

**S6 (Low) src/game/roundUi.js:109: personal best reader validates only `toPar`.**
`best.prev.strokes` is shown (via `textContent`, so safe) but may be missing or a string. Settings go through `parseSettings` in try/catch (fine). Self-only data, low impact. Fix: validate `strokes` as a finite integer in the reader, and never trust these values if online scores arrive.

**S7 (Low) src/game/main.js:36-84: URL params are sound, with one thing to watch.**
`?biome` uses `Object.hasOwn`; `?tune` is whitelisted, numeric and clamped; `?seed` is `Number()` then truncated; notices use `textContent`. Check that `resolveHole`/`resolveSet`/`resolveScenario` also use own-property lookups (`?hole=__proto__`, `?hole=constructor`) and add a test. Also: `?tune`, `?scenario`, `?biome` change the game, so for online scores a session using any of them must not be submitted.

**S8 (Low) assets/ and supply chain: fine, add a guard.**
Three.js is vendored, the import map has only local paths, every file's sha256 is checked (`tests/vendor.test.js`, passes). `assets/CREDITS.md` lists the only file (a generated test cube). Once real third-party art arrives, CREDITS can drift. Fix: a test that every file under `assets/` has a CREDITS row and the reverse.

**S9 (Low) index.html:403 and the start-up check: inline scripts block a strict CSP.**
The import map and the start-up check are inline, so `script-src 'self'` needs hashes. Fix: when hosting publicly, add a CSP meta with those hashes (it would also contain S1-type bugs on the game page).

**S10 (Low) tools/sketch/app.js:136, 978: sketch autosave shares the game's origin storage.**
`restoreSketch(JSON.parse(s))` is in try/catch (good), but combined with S1 a poisoned autosave persists the payload. Fixed by S1; also keep the storage key prefixed (`pocketlinks.sketch.v1`).

## Top 3 recommendations

1. Fix S1 now: escape or `textContent` every string from a sketch file or picture name in `tools/sketch/app.js`, and whitelist `meta` fields in `fromFile`.
2. Before CS2 (user holes in the game): a capped `validateSketch()` (S3), never evaluate user code (S2), one shared `esc` for all menu/HUD strings (S4, S5) with an "evil hole name" test.
3. Add guard tests: every `assets/` file has a CREDITS row, `?hole=__proto__` is inert, and a rule that tuned/scenario/biome sessions are never submitted as scores; plan a CSP with script hashes for the public host.

— Agent: reviewer-security
