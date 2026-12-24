# QA: PR #315 VP2, the great oak, the stump and the hollow log

**Verdict: READY TO MERGE.** No High bugs. No real hole gets a piece in this PR. Decide the roots question before a piece goes on a real hole.

- SHA `a080c6316b00c4560176744caa6042db5795afd4`, level LIGHT, about 20 min
- Headless Chromium (software GL), 390x844 and briefly 844x390, plus a plain-Node sweep with the game's own physics
- No console or page errors in any run

## Results
| Check | Result | Note |
|---|---|---|
| Full tests, baseline | NOT TESTED | the caller runs them |
| Balls at log, stump, oak | PASS | about 6,000 shots per piece (rolling, low, mid, high): none ended inside the solid, hung, jittered (more than 8 hits), ran on forever or sped up by more than 1.5 m/s on a hit |
| Log drawn = log solid | PASS, one exception | the body matches (about 1.9 m drawn, 1.8 m solid). The outer corners at both ends do not (bug 1) |
| Test spots | PASS | log, stump, roll, over, leaves played in the browser; `np-under` flight not replayed in the browser |
| Flashes | PASS | "Off the log!", "Off the stump!", "Into the trees!" |
| See-through | PASS with notes | ball shows through all three; full turn of the aim at np-behind, np-far, np-trunk: 2, 2 and 4 changes, none back within 2 steps (no flicker). Bug 2 |
| Aim warning | PASS | "the fallen log", "the stump", "a tree", "the trees"; goes when the aim passes or the shot clears it |
| Minimap | PASS | log is a turned bar in the right place; stump is a very small dot, hard to see on a phone |
| Swing | PASS | moves; stays at 0 with Reduce motion |
| Landscape 844x390 | PASS | no overlap with the pieces or HUD |
| Quality 0 and 3 | PASS | still views only |
| mdw-13 and alp-03 | PASS | one shot each, look and behave as usual |

## Bugs
**1. Low: a ball goes into the drawn ends of the log.** The solid has round ends and the drawing has flat, open ends, so the outer 0.6 to 0.8 m at each end is not solid at ground height.
- Steps: `?hole=dev-naturals`, roll a ball at the log from about 6 m, straight across, 7 to 7.5 m from its middle toward the right-hand end.
- Expected: it bounces off the drawn wood. Actual: no hit; it rolls in and stops inside the drawn end (game physics in Node, t = 7, 7.2, 7.5 m).
- A ball placed there is drawn inside the log, seen through it: `qa-screenshots/VP2/bug1-log-end.png`.

**2. Low (same as at boulders today, listed by the dev): the red warning marker covers the ball** when it lies against a piece. At `?scenario=np-behind`, `np-far` and `np-trunk` the ball is mostly or wholly hidden by the marker, not by the piece. `qa-screenshots/VP2/bug2-marker-over-ball.png`.

## Balls in the roots
`qa-screenshots/VP2/roots-stump.png`, `roots-oak.png` (putter chosen, so no warning marker).

**It looks wrong.** The ball is easy to see, but the camera is in or against the drawn wood, so most of the screen becomes a see-through brown or olive wash with faint edges. A player cannot tell that the ball is among roots, or which way is blocked. It looks like a drawing fault more than a tree or a stump. The oak is the worse of the two. I recommend shorter roots (or bigger solids) before these go on a real hole.

## Feel notes for the game designer
1. Seen from a few steps back, the three pieces read well and look good on the phone.
2. Right behind the log, half see-through turns it into a dim band across the lower screen. The ball and the way ahead are clear, but the words of the warning do most of the work of saying "there is a log here".
3. The warning says "1 yd" or "0 yd" when the ball is against a piece. It reads oddly.
4. The log's branch stubs stick well above its top and are not solid (as the spec says). A ball can fly through one.
5. At the putter spots the camera follows close and the stump or log fills the screen for a moment. The ball stays visible.

## Not covered
A real phone or GPU, fps, sound, a full round, the pieces in Alpine colours, see-through flicker during a long flight (checked only at intervals).

— Agent: qa
