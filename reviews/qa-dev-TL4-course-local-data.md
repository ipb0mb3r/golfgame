# QA: dev/TL4-course-local-data (PR #240)

- SHA: 550e14a18fe3961a9be199582a27a39aa6b896e0 (compared with origin/main in a second worktree)
- Environment: headless Chromium (Playwright, swiftshader), local static servers, phone portrait 390x844 for game pages, 1280x800 for the sketch tool
- Level: LIGHT. Time: about 30 min wall clock (the full tests and menu-check are slow)

| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test` | PASS: 1070 / 1070 |
| 1 | `tools/baseline.mjs check` | PASS: all 19 shots match |
| 1 | `tools/session-check.mjs` | PASS (12 cycles, no growth) |
| 1 | `tools/menu-check.mjs` | PASS: all 556 checks |
| 2 | Practice data identical to main | PASS: 96 spot ids, same order, merged scenario JSON byte-identical, menu page text identical |
| 2 | Every `?scenario=<id>` loads | PASS: 96 / 96 load, 0 console errors. Hole id, ball position, lie, cup and scenario id equal to main for all 96 |
| 3 | Course menus identical | PASS: SETS and every HOLES entry (id, par, name, difficulty) identical to main. `?set=meadows` starts on mdw-01 and moves to mdw-02 |
| 4 | Seeded testHit, mdw-01 / mdw-09 / mtn-07 (3 shots each) | PASS: every rest position identical to main |
| 4 | Tee draw calls / triangles | PASS: perf-check on both trees gives identical rows (mdw-01 39 calls 200k tris, mdw-09 32 / 295k, mtn-07 26 / 270k). Geometry/texture/program counts identical |
| 5 | Sketch tool mdw-05 and mtn-07 | PASS: loads, no console errors |
| 6 | First load requests | PASS: 152 on main, 156 on the branch (+4 = the four new small `scenarios.js` files; the dev one is also listed but replaces nothing) |
| 7 | HANDBOOK §2 checklist | PASS: every named path exists (course.js, index.js, plan.js, scenarios.js, sets.js, tests, the three tools). "newest first = first on the menu" is stated (step 5) |
| - | Full play-through of every hole, desktop 1920x1080, fps | NOT TESTED (refactor; out of the PM's list) |

## Bugs
None found.

## Notes
1. Nothing the player sees changed: same spots, same order, same shots, same draw cost.
2. Not exercised: a real new course added by following the checklist (no course exists to try it on).
3. A scripted Meadows round was only driven from mdw-01 to mdw-02 (hole 1 holed by repeated putts from beside the cup).
4. Feel notes for the game designer: no change in feel is expected or seen. The spots start from the same lie and play the same.

Verdict: **READY TO MERGE**

— Agent: qa
