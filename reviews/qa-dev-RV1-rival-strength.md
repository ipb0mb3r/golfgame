# QA report: dev/RV1-rival-strength (PR #228), LIGHT

- SHA tested: e884c7c. Environment: Linux, Node 22, headless Chromium (software GL), phone portrait 390x844 for the round runs. Level: LIGHT. Time: about 25 min (menu-check alone took 8.5 min).

## Results
| # | Check | Result |
|---|---|---|
| 1 | `FULL=1 node --test` | PASS: 1041 pass, 0 fail |
| 1 | `node tools/baseline.mjs check` | PASS: all 19 shots match |
| 2 | `node tools/rival-study.mjs` table | PASS: identical to the PR table; Meadows Normal Bea -3.1 / Otto +0.5 / Pip +4.1, Easy +2.4 / +9.7, Hard -7.0 / +0.1; sim within 0.4 of expected. Two runs byte-identical. |
| 3 | Full 18-hole Meadows round in browser, seed 7, Normal / Easy / Hard | PASS (see below); no console or page errors in any run |
| 4 | Old `&tune=` link | PASS: TUNED badge shows; rivals weaker than new Normal (old Normal totals E / +3 / +5 / +5 / +11, same as the new Easy) |
| 5 | Menus vs AI to course to Easy / Normal / Hard | PASS: `tools/menu-check.mjs` 554 checks passed (all 12 vs AI paths start a round, leaderboard and final standings with place shown) |

## Rival totals, Meadows seed 7 (par 72), final standings screen
| | Bea | Hank | Otto | Rusty | Pip |
|---|---|---|---|---|---|
| Easy | E | +5 | +3 | +5 | +9 |
| Normal | -2 | -5 | -3 | -2 | +6 |
| Hard | -7 | -8 | -8 | -6 | -1 |
| Normal, old tune | E | +5 | +3 | +5 | +11 |

One seed, so it scatters around the expected values: best -5 (target about -3), weakest +6 (+4) on Normal; Hard best -8 (-7), weakest -1 (0); Easy best E (+2), weakest +9 (+10). Normal/Easy/Hard are ordered correctly. Per-hole strokes: lowest is 2, only on par 3 (birdie) or par 4 (eagle: Bea h1 Hard, Rusty h5 Hard, Otto h13 Hard); no hole in one, nothing below eagle, highest 6 (cap 10 not near). Final standings show 6 rows with "You won! (Normal)".

Also run: PR question 1 (re-run rival-study after #227) is NOT TESTED, #227 not in this branch.

## Bugs
None found. Note (test artefact, not a bug): my scripted player teleports the ball next to the hole every hole, so the player shows -54; irrelevant to rivals.

## Feel notes for the game designer
1. Normal looks like a fair fight now: the field spans about -5 to +6, with a typical rival around par. A player at about -2 to par would sit mid-pack and win some rounds.
2. Birdies are common (Bea about 6 a round at Normal), so rivals' cards look lively rather than a wall of 4s.
3. Hard puts four of five rivals at -6 or better on this seed; beatable only with a clean round of around -8 or lower. Might feel tough for casual players, but Pip at -1 keeps a floor.
4. Easy rivals sit at par to +9, so a decent player wins Easy comfortably.
5. Eagles on Hard only came on par 4s, 3 in the round across all rivals: rare enough to feel special.

## Verdict: READY TO MERGE

— Agent: qa
