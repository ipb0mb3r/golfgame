# QA report: SF1 small fixes (PR #243)

- SHA: c7d58d0ff98bfe0846d2f5cacf72a5bdfe6e533c (compared with origin/main 95cc71f)
- Environment: headless Chromium (Playwright), local http.server, 390x844 mostly, plus 320x568 / 360x640
- Level: LIGHT, about 30 min

## Results
| # | Item | Result |
|---|---|---|
| 1a | `FULL=1 node --test` | PASS 1072 / 1072 |
| 1b | `baseline.mjs check` | PASS all 19 match |
| 1c | `menu-check.mjs` | PASS 556 checks |
| 2 | Space after tapping 🔍 / ▦ plays the menu click? | **NO** (see below) |
| 2b | Space with no button focused | PASS: no click (0 sounds on 3 presses) |
| 3 | HUD stroke vs scorecard on a picked-up hole | PASS (see below); normal holes count right |
| 4 | mdw-04: 3 cows, rest unchanged | PASS |
| 5 | Intro card 320x568 / 360x640 / 390x844 | PASS |
| 6 | Enter on a menu button clicks; SWING never clicks | PASS |
| - | Console / page errors | none seen |

## Details
**2 (PM question): NO.** On ?hole=mdw-01 with `createBufferSource` counted: after a real mouse click on 🔍 and on ▦ the game drops focus (`document.activeElement` is BODY), so Space x3 swings with 0 click sounds. Same on main. Only the click on the button itself plays one. Forcing focus with `.focus()` on ▦ then Space: the first Space plays one click (it activates the button, a legitimate press) and focus then goes back to BODY; Space 2 and 3 are silent. Forced focus on 🔍: no click at all. So the PM's worry does not happen in normal play. Low-risk residue: a player who Tab-focuses a HUD button and presses Space gets one click, which is correct for a button press.

**3.** `?scenario=h1-pond-carry`, aim 0, weak testHit shots into the pond: the penalty makes strokes jump 2 per shot. Sampled every 100 ms. Main shows HUD lagging during the move (`wait: strokes 9, HUD 8`); SF1 shows the HUD equal to the strokes (`wait: 4/4`, `9/9`). The stroke-limit run ends with strokes 10, HUD "Stroke 10" and "+1 penalty stroke / Picked up: reached the 10-stroke limit". Note: on main the final frame also read 10 in my runs (the lag was visible mid-move, not at the end card), so I could not reproduce a final HUD of 9 vs card 10 on main; I reproduced the lag mechanism only. Not a failure of SF1. Normal hole (scenario to holed): HUD 6, card 6 (triple bogey).

**4.** `bigProps()` on mdw-04: 3 cows + 1 windmill (main: see the diff, 4th cow removed). 5 seeded testHit shots (seed 7, various power / accuracy / aim) rest at exactly the same coordinates and lie on SF1 and main (identical output).

**5.** Tee off button bottom / card height: SF1 320x568: 429 / 442 px (fits, no scroll, about 126 px spare for the loading bar; main: 523 / 605, scrolls). 360x640: 501 / 558 and 390x844: 593 / 537, identical to main. mdw-04 has no model files, so the loading bar itself was not shown (NOT TESTED visually; space is there). Screenshot: `reviews/qa-screenshots/sf1-intro-320x568.png`.

**6.** Main menu: Tab to a button then Enter: 1 click. Space on a focused menu button: 1 click. SWING is skipped by `#swingBtn` (unit-tested; in play, Space swings made no click).

## Bugs
None found.

## Feel notes for the game designer
- Tapping 🔍 / ▦ then swinging with Space stays quiet, so the menu click will not "tick" on every swing.
- The intro card on a very small phone (320 wide) is now compact and Tee off is reachable without scrolling; text is a bit tighter.
- mdw-04 looks lighter on the left by one cow; play is identical.
- The HUD stroke count now follows penalties while the ball is still moving (it used to catch up late).

## Verdict
**READY TO MERGE.**

— Agent: qa
