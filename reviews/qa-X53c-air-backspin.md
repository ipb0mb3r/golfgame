# QA: X53c air backspin (PR #178)

- SHA: bc1168f (`dev/X53c-air-backspin`), compared with main
- Environment: headless Chromium (Playwright), 390x844 phone portrait, software WebGL, wind 0. Mesh turn read from `window.__golf.ballQuat()` per frame (signed turn about the world x axis: + = backspin for a shot going -z, - = forward roll). No repo change.
- Level: LIGHT. About 15 min.

## MUST table

| # | Item | Result |
|---|---|---|
| 1 | No console/page errors on `h1-pin-chip` and `h1-pin-approach` with BALL_AIR_SPIN 0, 2, 4, 8 (8 runs), also h1-green and a Driver/wood tee shot | PASS |
| 2a | Backspin in air: positive (top toward player) from the first frame. Approach spin 8: +1.66 rad/frame at launch fading to 0.15, then -0.18, -0.34, -0.2, -0.11 after landing (forward roll), then 0 at rest. No flip: largest change at the switch is 0.15 to 0.34 rad/frame, smaller than the launch spin. Chip lands next to the pin with a short hop (no real roll): landing frames at spin 8 go 0.14, 0.18, 0.15 (no snap) but the mesh keeps turning backwards until it stops (never turns forward, see F1) | PASS (see F1) |
| 2b | Bigger with a wedge than a long club (spin 4, first-frame turn / sum over 60 frames): chip club 5: 1.06 / 19.96 rad; approach club 4: 0.87 / 19.2; tee shot club 2 (wood): 0.71 / 15.5 | PASS |
| 2c | BALL_AIR_SPIN 0: chip/approach/tee turn exactly 0 in the air and only turn after landing (same as X53) | PASS |
| 3 | Putt (`h1-green`, power 0.5) at spin 0/2/4/8: all roll forward from frame 1 (-0.74 to -0.98 rad/frame), sum over first 60 frames -39.2 / -40.1 / -39.1 / -39.8 rad, same stop (1.323, -150.394). No air spin | PASS |
| 4 | `node tools/baseline.mjs check`: all 19 shots match. Scripted shots stop at the same spot at spin 0/2/4/8 and match the X53 QA numbers from main: chip (4, -185.027), approach (4, -148.08), putt (1.323, -150.394) | PASS |
| 5 | `node tools/session-check.mjs`: ok | PASS |
| 6 | Reset: after a chip at spin 8, a new shot starts from rest (0 turn at aim); `place()` during flight goes to aim and the mesh turns 0 over the next 10 frames. Skip: `canSkip` was false during the flight, so the Skip button could not be triggered | PASS (new shot, drop/place); NOT TESTED (Skip) |

## Findings
- F1 (Low, feel): on a short chip that lands near the pin and barely rolls, the ball keeps turning backwards (tapering 0.17 to 0.07 rad/frame at spin 8) through the last hop until it stops, because it never gets a forward roll. Only noticeable at high spin.

No bugs. No screenshots (no visual bug; numbers come from the mesh).

## Feel notes for the game designer
- At 2 rev/s the backspin is mild (about 0.4 rad/frame at launch): easy to follow but subtle at phone size. At 4 it is clearly visible (about 1 rad/frame at launch) and I would keep it as the default. At 8 it is about 2 rad/frame at launch.
- High spin (8) shows the wagon-wheel effect for the first ~0.3 s (up to 2 rad per frame, more than a third of a turn): the stripe can look like it is slowing, jittering or going the wrong way. At 4 the worst frame is about 1 rad, mostly fine.
- The landing handover looks smooth by the numbers (no spike bigger than the launch spin). The wood spins visibly less than the wedge, as intended. Putts stay clean forward rolls.
- I measured turn rates, not how each setting looks by eye.

## Verdict
READY TO MERGE

— Agent: qa
