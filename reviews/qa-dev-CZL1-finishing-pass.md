# QA: PR #258 CZL1 cozy finishing pass (LIGHT)

- SHAs: tested c31c0aa (preset B default) fully; then 22f42bd (defaults = preset C, owner pick) re-checked: look, 4 holes, landscape, resize, cozy tests (7 pass).
- Environment: headless Chromium (Playwright), software GL, machine heavily loaded (load avg ~20). **fps means nothing here, not rated.** Node 22.
- Level LIGHT, about 45 min (over budget: the box was slow).

| # | Item | Result |
|---|---|---|
| 1a | `FULL=1 node --test` (c31c0aa) | PASS: 1156 pass, 2 fail = the known X20 alp-05 / alp-06 |
| 1b | `baseline.mjs check` | PASS: all 19 match |
| 1c | `session-check.mjs` | PASS: 12 load/dispose cycles, no growth, loaders ok |
| 1d | full `menu-check.mjs` | PASS: 641 checks, 137 paths, memory 0g/0t/0p after every quit, exit 0 |
| 2 | `COZY:0` vs main, tee view (seed 1, 390x844) | PASS: alp-01 world pixel-identical; mdw-01 differs only on the animated windmill (and the TUNED badge shifts HUD buttons). Draw calls equal (39 = 39) |
| 3 | Default look mdw-01, alp-01, mdw-05, mtn-07; portrait + landscape | PASS: sky stays blue, greens fresh, HUD / minimap not graded, top vignette lighter, no banding / black / flicker, ball and aim line clear. Checked on B and again on C |
| 3b | Resize 390x844 -> 844x390 | PASS: canvas 844x390 = CSS size, image sharp, pass still active |
| 4 | Each tunable at 0 and 1; presets A and C | PASS: all visibly / measurably change the image (GRADE, VIGNETTE, HAZE strong; BLOOM and SHADOW_BLOB subtle at the tee) |
| 5 | `?quality=0..3` | PASS: rung 0/1 full (43 draws), 2 no bloom (40), 3 grade only (vignette gone in pixel diff). No console errors |
| 5b | Settings -> Graphics change, fps net with forced low fps | NOT TESTED (no cheap hook; fps net code unchanged per PR) |
| 6 | GPU leak, `?set=meadows` h1 -> h2 -> h3 -> h1 again (via `loadHole`) | PASS: B 38/37/34 geom, 9 tex, flat on repeat; main 37/36/33, 6 tex. Constant offset (+1 geom, +3 tex, +3 programs), no growth. A true quit + restart is covered by menu-check (0 after each quit) |
| 7 | Sameness, 3 seeded shots each, mdw-01 + alp-01 | PASS: rest positions identical to main to 3 decimals |
| 8 | Painted shadows | PARTLY: soft shadows under scenery trees visible and not on the line of play. Minimap specks: still present on 22f42bd (the C commit only changed defaults). Bunker-lip and bush shadows not studied closely: NOT TESTED in detail |
| - | `?tune=FPS_NET` hook | NOT TESTED |

## Bugs
None found. Low: dark specks from scenery-tree shadows on the minimap outside OB (the PM said keep as Low if not a small change).

## Feel notes
1. B is a gentle change; on a phone the difference from main is mostly the darker edges and a warmer mid-tone. C (now default) is clearly visible and still reads as the same game.
2. C keeps the sky blue and the fairway fresh green; the warmth shows in the tree shadows and the far haze, which feels cozy.
3. alp-01 in C: snow peaks take a slight warm tint but stay readable, not yellow. Not too strong. The corners get dark on a phone but the HUD stays clean.
4. The glow is hard to notice at the tee; it will matter on bright flags and sand. Ball and aim line are never hidden.
5. Cost is untested on a real phone (+4 draws, +3 textures, ~+4 MB at DPR 1).

## Verdict: READY TO MERGE
(Full tests, session-check and menu-check ran on c31c0aa; 22f42bd only changes default values, docs and tests, re-checked visually.)

— Agent: qa
