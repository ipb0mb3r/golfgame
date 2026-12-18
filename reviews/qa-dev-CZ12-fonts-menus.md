# QA report: PR #259 (CZ1 fonts + CZ2 menu restyle)

- **SHA tested:** db2878a (dev/CZ12-fonts-menus, includes the `:focus-visible` / `body.kbdNav` fix)
- **Environment:** headless Chromium (Playwright), software GL, local `python3 -m http.server`; touch + mobile emulation for phone sizes. Another QA was running heavy jobs on the same machine (slow).
- **Level:** LIGHT. **Time:** about 35 min.

## Results

| # | Item | Result |
|---|---|---|
| 1a | `FULL=1 node --test` | PASS with notes: 1151 / 1154. Failures: alp-05 / alp-06 (known, X64) + X14 "well under a frame per aim step" (a timing assert; failed under load, passes alone: `node --test tests/aim.test.js` 4/4) |
| 1b | `node tools/baseline.mjs check` | PASS (all 19 match) |
| 1c | `node tools/menu-check.mjs` (full) | PASS (all 641 checks passed, exit 0; took about 27 min on the loaded machine) |
| 1d | `node tools/session-check.mjs` | PASS |
| 2 | Fonts | PASS. h1 / buttons computed `Fredoka, Nunito, system-ui`; text `Nunito`; `document.fonts`: Fredoka 600, Nunito 600, Nunito 800 loaded (Fredoka 500 and Nunito 400 not used on the menus, never fetched). Exactly 2 `rel=preload` (Fredoka 600, Nunito 600). Zero requests outside localhost. With every `.woff2` aborted: game ready in 1.2 s, menu and intro render with fallback fonts, no page errors |
| 3 | Every screen x 4 viewports (auto checks: sideways scroll, off-screen, clipped text, tap size, contrast, plus screenshots) | PASS with 3 bugs (below). Screens: main, Play, Solo, Practice, vs AI, AI difficulty, How to Play, Settings, intro, pause, hole-end, compact card, scorecard, vs AI leaderboard. 390x844, 320x568, 844x390, 1280x800: no sideways scroll, nothing off-screen, no console errors. Loading card not captured separately (NOT TESTED; the loading bar is part of the intro card and looked fine in the test) |
| 3b | Settings controls change and save | PASS. Both switches and all 4 segmented controls changed and were written to `pocketlinks.settings.v1`; switch text On / Off and `aria-checked` follow |
| 4 | Compare to mock-up "After" (Meadow, font A) | PASS. Matches closely (sky, hills, cloud, paper card, ball dot, pill buttons, icons). Real differences: the real card is centred, the mock-up card sits lower; the logo is a bit larger in the real one |
| 5 | Focus ring | PASS. None on first load (Play focused, outline none) and none after taps (Play, Settings). Sun-coloured 3 px ring after Tab and ArrowDown. Esc goes back a screen; Enter and Space activate buttons. Click sound: counted audio starts, +1 on each Enter / Space on a menu button and on Pause > Resume; 0 on Space-swing and Space tee off |
| 6 | Keyboard round + seeded shot | PASS. Enter / Tab / Enter to course, Space tee off, 3-Space swing, shot ends, Esc pause, Esc resume, quit: all fine, no errors. `?hole=mdw-01&seed=7` testHit(0.8, 0.1) rests at (-18.6932, -0.2285, -164.8181) on both PR and main (identical) |

## Bugs

| ID | Sev | Steps | Expected vs actual |
|---|---|---|---|
| CZ12-QA1 | Low-Med | Start any hole, read the intro card (How-to step 3) | The word "green" in "stop on the green line" is bright light green on the cream paper: contrast about 1.6 : 1, hard to read, the key word of the tutorial. Expected a dark green readable on paper (the `.good` style in How to Play uses forest green). Screenshot: `reviews/qa-screenshots/cz12-bug-intro-green-line-390.png` |
| CZ12-QA2 | Low | Finish a round, look at the scorecard | The hole numbers 1 / 2 / 3 and the "Tot" header are pale grey on beige (about 2.2 to 2.4 : 1), faint on a phone in sun. Layout is CZ3, but the colours are from this PR. Screenshot: `reviews/qa-screenshots/cz12-bug-scorecard-faint-header-390.png` |
| CZ12-QA3 | Low | Settings, switches (Hole flyover, Debug overlay) | The drawn switch is 56x34 (below 44 px high). The dev says the tap area is 60x44; I measured the element at 56x34 and saw hit tests succeed only about 4 px outside it, so the real tap target is about 56x34 to 64x42, not 60x44 as claimed. Easy to hit, but under the 44 px rule. Also the row is 2 px narrower than its content (`.setRow` 292 > 290 scroll width, the switch's own 58 > 56): no visible clipping. |

Not bugs: Practice, How to Play and Settings cards are taller than the screen and scroll inside the overlay (as before); at 320x568 the intro card is 8..574 and scrolls. The play HUD panel shows behind the intro card at the top (as on main).

## Feel notes for the game designer
1. The main menu now reads as a toy-shop sign: round green title with a ball, fat pill buttons that look pressable. It does feel cozy and close to the mock-up.
2. The Play list with the little icon chips (flag, trophy, target) is the best screen. Clear, friendly, easy to tap with a thumb.
3. Settings in groups (Feel / Camera & view / Device) with real switches and a sliding pill feels like a phone app now, not a debug page.
4. The round scorecard and hole-end cards are nicer but still table-like. They look a step behind the menus until CZ3. The gold score bubbles are lovely.
5. The HUD is still the old dark glass with the system font next to the new paper cards. The jump between a cozy card and the dark HUD is visible on the scorecard and intro screens.

## Verdict: READY TO MERGE
Nothing blocks the merge: logic is unchanged (same shot results as main), fonts work and fall back cleanly, focus ring behaves. Please fix CZ12-QA1 (the "green" word contrast) in CZ3 or a quick follow-up; QA2 / QA3 are small. Not tested: the loading card on its own.

— Agent: qa
