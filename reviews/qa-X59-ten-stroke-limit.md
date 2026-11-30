# QA: X59 flat 10-stroke limit (PR #180)

- SHA: ec4fb4b (branch `dev/X59-ten-stroke-limit`), served locally, headless Chromium 390x844, Playwright
- Level: LIGHT (about 15 min)

| # | Check | Result |
|---|---|---|
| 1a | Par 3 (pl-01): 9 strokes keep playing, the 10th ends the hole (`finished.pickedUp`, strokes 10) | PASS |
| 1b | Par 3 with a water penalty (3 taps, one shot into the pond, strokes 5 incl. 1 penalty), then taps: 9 continues, 10 picked up, penalties 1 | PASS |
| 1c | Par 4 (mdw-01): 9 continues, 10 picked up, "Picked up" flash seen | PASS |
| 1d | Par 5 (pl-02): 9 continues, 10 picked up, "Picked up" flash seen | PASS |
| 1e | Card shows `pu` mark + "n = picked up" legend | PASS (final card) |
| 2 | Round vs AI (`?set=pl-1-2&ai=normal`): picked-up hole counts 10 (totals 20, +12, `pickedUp: 2`); rivals' hole scores 2 to 6 (never above 10); round continues to hole 2 normally; summary text "You reached the 10-stroke limit on this par 3, so you picked up. It counts as 10." | PASS |
| 2b | Solo round without AI | NOT TESTED (same code path) |
| 3 | `node tools/baseline.mjs check` | PASS (all 19 shots match) |
| 4 | `node tools/menu-check.mjs` (alone, after the browser checks) | 440 of 441. One BAD: "?ai=easy plays a round vs AI (meadows easy)". Not X59: the tool still expects the first Solo course to be `mountain9`, but it is now `meadows`. Stale tool expectation. |
| 5 | Scorecard at 390x844 readable; 320 px width | PASS (see below) |

Console / page errors in all runs: 0.

## Screenshot
`reviews/qa-screenshots/X59-scorecard-390x844.png`: final card of a 2-hole round, both holes picked up. Score row "10 10 20", `+7 +5 +12`, legend "n = picked up (2 holes)".

320 px wide (640 tall): the scorecard has no horizontal overflow (scrollWidth 320 = clientWidth 320). The 320 px image was not opened, to save tokens, so this is a measurement, not a visual check.

## Bugs
- B1 (Low, not X59, tool only): `tools/menu-check.mjs` (~line 337) expects a bare `?ai=easy` to play `mountain9`; the first Solo course is now `meadows`. The expectation needs updating.

## Not tested
- Water penalty on a par 4 / par 5, OB penalty (water covered once, on the par 3); real keyboard play-through; desktop 1920x1080; fps; Solo without AI.
- The "Picked up" flash text was not caught on pl-01 in my timing window (the `finished` flag was); caught on the par 4, par 5 and the round summary.

## Feel notes for the game designer
- "Picked up" is clear in the summary after the hole ("You reached the 10-stroke limit on this par 3, so you picked up. It counts as 10."): plain words, a casual player gets it.
- On the final scorecard the picked-up score is a small red italic number with a tiny legend line; easy to miss. The after-hole summary is the clearer moment.

## Verdict
READY TO MERGE. X59 behaves as specified (not at 9, yes at 10, penalties count, rivals stay under 10, round continues). The one menu-check failure is an unrelated stale expectation (B1).

— Agent: qa
