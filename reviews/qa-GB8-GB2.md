# QA (LIGHT): PR #199 GB8 + GB2 + 🔍/▦ gap

- PR head SHA: a496b8f (`dev/GB8-GB2-tri-estimate-fast-tests`), main as of fetch. Headless Chromium (Playwright), Linux 4 cores. LIGHT, about 20 min.

| # | Item | Result |
|---|---|---|
| 1 | Placement unchanged (mdw-04, mtn-07, pl-02 island-day) | PASS, limited method (see note) |
| 2 | Triangles: perf-check --estimate mdw-09 and mtn-07; tri-estimate --parts | PASS |
| 3 | Tri test catches an over-budget hole | PASS |
| 4 | Fast `node --test`: 893 tests, 791 pass, 0 fail, 63 s. `FULL=1`: 893 pass, 0 fail, 162 s | PASS |
| 5 | HUD gap, taps, session-check, baseline, console | PASS |
| - | Full play-through of every hole, desktop 1920x1080 | NOT TESTED (not in the PM's list for this LIGHT run) |

## Details
1. `window.__golf` does not expose the scene or instance matrices (only `objectNames()`), so I used screenshot pairs, main vs PR, same hole, 390x844. Tee view (UI rows masked): the only differing pixels are the wind widget (random wind per load) and the power-meter "MAX!" text. Landing view (🔍): about 0.5 % of pixels differ (under 1200 px), all in a narrow centre column x 110-257 (the meter caption), none at tree/prop positions. No difference in tree, prop, fence or event-prop placement seen. I did not re-run the matrix dump; the dev's instance-matrix proof (8 holes, identical except the windmill clock) stands and nothing here contradicts it. The tee view on these holes is mostly sky, so the pixel check is weak.
2. mdw-09: tee measured 295486 / est 296284 (+0.27 %); flyover measured 293587 / est 297084 (+1.19 %; headless misses frames). mtn-07: 270496 / 270496 (0.00 %); flyover 269600 / 269780 (+0.07 %). Estimate never below measured. `tri-estimate --hole mdw-09 --parts` runs (terrain 153394, water 24872, sceneryTrees 63102, treesInPlay 35008, ...; margin 1.2 % / 1.0 %).
3. Temporarily set `PERF_BUDGET.triangles` 300000 to 250000 in src/core/config.js: `node --test tests/tri-estimate.test.js` failed 4 holes (mtn-07, mtn-09, mdw-05, mdw-09), each named. Reverted (`git status` clean).
4. See table. No failures; times match the PR description (61 s / 164 s).
5. Hole pl-02, touch taps. 320x568 and 390x844: 🔍 Landing x 12-104, ▦ Slopes x 118-199, same row (370-402 / 661-693): drawn gap 14 px, no overlap, no horizontal scroll (scrollWidth equals viewport). Tap on ▦ turned the slope grid on, view unchanged; tap on 🔍 set view to "landing", grid state unchanged: each tap hits the right button. `session-check`: ok. `baseline check`: all 19 shots match. Console/page errors: none on the 3 holes (main and PR) and none in the HUD runs.

## Bugs
None found.

## Feel notes for the game designer
- The 🔍 and ▦ buttons now read as two separate buttons; on the smallest phone (320 wide) they still sit comfortably on the left with room to spare.
- mdw-09 is a hair under the triangle limit (1 %). Adding any tree or prop there will now fail the tests, so the designer should drop something to add something.
- Nothing about how the holes look or play changed, which is the goal of this PR.

Verdict: **READY TO MERGE**

— Agent: qa
