# QA: dev/TL3-presentation-hooks (PR #234)

- SHA: 8b90635. Level: LIGHT + menu-check once. Time: about 40 min.
- Environment: headless Chromium (Playwright), Linux, software GL. PR and main in separate git worktrees. Logic runs used a fixed frame time and no drawing (as tools/baseline.mjs does); keyboard runs used the real clock. Phone 390x844 main, one desktop 1920x1080 shot.

| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test` | PASS 1060/1060 |
| 1 | `tools/baseline.mjs check` | PASS 19/19 |
| 1 | `tools/session-check.mjs` | PASS (no failure lines) |
| 2 | Sameness vs main: seeded testHit shots (6 per hole, varied impact dots) on mdw-01, mdw-09, mtn-07 | PASS: rest positions and strokes identical (byte-identical JSON) |
| 2 | Draw calls / triangles in tee view vs main | PASS: mdw-01 32 / 199006, mdw-09 25 / 294970, mtn-07 19 / 269980 on both |
| 3 | Events, real Space x3 incl. run-on, mdw-01 full shot then putts to the hole | PASS. Order: start, power, runon, turn, accuracy, swing, launch, land, bounce, roll, roll(stop), rest. Putts: start, power, swing, launch, roll, roll, rest (no runon/accuracy, as 2-click). Holing putt: roll, cup {in, roll}, rest {holed}, holeEnd {strokes 9, holed, par 4}. No console errors |
| 3 | Water: `h1-pond-carry`, weak shot (testHit 0.3) | PASS: swing, launch, penalty {water}, rest {penalty, returnToLast}. (The real-keyboard weak shot hooked into rough, so water was checked with testHit.) |
| 4 | Listener leaks: `?set=meadows`, hole 1 to 2, then quit to menu | PASS: hole-1 emitter count 2 before, 0 after the next hole; hole-2 emitter 0 after quit; menu state null. `events.count` is a property (number), not a function |
| 5 | `CONTACT_HOLD_MS:300` | PASS: accuracy click to launch 310 ms; state `contact` at 0 and 150 ms; pointer and SWING-button clicks during the hold ignored (launch still 310 ms, 1 stroke); Space (Skip) during the hold launches at ~109 ms (at once); TUNED badge shown (screenshot). Default: launch 1 ms after accuracy, no `contact` state |
| 6 | `?tune=BC_LEFTY:1` vs main same tune | PASS: identical rest positions and strokes; differs from right-handed as expected |
| 7 | `tools/menu-check.mjs` | PASS: 554 checks, memory 0g/0t/0p after each quit |
| - | Real-GPU feel / fps, FULL-only items (bunker, lip-out, etc.) | NOT TESTED (Light) |

## Bugs
None found.

## Notes for the game designer
1. With the hold at 300 ms the pause between the accuracy click and the ball leaving is clearly visible as a beat; the aim guide and power mark stay on screen during it. 0 means exactly as before.
2. Skip (Space) in the hold strikes at once, so a player who mashes Space never waits.
3. Clicks during the hold are silently ignored, so a double-click can't start a second swing.
4. `rest` carries `next` (aim / holed / returnToLast), useful for a golfer reaction.
5. A hook on the real keyboard run was my late accuracy click, not a change.

Screenshot (phone, contact hold tune): `reviews/qa-screenshots/TL3-phone-contact-hold.png`

Verdict: **READY TO MERGE**

— Agent: qa
