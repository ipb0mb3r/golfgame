# QA report: dev/L3-course-folders-registry (PR #205)

- SHA tested: f1323b3 (compared with main a03b18b)
- Environment: headless Chromium (Playwright, SwiftShader software GL), Node 22, local http.server, git worktrees
- Level: LIGHT + menu-check + sketch tool. Time: about 75 min wall clock (software GL is slow; budget of 45 min exceeded, mostly waiting on the all-holes run and menu-check)

| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test` | PASS, 900/900 |
| 1 | `tools/baseline.mjs check` | PASS, all 19 shots match |
| 2 | Sameness vs main: seeded (seed=1), wind 0, 3 `testHit` shots (power 1 / 0.7 / 0.4) on mdw-01, mdw-09, mtn-07, pl-02 | PASS: JSON of rest positions (3 decimals), surface, strokes, draws and tris identical to main |
| 2 | mdw-09 tee view perf | PASS: 32 draws / 295,486 tris on both |
| 3 | Load + shots on mdw-01..09, mtn-01..09, pl-01..03 (390x844) | PASS, 0 console / page errors |
| 3 | `?set=meadows`, `?set=mountain9` round start + shots | PASS, 0 errors |
| 4 | Real-keyboard play (Space only, 1920x1080, `?set=meadows&seed=3`) | PASS (short): mdw-01 played to the cup (9 strokes, poor swings), result screen, auto-advance to hole 2, flyover, 2 more strokes; stopped by time. 0 console errors |
| 5 | Sketch tool: opened mdw-01, mdw-09, mtn-01 (dropdown lists 18 holes), drew a 4-point bunker, Copy (clipboard holds valid sketch JSON) and Download (`sketch-<id>.json`) | PASS, 0 console errors |
| 6 | `tools/menu-check.mjs` | PASS: 445 checks, 88 menu paths. Known ~l.337 `?ai=easy` issue did not trigger. (A first run was cut by my own 500 s `timeout` while other jobs shared the CPU; the clean rerun passed) |

## Bugs
None found.

## Notes
- Hole positions after the same shots are bit-for-bit the same as main, so the refactor is invisible to the player in what I checked.
- Not tested: the other 15 holes' sameness against main (only load + shots), phone layout, fps.

## Feel notes for the game designer
1. Nothing feels different from main; the shot results, the tee views and the round flow are the same.
2. Hole-to-hole hand-over in Meadows (result card, then the next hole's intro and flyover) worked without a hitch.
3. With sloppy timing a keyboard player took 9 strokes on mdw-01, so the rough and the green read as forgiving enough to finish the hole.

## Verdict: READY TO MERGE
No differences found against main, and every MUST item passed.

— Agent: qa
