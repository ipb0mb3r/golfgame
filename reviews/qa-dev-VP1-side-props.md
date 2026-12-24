# QA: PR #310, VP1 hay, stone walls and gate (dev/VP1-side-props)

## Verdict: READY TO MERGE

No bug found that this PR introduces. One older bug (B1, ball hidden behind the phone buttons) also happens on `origin/main`; it shows on two of this PR's test links.

- SHA tested: c02deac. Compared with origin/main 0136307.
- Environment: headless Chromium (software rendering), 390x844 and 844x390. No real phone.
- Level: LIGHT. About 20 minutes (over the 15 budget, with the extra B1 check).
- Full tests and baseline: run by the PM, not repeated.

| Item | Result | Notes |
|---|---|---|
| Real holes: nothing vanishes, aiming | PASS | Node sweep of all 36 course holes with the branch's own camera and hiding code: in-play ball spots within 18 m of each prop or fence segment, 48 aims each. Nothing is ever hidden. Also every aim from each tee |
| Real holes: flyover, landing view | PASS (computed) | Same sweep along each flyover path and over landing views from the tee: nothing hidden. Not watched in a browser |
| Real holes: during a shot | PASS (sample) | One 0.8 shot each on mdw-01, 02, 04, 16, alp-01, 06: 0 pieces hidden, no page errors |
| Test hole, portrait and landscape | PASS except B1 | Tee, sp-wall, sp-hay, sp-camera. The ball is clear on the tee and in sp-camera |
| Ball beside the wall, several aims | PASS | 8 placed spots. Wall or prop hidden when in the way, back when the aim turns away (checked: 1, 0, 1, 1 segment, 0) |
| Shots beside the wall | PASS with note N1 | 5 shots in different directions; all pieces back at the next aim |
| Floating, sunk, gaps, shadows | PASS (as seen) | Nothing wrong from the views above. Not inspected close up on a side slope |
| Alpine and Island palettes | PASS | Tee and sp-wall |
| Quality rungs 0 and 3, Reduce motion | PASS | No visible problem |
| Short round, hidden pieces return on the next hole | NOT TESTED | Holes were loaded one at a time |

## Bugs

### B1 (High, OLDER: also on main): on a phone the ball can be completely hidden behind the Landing / Slopes buttons

**Steps on origin/main, 390x844:**
1. Open `?hole=mdw-11` and start aiming.
2. Put the ball on the fairway at (-0.4, -171), aimed at the pin. In the console: `__golf.place(-0.4,-171); __golf.play.setAim(0)`. (This was placed with the test hook, not reached by a shot.)
3. Wait for the camera to stop.

**Expected:** the ball is in view. **Actual:** no ball at all; it is behind the Slopes button. Same on `?hole=mdw-03` at (9.8, -108.8).

On this branch: `?scenario=sp-hay` (ball hidden) and `?scenario=sp-wall` (only its top edge shows).

**What decides it: how the ground ahead compares with the ball.** Flat or rising ground 30 m ahead makes the camera look up, so the ball drops down the screen. The camera then stops it at 97% of the free area (`CAM.ballMax`, `src/core/config/camera.js`), which is y = 671 px on a 390x844 screen. The buttons cover y = 644 to 680, and Slopes covers the screen's centre, where the ball is.

| Spot | Ground 30 m ahead | Ball's screen y | Seen |
|---|---|---|---|
| tee of the test hole | -1.83 m | 617 | clear |
| sp-camera | -1.38 m | 628 | clear |
| sp-wall | -0.05 m | 659 | mostly covered |
| sp-wall, aim turned round | +0.20 m | 665 | hidden |
| sp-hay | +1.24 m | 671 | hidden |
| mdw-11 (main) | +1.82 m | 671 | hidden |
| mdw-03 (main) | +1.36 m | 671 | hidden |

Ruled out: the camera still moving (screens taken after 400 frames), aiming out of bounds (mdw-11 aims at the pin), and the new hiding rule (nothing was hidden in those views, and main does not have it). This PR does not touch the camera files.

Screenshots: `reviews/qa-screenshots/VP1-B1-main-mdw11-ball-hidden.png`, `VP1-B1-branch-sp-hay-ball-hidden.png`.

## Note (not filed as a bug)
- **N1:** on a shot from (-14, -140) toward the wall (aim straight at -z, power 0.6), one big prop was hidden for 3 frames in flight and then came back. Seen in the frame log only, not by eye; it may show as a brief blink.

## Feel notes for the game designer
1. The hay, the cart and the gate read well from the tee and give the hole a farm feel, in all three colour sets.
2. In landscape the props are very small from the tee; the wall reads mostly as a pale line.
3. When a piece of wall beside you is left out so you can see, it just looks like open field. Nothing looks broken.
4. The ball hiding behind the buttons (B1) is worth fixing soon: on flat or uphill fairways you cannot see what you are about to hit.

Viewport screenshots: `VP1-portrait-tee.png`, `VP1-landscape-tee.png`.

— Agent: qa
