# QA report: dev/L4-quality-ladder (PR #216)

- SHA tested: bbf5967be2bd93002eb996e5e7a92e987d40a142 (matches the expected head)
- Environment: headless Chromium (Playwright, software GL) via a local route server, node 22; main compared from an origin/main worktree. Phone-portrait 390x844 for items 2-5, 1920x1080 for item 6.
- Level: LIGHT (+ menu-check once). Time spent: about 40 min (menu-check alone 8.5 min).
- Method: `?seed=7`, fixed 1/60 s frame time, wind 0, 3 seeded `testHit` shots (power/accuracy 1/0, 0.6/0, 0.9/0.05), real rendering for the draw/triangle read, then rendering off for the shots.

## Results
| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test`: 982 pass / 0 fail. `baseline.mjs check`: all 19 match | PASS |
| 2 | Rung 0 = main (mdw-01, mdw-09, mdw-12; main vs PR Auto vs PR `?quality=0`) | PASS |
| 3 | Rungs 0..3 on mdw-09 | PASS |
| 4 | Settings > Graphics, `?quality=` override, unknown value | PASS |
| 5 | fps net | PASS (it triggered by itself, details below) |
| 6 | Real-keyboard play, 1920x1080 | PASS (1 hole: mdw-01) |
| 7 | `menu-check.mjs`: 518 / 518 passed (the known ?ai=easy mountain9 failure did not trigger) | PASS |

### 2. Rung 0 = main
Tee view draw calls / triangles are identical on main, PR Auto and PR `?quality=0`: mdw-01 39 / 199,522; mdw-09 32 / 295,486; mdw-12 34 / 253,400. Rest positions of the 3 shots are identical to 6 decimals in all three builds on all three holes (mdw-09: 30.849296,-251.808804 | 12.951987,-349.660593 | -120.273486,-402.337811). Obstacle count and an obstacle position hash also identical (81 / 104 / 131). Auto picked rung 0 on all three, estimate 200k / 297k / 255k.

### 3. Rungs on mdw-09
| Rung | draws | tees tris | obstacles | overlay / `quality()` | MSAA | canvas at DPR 3 (CSS 390) |
|---|---|---|---|---|---|---|
| 0 | 32 | 295,486 | 104 | "quality rung 0 High (0)" / 0 | on | 780 (DPR 2) |
| 1 | 32 | 276,104 | 104 | rung 1 "Tall trees thinned" | on | not measured |
| 2 | 32 | 246,798 | 104 | rung 2 Medium | on | not measured |
| 3 | 32 | 230,978 | 104 | rung 3 Low | off | 585 (DPR 1.5) |

Triangles fall at every rung. The obstacle hash (kind, x, z, radius) is identical on all 4 rungs. The seeded shot rest positions are identical across all 4 rungs. No console or page errors on any run.

### 4. Settings
Four options (Auto / High / Medium / Low) each saved to localStorage and were still selected after a reload. The note reads "Auto lowers the detail only on holes that need it. Medium and Low run faster on older phones. Low turns edge smoothing off after a reload." With Low saved, `?quality=1` gave rung 1 and no parameter gave rung 3. `?quality=foo` shows the notice "There is no quality "foo" (auto, 0, 1, 2 or 3), so the Graphics setting is used." and the game starts (intro state, no errors).

### 5. fps net
Software GL runs at about 4.5 fps, so the net triggered by itself. Auto, mdw-09: rung 0 for the whole first hole (sampled every 2 s, `netFloor` went 0 to 1 after about 5 s but the hole's rung stayed 0), then `loadHole('mdw-12')` started at rung 1 (floor 1, est 235k). With `?tune=FPS_NET:0` the next hole stayed at rung 0, floor 0. With `?quality=2` (exact) the net did not act (rung 2, floor 0). Never changed mid-hole. The next hole was started with `__golf.loadHole`, not through the result card (same code path for the floor, not the round flow).
Note: `?quality=high` is not a valid value (only auto|0|1|2|3), so it behaves as an unknown value (notice, setting used). This matches the PR text.

### 6. Keyboard play
mdw-01 at 1920x1080, Auto, Space-only swings: 6 strokes, holed, no console or page errors, rung 0.

## Bugs
None found.

## Feel notes for the game designer
1. Auto never leaves rung 0 on a normal phone budget today, so by default the game looks exactly as before. The ladder only matters on a slow device or when you pick Medium / Low.
2. The cost of each step is small and even: about 19k, 29k and 16k triangles saved on mdw-09 (6%, then 10%, then 6%), so rung 1 to 3 together save about 22%. I took no screenshots of the rungs (owner asked for screenshots only for bugs), so I did not judge how the thinned trees look; use the 4 compare links in the PR.
3. The net stepping one rung down on the next hole is silent: the player is not told. In this run the switch was mdw-09 at rung 0 to the next hole at rung 1.
4. Draw calls are 32 at every rung, so a phone limited by draw calls gets no relief from the ladder (known, answered by the PM).
5. The note under Graphics is clear about the reload for Low, but a player switching to Low sees no change until the next hole (DPR, props) or a reload (edge smoothing).

## Unrelated / pre-existing
None seen.

NOT TESTED: rung look on a real phone; real DPR / fps on a phone; rungs 1 and 2 canvas size at DPR 3; fps net through the result-card round flow.

Verdict: **READY TO MERGE**

— Agent: qa
