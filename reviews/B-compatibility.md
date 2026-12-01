# Gate B review: Compatibility

Reviewer: Compatibility (independent agent). Reviewed `main` at `1dae851`, 2026-12-01. No code was changed.

## What I ran

| Check | Result |
|---|---|
| `node tools/baseline.mjs check --fps 30 / 60 / 144` | 19/19 shots match at all three; identical end positions (#19: -35.76/-346.74 vs -35.75/-346.69, 0.048 m) |
| Phone portrait, Playwright Chromium, touch, DPR 3: 320x568 and 390x844, `?hole=mdw-01` | Loads, no console errors, no horizontal scroll (scrollWidth = innerWidth) |
| First load (local server, uncompressed) | 112 requests, about 3.1 MB (about 109 JS modules; Three is 2.1 MB of that) |
| `WEBGL_lose_context.loseContext()` while playing | No message, no handler anywhere in `src/` (B3) |
| Gate A items | C1 (unpkg), C2 (silent start failure), C4 (quality tunes) fixed: Three is vendored, `index.html:348-400` shows plain start-up errors, `TUNE.DPR_CAP` / `ANTIALIAS` exist |

Safari, iOS Safari and Firefox were judged from the code (no WebKit/Gecko here). I found no WebGL2-only trap beyond what the start-up check already covers: the shaders use `dFdx`/`fwidth`/`uniform int` (fine in WebGL2), textures are RGBA8 `DataTexture` or 2D canvas only, there are no float or half-float targets, no `OffscreenCanvas`, no `structuredClone`, no extensions. I did not run `menu-check.mjs` or `perf-check.mjs` (per the brief).

## Findings

### B1 · Med · `index.html:632`, `src/game/main.js` (module graph): about 110 separate module requests on first load
**Problem.** The game is about 109 un-bundled JS files, fetched as a waterfall (each import is found only after its parent is parsed). 112 requests and 3.1 MB uncompressed locally; GitHub Pages gzips, so maybe 0.8 MB, but the round-trip count is the cost on slow 3G (about 6-8 dependency levels x 300-600 ms RTT) and it is what raw.githack choked on. The sets also import every hole file, so playing one hole loads them all.
**Why it matters.** The first impression for an outside playtester on a phone is a long empty intro card with no progress, and it gets worse with every biome, hole and prop file.
**Fix.** Add `<link rel="modulepreload">` for the top 20-30 modules (flattens the waterfall) and show "Loading..." on `#startBtn` until `window.__golfStarted`. Later: a one-file bundle for the Pages deploy only (keep the no-build dev flow).

### B2 · Med · `index.html:112-114`, `#clubPrev` / `#clubNext` / `#viewBtn` / `#slopeBtn`: small touch targets
**Problem.** Measured at 390x844: the club prev/next buttons are 25x32 px (23x32 at 320 wide); `#viewBtn` and `#slopeBtn` are `min-height: 32px`. Guidance is 44-48 px. The aim buttons (45x45) and SWING (79x45) are fine.
**Why it matters.** These are used mid-round with a thumb; a tap that misses falls through to the canvas and counts as a swing click (Gate A C7 is still open: `input.js` only checks `isSwingPress`).
**Fix.** Raise the hit area to 44 px (padding or a `::after`), and stop HUD-button taps reaching the swing.

### B3 · Med · `src/game/scene.js:29-33`, `src/game/main.js`: no WebGL context-loss handling or message
**Problem.** No `webglcontextlost` / `webglcontextrestored` listener. Three.js cancels the default and rebuilds its GL state on restore, so it usually recovers, but nothing tells the player in between, and the custom ShaderMaterials, `DataTexture`s and per-frame instanced props (cows, windmills) are untested after a restore. A forced loss in headless Chromium was silent.
**Why it matters.** Mobile Safari and Android Chrome drop the context when a tab is backgrounded or memory is tight (hole 2 has about 20 MB of canvas textures plus MSAA). A black screen with a working HUD is hard to report.
**Fix.** Listen for `webglcontextlost` and show a notice ("Graphics paused, reload if it does not come back"); do one manual `loseContext()` / `restoreContext()` test on a hole with water and the slope grid.

### B4 · Med · `src/game/coursePainter.js:29,83`, `src/holes/hole2.js:204`: large canvas-painted ground textures
**Problem.** The ground is painted into a 2D canvas of (map size x `res`). Hole 2 is about 3700 x 1400 px (about 20 MB RGBA, more with mipmaps) at `res: 6`. The long side is close to the 4096 `MAX_TEXTURE_SIZE` of older iPhones and low-end Android (WebGL2 only guarantees 2048). Over the limit three downsizes silently; iOS also caps total canvas memory.
**Why it matters.** Longer holes and more sets will hit this first on exactly the phones where memory is tight, with soft or missing ground and no error.
**Fix.** Clamp `res` in the painter so `max(W,H) <= min(4096, renderer.capabilities.maxTextureSize)`, and report the largest painted side in `perf-check`.

### B5 · Med · `src/core/swing.js`, `src/game/session.js:227`: meter reading may still depend on frame rate (Gate A C3)
**Problem.** `onSwingInput(at)` receives a click time, but I found no change in `swing.js` since Gate A; the meter value is still the last frame tick's (not re-measured). The baseline check does not touch the meter.
**Why it matters.** The owner's S25 runs at 120 Hz (fine steps) while a phone in power-saving mode runs 30 Hz (steps of 0.033 vs a +-0.05 perfect zone), so the same timing gives different accuracy and swing-feel tuning will bake in one device.
**Fix.** Advance the meter to `at` before reading it; add a `node --test` at dt 1/30 and 1/144.

### B6 · Low · `index.html:5`, `index.html:341`: viewport meta and `100vh`
**Problem.** `maximum-scale=1, user-scalable=no` blocks pinch zoom on Android (an accessibility complaint; iOS ignores it). Remaining `100vh` rules (Gate A C6) are not `dvh`-safe on iOS Safari with the toolbars showing; the JS minimap shrink (S22) mostly covers it.
**Fix.** Use `100dvh` with a `100vh` fallback and check one real iPhone in portrait with the URL bar visible.

### B7 · Low · `tools/sketch/app.js:940-945`, `tools/sketch/hole-load.js:13`: sketch tool environment
**Problem.** Desktop only (no touch handling), as intended. Under `/golfgame/tools/sketch/` all imports are relative (`../../src/...`) and fine. `navigator.clipboard` needs a secure context: fine on Pages and `localhost`, not on `http://<lan-ip>:8000` (it falls back to a toast and Download). Loading a hole imports rewritten source through a Blob URL, which a future CSP would block.
**Fix.** One line in the sketch header: "use localhost or the Pages URL".

### B8 · Low · `src/game/scene.js:31`: MSAA and DPR 2 by default, no auto step-down
**Problem.** Gate A added the levers, but the defaults stay `antialias: true` and DPR 2. A DPR 3 phone renders 4x CSS pixels with MSAA, the screen-space water shader and the transparent `fwidth` slope grid. `MAX_FRAME_DT` still slows the whole game below 20 fps.
**Fix.** If the average fps over the first 3 s is under 40, drop DPR to 1.5 and show it in the debug overlay; `?tune=` still wins.

### B9 · Low · `index.html:403-405`, `src/game/assets.js:14`: import maps need iOS 16.4+
**Problem.** The start-up check shows a plain message on older browsers. iOS 16.0-16.3 has WebGL2 but no import maps; the dynamic `import()` of the GLTF add-ons also goes through the map.
**Fix.** None for a prototype; keep the message and don't promise older iPhones.

### B10 · Low · `src/game/scene.js:103,713`: `getMaxAnisotropy()` on every ground texture
**Problem.** Anisotropy is the device maximum (often 16) on the large ground and detail textures, not tunable. On tile-based mobile GPUs that costs fill rate.
**Fix.** Clamp to 4 and add an `ANISO` entry to `?tune=` so it can be compared on the phone.

## Top 3 recommendations

1. Cut the first-load round trips (B1): `modulepreload` the main modules, show loading text on Tee off; consider a Pages-only bundle before sets grow.
2. Make touch safe and device-independent (B2, B5): 44 px targets that never leak a swing, and the meter read at the click time.
3. Guard the GPU limits of weak phones: clamp the painted ground to `maxTextureSize` (B4) and show a message on context loss (B3), then test once on a real iPhone.

— Agent: reviewer-compatibility
