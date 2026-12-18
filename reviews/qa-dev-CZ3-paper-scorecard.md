# QA: PR #266 CZ3 paper scorecard
SHA edd1cdc (dev/CZ3-paper-scorecard). Headless Chromium (Playwright), Linux, local server. Level LIGHT, about 30 min.

| # | Item | Result |
|---|---|---|
| 1a | `FULL=1 node --test` | PASS 1176/1176 |
| 1b | `tools/baseline.mjs check` | PASS 19/19 |
| 1c | `tools/menu-check.mjs` | PASS 644 checks |
| 2 | Hole-end card (stamps, colours, strokes line, dots, round line, Next hole, See scorecard/Back/Esc, hidden on last hole) | PASS (see notes). Seen: Birdie (green), Par (ink), Bogey, Triple bogey (clay), Eagle / Albatross / Hole in one (sun), Picked up (clay, "reached the 10-stroke limit ... counts as 10"). Dots: green under, beige par, clay over, faint to come, ring on the hole just played. 18-hole round shows a group of 9. Round line "Round: +3 after 4 holes". See scorecard opens the card so far (Back, no Play again); Back and Esc both return, game not paused. Link hidden on the last hole ("See the scorecard"). |
| 2b | Double bogey stamp, water penalty line | NOT TESTED (not forced) |
| 3 | Final scorecard 2-hole, 9-hole, 18-hole Meadows | PASS. Ruled tables Out / In, marks right (birdie circle, eagle sun disc, bogey square, double square, picked-up italic dotted "n"), legend, total box, perforated edge, Play again / Menu reachable. Per-group ± under each subtotal (-6 green, +8 grey, 10 px). Total 74 +2 matches summed cards. |
| 3b | "New best!" pill when a previous best is beaten | NOT TESTED (only the "First round on this course" line seen) |
| 3c | 1-hole `?set=slope-test` | NOT TESTED separately (2-hole round used) |
| 4 | vs AI (`ai=normal`) | PASS. Leaderboard rows on the hole-end card, your row sun-highlighted; final place line "You tied for 1st of 6 (Normal)" + standings + own card |
| 5 | Sizes 320x568, 390x844, 844x390, 1280x800 | PASS: no sideways scroll, errors none, Play again / Menu 129x52, 164x52, 217x44, 215x52 (all >= 44) and inside the viewport. One Low bug below |
| 5b | Contrast | Per-group ±: ink-soft 4.6:1, green 5.3:1 on cream (pass). Clay (bogey) on cream 4.2:1 (used for the large total and bogey marks; large text, borderline) |
| 6 | Same scores as main | PASS (no logic change; baseline 19/19, strokes in card equal the played strokes) |
| 6b | Enter / Space / Esc | PASS via menu-check (Space starts, Enter on See scorecard, Esc returns). Click sound on new buttons NOT TESTED (sound off in headless) |

Console errors: none in any run.

## Bugs
- **B1 (Low)** Landscape phone 844x390, vs AI: on the hole-end card the leaderboard is taller than the screen, so the highlighted "You" row and the "See scorecard" link are below the fold and need a scroll; Next hole stays visible. Screenshot: `reviews/qa-screenshots/cz3-landscape-holeend-you-row-offscreen.png`.
- **B2 (Low)** The new per-group ± is 10 px; small but readable on 390 wide. Signs use a hyphen ("-6", "Round: -1"), not a true minus.

## Feel notes for the game designer
1. The paper card is lovely: the perforated top, ruled lines and pencil circles / squares read like a real scorecard.
2. The big tilted stamp pill makes each hole's result land at once; the sun colour for eagles feels special next to clay for bogeys.
3. The round dots are a quiet, clear way to see the round's shape; the sun ring makes "where am I" obvious.
4. The small ± under each subtotal works now (no tooltip), but is very small next to the 38 beside it.
5. Play again sitting right next to Menu at the bottom is easy to hit; in vs AI the standings above push the personal card down a lot.

## Verdict
READY TO MERGE (only Low issues; double bogey, water penalty line, "New best!" pill, sound not exercised).

— Agent: qa
