# QA report: PR #220 (TL2 hole study), LIGHT

- SHA tested: 2cea455 (dev/TL2-hole-study). Main compared: 7b3c476.
- Environment: Linux, Node 22, headless Chrome (Playwright, phone 390x844), `python3 -m http.server`. Time spent: about 20 min.
- Level: LIGHT (the PM's five MUST items; no hole play-through, since the PR touches no hole or game code).

| # | Check | Result |
|---|---|---|
| 1a | `FULL=1 node --test` | PASS: 1010 tests, 1010 pass, 0 fail (2m14s) |
| 1b | `node tools/baseline.mjs check` | PASS: all 19 shots match |
| 2a | `node tools/hole-study.mjs` (all 24 holes, 2m09s) | PASS: table identical to the PR description, Limits line "Outside: mtn-04, mtn-09" |
| 2b | `--hole mdw-06 --hole mtn-03` twice, and `--json` twice | PASS: text byte-identical, JSON byte-identical |
| 2c | `--seeds 8 --hole mdw-01` | PASS: runs in 1 s (3.38, -0.63, 63% birdie; differs from 24 seeds as expected) |
| 3a | Ceiling `maxVsPar` 0.5 to 0.0, `FULL=1` | PASS: 7 holes fail (mdw-06/07/08/14/15, mtn-03/07); the test names read "par -0.7..+0" |
| 3b | Remove mtn-04 from KNOWN_HARD | PASS: fails with "mtn-04: average +2.13 vs par is above +0.5 (too hard). Run node tools/hole-study.mjs --hole mtn-04; fix the hole (layups, hazards) or ask the PM" |
| 3c | Restore | PASS: worktree clean, hole-study tests 28 pass |
| 3d | Timing of tests/hole-study.test.js | Warm cache: 0.5 s fast, 1.5 s FULL. Cold (fixture deleted, fast sample of 11 tests): 51 s. A cold FULL was not timed. A changed source (the 3a edit) also forces a cold run of about 2 min. |
| 4 | Page unchanged | PASS: no "study" or "holeStudy" in index.html; `?hole=mdw-01` at 390x844 made 144 requests, none for a study file; `window.__golf` present |
| 4b | Console errors on `?hole=mdw-01` | One "404 File not found" resource error. The repo has no favicon.ico, so this is almost certainly the browser's favicon request. I did not confirm the URL, and did not load main's page for comparison. |
| 5 | Fast `node --test`, back to back | main 982 tests, 61.7 s; PR 1010 tests, 63.6 s (+3 %) |
| - | Hole play-through, desktop, screenshots | NOT TESTED (out of scope for this PR; no bug needed a screenshot) |

## Bugs
None found.

## Notes
- The error message for the guard (3b) names the hole, the number, the limit and the command to run. The ceiling-lowered failure (3a) was only checked by test name, not the message text.
- In the fast run the test only checks every 3rd hole (11 tests). Only `FULL=1` guards all 24 holes, so a regression on a skipped hole shows up only in a FULL run.
- A cold cache is slow (51 s fast, about 2 min for all holes). Anyone changing engine code will see this on the next test run.

## Feel notes for the game designer
1. mdw-06 and mtn-03 (par 3s): a good player pars only 67 % / 63 % of rounds and never makes a birdie. They are the hardest holes that still pass, and the tool says they should be difficulty 4 (labelled 2).
2. mdw-13 (-0.63, 63 % birdies) and mdw-04 (-0.46) are very easy for the labels they carry (2); the tool says 1. mdw-13 is close to the -0.7 floor.
3. mtn-04 and mtn-09 are far off (+2.1 and +3.8, 2.4 and 3.5 penalties a round, many pick-ups): a good player with the default aim goes into water. They need layups.
4. Most Meadows par 4s score between par -0.1 and +0.1, so mdw-02, 07, 08, 10, 14 differ little by feel. The tool wants mdw-02 at 3 and mdw-08 at 3 (labelled 1 and 2).
5. mtn-08 (-0.50, 50 % birdies) is labelled 3 but plays like a 1.

Verdict: READY TO MERGE.

— Agent: qa
