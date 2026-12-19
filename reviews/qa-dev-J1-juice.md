# QA: dev/J1-juice (PR #283)
SHA c6a36bd. Environment: headless Chromium (software GL) via Playwright, local http server; 390x844, 320x568, 844x390. Level LIGHT, about 25 min. Shots via window.__golf.testHit plus DOM reads (class, opacity, rect), no screenshots needed.

| # | Item | Result |
|---|---|---|
| 1a | Centre Perfect (acc 0, power .99, SWEET:0.2) shows the rainbow PERFECT, no sun stamp | PASS |
| 1b | Edge Perfect (acc .15 = 75% of the zone) shows the normal sun "Perfect!" | PASS |
| 1c | Late MAX! grace click shows the sun stamp (browser) | NOT TESTED (testHit can't fake a grace click; the rule is in core/trail.js, covered by unit tests) |
| 1d | Nice shot! (power .9) is unchanged, no rainbow; a mishit (Hook!) unchanged | PASS |
| 1e | Readable and clear of the ball: word 199x46 at y 221 (390x844), y 141 (320x568), 251x58 at y 84 (844x390), always inside the screen; gone after 2.2 s | PASS |
| 2a | plonk! near the cup on drop (above-right), rises about 20 px, fades to 0 | PASS |
| 2b | No plonk on a lip-out or pick-up | NOT TESTED (every straight putt from .3 to .85 power dropped; a pick-up needs max strokes). The code fires only on result 'in' |
| 3a | Confetti 60 on the tap-in eagle (390 and 320 wide) | PASS |
| 3b | 36 on a birdie (test9 pl-01 par 3, 2 strokes) | PASS |
| 3c | None on par or worse | NOT TESTED in the browser (core logic only) |
| 3d | None with the phone's Reduce motion (emulated) | PASS (0 bits) |
| 3e | None with the Settings Reduce motion toggle | NOT TESTED (only the emulated phone setting) |
| 3f | None at ?quality=3 (lowest rung) | PASS (0 bits) |
| 3g | DOM cleaned after the next hole | PASS (#juice has 0 children on holes 2 and 3) |
| 4 | Reduce motion: PERFECT only fades (y fixed, no sparkles, opacity 0, 1, 0); plonk only fades (y fixed) | PASS |
| 5a | No console or page errors in any run | PASS |
| 5b | hole, next hole, hole 3 | PASS; quit not retested (menu-check already ran) |
| 5c | fps while confetti plays: about 12 vs about 16 idle (software GL, not a phone number) | NOTE: no big drop, but not measured on a device |

## Bugs
None found.

## Feel notes for the game designer
- The rainbow PERFECT sits high on the screen, so it never blocks the ball. It reads as clearly special next to the plain sun stamp.
- The plonk! rises only about 20 px and is small and quiet. That suits a tap-in, but it is easy to miss on a phone in bright light.
- On the tap-in the 60-bit eagle confetti falls behind the result card. It feels like a party, and the card still reads clearly.
- Reduce motion looks the same as full, minus the movement. The PERFECT word holds for about a second, which is good.

Verdict: READY TO MERGE (the untested items are low risk and covered by the pure-core tests).

— Agent: qa
