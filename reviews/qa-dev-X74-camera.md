# QA: PR #334, X74 the camera goes over tall rocks (LIGHT)

**Verdict: READY TO MERGE.** The camera stayed out of every rock and crown while following the ball. The points below are small or about feel. B1 is the one I would ask the owner to judge on his phone.

- SHA: `07c5353` (compared with `origin/main`)
- Environment: headless Chromium, frame clock fixed at 1/30 s, one picture every 0.2 s; 390x844, briefly 844x390. Also the game's camera rig in Node over many shots.
- Time: about 20 minutes.

| Item | Result | Notes |
|---|---|---|
| Full test suite, baseline | NOT TESTED | the caller runs them |
| Over the peak (rk-over-crag, alp-02 QA #333 B2), boulder, cliff | PASS | smooth rise, rock stays solid, ball in the picture |
| Slab | PASS (by code) | it is too low to count as a tall piece, so the camera does not change |
| Camera inside a rock or crown while following | PASS | 0 frames in about 3900 shots (dev-rocks, alp-02, mdw-13 portrait; dev-rocks, alp-02 landscape). Without the lift (main): thousands |
| Shots that hit (boulder, peak with driver, cliff) | PASS | nothing odd; the cliff bounce looks the same as on main |
| Near misses: under and over the great oak, beside the peak | PASS | |
| Ball in the picture over the sweep | PASS | never lost more often than without the lift |
| Normal shots, holes without tall pieces | PASS (by code and the sweep) | no pieces = no lift; not compared picture by picture |
| Coming down, back to the aim view | PARTLY | no jump; see B1 and B2 |
| Skip | PASS, see B4 | |
| Pause | PASS | camera frozen, position unchanged after 2 s |
| Restart during a lifted flight | PASS | back to the intro card, camera at the tee |
| Reduce motion | PASS | the lift still happens; no errors |
| Turning the phone mid-flight | PASS | no camera jump in the height record; correct view after turning back |
| Landscape 844x390 | PASS | ball visible; it sits close above the power bar area |
| Hitch at the hit | see B3 | |
| Console errors | PASS | none seen |
| Play-through of every hole, desktop, fps | NOT TESTED | outside this pass |

## Bugs

**B1 (Med, feel): the camera is still high when the ball stops, so it looks almost straight down.** It comes down only when the aim view takes over.
Steps: `?hole=mdw-13`, ball (17.3, -180), P Wedge, full power, aimed at the great oak (-26, -155). Also, milder: `?scenario=rk-over-crag`, S Wedge full; alp-02 ball (-20, -255).
Actual: at rest the camera is 22 to 24 m up (mdw-13), about 29 m in world height on alp-02 against 17 for the aim view. No horizon or flag, sometimes only plain grass, for about 1 to 1.5 s.
Expected: "comes down gently afterwards", ending with a view that shows where the ball lies.
`reviews/qa-screenshots/x74-B1-top-down-at-rest.jpg`

**B2 (Low): on mdw-13 the way back to the aim view can dip through the oak's leaves.**
Steps: as B1 (first case), wait for the aim view.
Actual: a dark green haze over the picture while the camera comes down. The Node rig counts 5 to 10 frames (at 30 fps) inside the crown; main has 0, because it never goes up there.
`reviews/qa-screenshots/x74-B2-return-through-oak.jpg`

**B3 (Low): the hit costs more than the PR's 8 ms.** Time of the first frame after the hit (no drawing, shared machine, median of 9; the first shot of a hole in brackets):

| | PR | main | PR, CPU 4x slower | main, CPU 4x slower |
|---|---|---|---|---|
| alp-02 | 18 ms (38) | 3 ms (2) | 34 ms (94) | 8 ms (23) |
| mdw-13 | 15 ms (48) | 0.5 ms (2) | 54 ms (133) | 10 ms (14) |

On a phone this may show as a short stop at the moment of the hit, most on the first shot of the hole.

**B4 (Low, mostly as on main): after Skip the peak is a wire outline for about 0.6 s.**
Steps: dev-rocks, ball (-30, -148), S Wedge full at the peak, Skip at 1.8 s.
Actual: the camera hangs above the peak and looks down through its outline. Main also shows the outline here (and the ball is hidden); the PR is no worse.
`reviews/qa-screenshots/x74-B4-skip-wireframe.jpg`

## Viewports
`reviews/qa-screenshots/x74-390x844-over-peak.jpg`, `reviews/qa-screenshots/x74-844x390-over-peak.jpg`

## Feel notes for the game designer
1. Going over the peak now reads well: the camera starts rising early, the rock stays solid and slides underneath. It feels like flying over it.
2. The rise is quick (about 15 m in one second). It did not feel like a jump in the frames, but judge it on the phone.
3. The way down is the weaker half. The ball lands while the camera is still up, so the landing and roll are seen from above, and the ball is a small dot.
4. On the biggest lifts over the oak's side you can end up looking at plain grass, with no idea which way the green is until the aim view returns.
5. Shots into a rock feel as before.

## Not covered
A real phone; drawn frame rate; putting or holing out near the pieces; every side and landing camera; the slab by eye.

— Agent: qa
