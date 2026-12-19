# QA report: PR #272 dev/HUD-cozy (HUD1-HUD5)

- SHA tested: 8c57fcd (head of dev/HUD-cozy), compared with main 479c099
- Environment: headless Chromium (Playwright), local http servers, touch emulation on phone sizes, Linux
- Level: LIGHT. Time: about 35 min. Layout checks were scripted (element rectangles) plus about 10 spot screenshots, not every combination.

## Results
| # | Item | Result |
|---|---|---|
| 1 | `tools/session-check.mjs` | PASS (12 load/dispose cycles, no memory growth, input bound once) |
| 1 | `tools/menu-check.mjs` (full) | PASS (647/647) |
| 2 | Paper + Glass on mdw-01, alp-01 (snow), mdw-05 `?biome=island-day`: text and meter readable | PASS by eye on screenshots (no numeric contrast measure; sand not checked; island-day only at 320x568) |
| 2 | Settings -> HUD style applies at once, saved after reload, bad stored value (`neon`) -> Paper, `?hud=glass` wins for the visit and is not saved | PASS |
| 2 | Real keyboard swing same as main | PARTIAL: Space starts the swing, the power phase runs, MAX! and "Swing cancelled" fire. I did NOT compare power / run-on / accuracy numbers with main using real keys. The diff touches no meter or swing logic, and seeded testHit matches main |
| 3 | No overlaps at 320x568, 390x844, 844x390, 568x320, 1280x800 (both styles, mdw-01 and alp-01) | PASS, except the known 568x320 impact ball over the minimap corner (same on main, PM: backlog) |
| 3 | X18 (flash vs panels, 320x568): the 2-line "Nice shot!" and "Splash! +1 penalty stroke" stamps touch no panel | YES (fixed) |
| 3 | X24 (info pill vs wind badge, 320x568): 19-20 px gap in Paper and Glass | YES (fixed) |
| 3 | Ball and aim line not covered; club name not cut off; compact chips stop before the minimap / wind (chip edge 162-177 vs minimap 190-214) | PASS |
| 3 | Taps >= 44 px | PASS through the 46 px `.hit44` hit area (Landing / Slopes pills draw 36 px high; main's drew 32) |
| 4 | Stamps: Perfect! (sun), Nice shot! (forest), Topped! / Hook! / Splash! (clay), MAX! (sun), plain news (paper): colour right, readable, ball not covered | PASS |
| 4 | Reduce-motion: animation `none` (fade) instead of `stampPop` | PASS |
| 5 | Putting: "Putt" label, slope chip only while putting (hidden on the tee), grid pill green + `aria-pressed` when on, Read -> Low -> Back | PASS |
| 6 | Seeded testHit on mdw-01 (4 shots, seed 1) rest where main's do | PASS (all four positions equal) |
| 6 | Console errors (none seen in my scripted runs); hole -> hole -> quit leak | PASS (session-check) |
| - | Full real-keyboard play of whole holes, fps | NOT TESTED (LIGHT) |

## Bugs
- **QA-HUD-1 (Low)**: at 320x568 the compact pill cuts a long hole title: mdw-05 shows "Hole 5 · P…" (the Par is lost) and the pin chip "355 yd (↑2) to pin · pla…". The spec says long values end with "…", so this is by design, but "Par" is useful. Screenshot: `reviews/qa-screenshots/qa-hud-320-truncated-title.png`.
- **QA-HUD-2 (Low, known)**: at 568x320 the impact ball overlaps the minimap's lower corner (same on main; main also had the slope row over the Landing / Slopes pills there, which this PR fixes).

No High or Medium bugs.

## Feel notes for the game designer
1. Paper now matches the paper hole cards: cream panels, forest-green SWING, stamps in the same sun / forest / clay colours. The HUD looks like the same game as the cards.
2. The stamps are the best part: a tilted "Perfect!" or "Splash!" reads at once and sits clear of the ball. The pop-in is cute.
3. Glass is moodier; Paper is friendlier and its cream pills stay legible on snow.
4. The meter is clear: the dark empty track makes the sweet zone and the white marker easy to see, and the "Putt" label shows the mode.
5. On a 320 px phone the top is tight (a long hole name loses "Par"); fine from 390 px. The Read pill's on state (green, label "Low", then "Back") is only obvious after a tap.

## Verdict
**READY TO MERGE.** X18 and X24 confirmed fixed (YES); the PM can tick them.

— Agent: qa
