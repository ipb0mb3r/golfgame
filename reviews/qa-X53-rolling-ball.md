# QA: X53 rolling ball (PR #176)

- SHA: 23f734c6f2787ec6135ed2893513a7e9f166c4e6 (`dev/X53-rolling-ball`), compared with main e672d02
- Environment: headless Chromium (Playwright), 390x844 phone portrait, software WebGL, wind set to 0 for the shots. Ball mesh read from the page (quaternion per frame) through a test-only rewrite of `props.js` in the browser route (no repo change).
- Level: LIGHT. Time: about 15 min.

## MUST table

| # | Item | Result |
|---|---|---|
| 1 | `?scenario=h1-green` with BALL_LOOK 0/1/2/3: no console or page errors; look 0 has no texture (plain white), looks 1-3 have the pattern | PASS |
| 2a | Putt (h1-green, power 0.5): total mesh turn 94.89 rad over 8.54 m = distance / 0.09 exactly; 0 frames turning while still, 0 frames moving without turning | PASS |
| 2b | Longer putt (power 0.9, 11.8 m): turn 126.8 rad vs 131.5 expected (-3.6%, a few slow-creep frames); stops turning when the ball stops (the roll lasted 2500 frames, ball ended still) | PASS |
| 2c | Chip (`h1-pin-chip`) and approach (`h1-pin-approach`): ball leaves still (spin 0 in the air, see feel notes), turns once it lands and rolls; no jump or flip (largest turn in one frame 1.7 to 2.4 rad, only at fast roll); no errors | PASS |
| 2d | New shot, drop, skip: not driven in this pass (only the 4 scripted shots plus `place`); `resetSpin` is called there per the code | NOT TESTED (drop, skip) |
| 3 | `node tools/baseline.mjs check`: all 19 shots match. Same 4 scripted shots on main and on the PR: identical stop positions (green 0.5: 1.323,-150.394; green 0.9: 3.816,-151.889; chip: 4,-185.027; approach: 4,-148.08) | PASS |
| 4 | `node tools/session-check.mjs`: ok, no renderer memory growth, texture freed | PASS |
| 5 | Visibility of default look 2 at normal camera on fairway, rough, sand, green: still clearly a white ball with a red seam stripe, easy to find on all four (smaller on sand because of distance, still obvious against the pale sand). No screenshot kept (not a bug). | PASS |

## Bugs
None found.

## Feel notes for the game designer
- On a putt the stripe visibly spins around the ball as it travels and stops when the ball stops, so it reads as rolling, not sliding. Putts are slow enough that the turn is easy to follow.
- On a fast roll after a landing the ball turns up to about 2 rad per frame, so the stripe can look like it flickers or spins backwards for a moment (the usual spinning-wheel effect). It settles as the ball slows. Not wrong, but you may notice it.
- In the air the ball does not spin on a chip or approach that starts from rest (nothing to carry over): it only starts turning when it lands. If you expect visible backspin or topspin in flight, that is not there yet.
- Look 2 (stripe) is the easiest to follow at phone size, and the ball stays the whitest. Dots (1, 3) are finer; I only measured the turn, not how each reads by eye.

## Verdict
READY TO MERGE (look only; owner picks the look).

— Agent: qa
