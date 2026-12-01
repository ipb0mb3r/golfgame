# QA: PR #186 X62 + X63 (pick-up cap, lay-up aim)

- Branch `dev/X62-X63-pickup-cap-layup-aim`, commit e65a066. Headless Chromium 390x844 (software GL, slow), `window.__golf`. Level: LIGHT. Several items only partly tested (see table).
- `node --test`: 848/848 pass.

| # | Item | Result |
|---|---|---|
| 1a | X62 solo: 10th stroke into water (scenario mdw9-over-the-lake, strokes=9, 0.6 and 0.75 power: "Splash! +1 penalty") | PASS: `finished.strokes` = 10, pickedUp, card text "10-stroke limit" |
| 1b | X62 solo: 9th stroke into water (strokes=8, penalty makes 10) | PASS: finished.strokes 10, pickedUp (the HUD line still read "Stroke: 9" under the card, cosmetic) |
| 1c | X62 holed 10th stroke counts 10, not picked up | NOT TESTED in browser (my tap-in script did not finish in time); covered by the dev's flow tests only |
| 1d | X62 in a round (`?set=meadows`) and `&ai=normal`, card and totals | PARTLY: solo round, hole 1, 10th stroke (no water): card strokes 10, toPar +6, totals 10, text "It counts as 10". Water on hole 9 inside a round and the `&ai=normal` run NOT TESTED (cannot jump to hole 9 without playing 1 to 8; the ai run did not finish in time) |
| 2a | X63 `?scenario=mdw9-second-shot`: HUD "Aim: lay-up point", target (4, -400), 7 Iron | PASS |
| 2b | X63 normal drive then second shot, `?hole=mdw-09`, seeds 11, 12, 13 (different winds): after the default drive (x 25-27, z -209..-213) the aim is "lay-up point", club 3 Wood, default power: ball at (3,-395), (4,-400), (2,-397), fairway, 0 penalties, 3/3 | PASS |
| 2c | Third shot default aim | PASS: "Aim: green centre" (kind green) 3/3, and from the scenario |
| 2d | Hero shot still possible | PASS: scenario mdw9-over-the-lake, 3 Wood full power straight at the green: lands on the green, 1 yd from the cup, no penalty |
| 3 | mdw-05 second shot, seeds 11, 12: "Aim: green centre", 5 Iron, ball on the green | PASS (mdw-07 NOT TESTED; main not compared side by side: green centre is the old behaviour and there are no `layups` there) |
| 4a | `node tools/baseline.mjs check` | PASS (all 19 shots match) |
| 4b | `node tools/session-check.mjs` | PASS (12 cycles, no leaks, asset loader ok) |
| 5 | Console errors on `?hole=mdw-09` and the scenario | PASS: none in any run |

Only 3 seeds on the lay-up (the sim is too slow here for the 60-seed sweep of the earlier QA). With wind 0 to 2.4 m/s the lay-up point was reached within 5 m every time. The scenario itself has fixed wind and seed, so it always gives the same shot.

## Bugs
None found. Low, cosmetic: after a picked-up hole with a water penalty the small "Stroke: N" HUD can show 9 while the card says 10.

## Feel notes for the game designer
- The lay-up suggestion reads as helpful on hole 9: the HUD says "lay-up point", the 3 Wood puts the ball in the rounded fairway end every time, and the next shot defaults to the green. The game no longer aims you into the lake.
- The hero line is still tempting: a full 3 Wood straight at the green is one manual aim away and lands next to the cup. The player has to choose it, which is the point.

## Verdict: READY TO MERGE
NOT TESTED: holed 10th stroke, water on hole 9 inside a round and vs AI, mdw-07, 60-seed lay-up statistics. The dev's unit tests cover the cap; the browser checks I could do agree.

— Agent: qa
