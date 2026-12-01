# QA (LIGHT): AP7j turning windmill sails (PR #188, d9f809f)

Headless Chromium 390x844, `?hole=mdw-06&seed=7&tune=WINDMILL_TURN:<v>`. I hooked `InstancedMesh.setMatrixAt` in the page and recorded the sails' instance matrices for ~4 s per run.

| # | MUST | Result |
|---|---|---|
| 1 | No console errors with WINDMILL_TURN 9, 6, 14, 0 | PASS (no page or console errors in any of the 4 runs) |
| 2 | Sails turn smoothly about the hub only; tower / cap / gallery still; clockwise; one turn per WINDMILL_TURN s; 0 = still | PASS, with a caveat (below) |
| 3 | The two windmills are not in step | PASS (start angles 80.4 and 164.5 deg at turn 9; a constant 84 deg apart, each at its own angle) |
| 4 | Sails don't cut through the tower | PASS (geometry check, below) |
| 5 | perf-check mdw-06 / mdw-09 unchanged; session-check; baseline | PASS (see below) |

## Detail
- **2, about the hub:** over every frame, the hub translation column of both matrices drifted 0.0 m, the z-axis column did not change, and the scale stayed 1 (error 1e-15). Only the angle about the hub axis changed. Per-frame steps are even (2.0 deg at turn 9, 3.0 at 6, 1.3 at 14, the same frame to frame). The angle goes down, which is clockwise seen from the front.
- **2, only the sails part is touched:** the only mesh whose matrices were set after load was `big props: windmill sails`. The body (tower, cap, gallery) was never rewritten.
- **2, speed (caveat):** headless runs at about 4 fps, and the game's frame time is capped, so game time ran at 0.2x of the wall clock. Measured rates were 0.140 / 0.209 / 0.090 rad/s for 9 / 6 / 14 s, and 0.2 x (2 pi / turn) gives 0.140 / 0.209 / 0.090. So the angle is exactly 2 pi t / turn in game time. I did NOT time it at 60 fps on the real clock (NOT TESTED). The unit test in `tests/windmill.test.js` (7 pass) covers the formula.
- **2, WINDMILL_TURN 0:** both matrices were constant over 4 s (0.0 deg turned), and the windmills still had different start angles (94.5 and 179.0 deg).
- **4, clearance (geometry):** at hub height the tower reaches z = 1.85 m. The sail spars and boards start at z = 2.34 m, a 0.49 m gap at every angle. The hub cylinder (z 1.6 to 2.6, radius 0.4) sits 0.25 m inside the tower, as in the still piece, and it is round, so turning it shows nothing. The nearest gallery or base triangle in the sails' z slab is 8.5 m from the hub, and the sails reach about 6.9 m. No close-up frame was taken (NOT TESTED visually).
- **5:** `perf-check --hole mdw-06`: 37 draws, 154k tris. `--hole mdw-09`: 32 draws, 295k tris. Both are identical on main (run in a separate checkout). `session-check`: ok (12 cycles). `baseline check`: all 19 shots match.
- **Not tested (outside the Light list):** off-screen windmills holding their angle, and a visual look at the sails (no bug found, so no screenshots).

## Feel notes for the game designer
9 s a turn is calm: from the code, about 40 deg per second, so it reads as a slow, steady spin and not a fidget. I only saw it as numbers in the headless run, not on a phone. The two mills start 84 deg apart and keep that gap, so they never line up.

**Verdict: READY TO MERGE** (Light scope; the owner should judge the real speed on his phone).

— Agent: qa
