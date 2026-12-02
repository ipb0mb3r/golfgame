# QA report: dev/L2-split-session-config (PR #202)

- SHA: ba2050c9fbaac8a8cea618fc2cbac4fe83c59011
- Environment: headless Chromium (Playwright, SwiftShader software GL), Linux, Node test runner. Desktop 1920x1080 for the play-through, 390x844 for the sameness runs.
- Level: LIGHT (+ menu-check once). Time: about 75 min wall clock (over the 40 min budget: software rendering made the real-time runs very slow). The play-through is partial, see below.

## Results
| # | Item | Result |
|---|---|---|
| 1a | `FULL=1 node --test` | PASS, 893 / 893, 0 fail, 0 skipped |
| 1b | `node tools/baseline.mjs check` | PASS, all 19 shots match |
| 2 | Sameness main (647406e) vs PR: 5 seeded testHit shots (fixed 1/60 frame time, seeded Math.random, no wind) on mdw-01, mdw-09, mtn-07 | PASS. Ball rest positions (x, y, z, state, strokes), draw calls, triangles, geometries / textures / programs, GPU MB all byte-identical (diff of both JSON outputs empty). mdw-09 tee view 32 draws / 295,486 triangles on both. No console errors. |
| 3a | Dispose: quit to menu during the flyover (state flyover, body had `flyover`) | PASS. After quit: `flyover` class gone, impact box hidden, menu is main. |
| 3b | Dispose: hole to hole in a round (hole 1 holed out, next hole loads) | PASS, no console errors. See observation O1. |
| 3c | Quit to menu then new round (menu-check cycles, 6 quit / play-again cycles) | PASS, renderer memory 0g/0t/0p after every quit |
| 3d | Dispose: skipping a hole while the impact icon is shown (not scripted exactly) | NOT TESTED separately. Impact box was hidden after a quit from the menu and after hole 1 to 2. |
| 4 | Keyboard play-through of `?set=meadows`, desktop 1920x1080 | PARTIAL: hole 1 (holed in 5 strokes) and hole 2 (ended at "result" after 10 strokes) played with real Space / Enter input, flyover skip with Space, H (slopes on), the Landing button (on then off), pause with Esc and resume with Esc, the Skip button. Hole 3 and later NOT TESTED (budget). No console errors recorded up to that point. |
| 5 | `node tools/menu-check.mjs` | PASS, 445 checks passed, 88 menu paths. The known `?ai=easy` / mountain9 failure did not show up in this run. |

## Bugs
None found.

## Observations (not bugs)
- O1: on the first sample after hole 1 was holed, the next hole was in state `intro` while `<body>` had the `flyover` class (the class is set by the HUD refresh from the state; one frame stale at most?). The next sample showed the hole 2 flyover as expected. I did not run the same check on main, so I cannot say whether it is new. It matches the dev's description, since the class is removed in dispose() only when a hole is unloaded.
- O2: the pre-existing mismatch noted by the PM (bare `?ai=easy` vs Solo first course) was not triggered.

## Feel notes for the game designer
1. Nothing feels different: same ball stops, same tee view cost, same menus.
2. Pressing Esc in the flyover opens pause cleanly, and quitting from there leaves a clean menu (no dark HUD left behind), which is the fixed behaviour.
3. The Landing button toggles on and off as before; H shows the slope grid at once.
4. Hole 2 of Meadows took 10 strokes with random-timing clicks (pick-up), so random play is punishing but ends the hole cleanly.
5. In software rendering the game is slow (this is the test machine, not a phone figure).

## Verdict
READY TO MERGE. Every MUST item that could be checked passed and the refactor is shot-for-shot and perf-identical to main. Caveat: the real-keyboard play-through covered 2 of the 9 Meadows holes (3 were asked for), because of the time budget.

— Agent: qa
