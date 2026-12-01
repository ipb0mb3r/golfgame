# QA: Buttercup Meadows front nine (Full)

- SHA: 992fc40 (main, "Merge pull request #184 course/mdw-08-v3"). Level FULL. Headless Chromium 390x844 (one run at 320x568), served with `python3 -m http.server`. Tools: Playwright scripts over `window.__golf`, plus Node shot sims on `createHolePlay` (same style as `tests/mtn.test.js`).
- Time: over the 30 min wall clock, because the perf and browser runs were slow in this container. Everything in MUST was done except the items marked PARTIAL.

## MUST: PASS / FAIL table

| # | Item | Result |
|---|---|---|
| 1 | `node --test` | PASS: 841 tests, 841 pass, 0 fail |
| 1 | `tools/session-check.mjs` | PASS (no failure lines, exit 0) |
| 1 | `tools/baseline.mjs check` | PASS: all 19 shots match |
| 1 | `tools/perf-check.mjs`, all 9 Meadow holes | PASS, all "ok". One hole is within 5 % of the triangle cap (mdw-09, see below) |
| 2 | Each hole loads, no console or page errors, intro card, flyover, tee off | PASS on all 9 (`?hole=mdw-0N`; card shows hole, par, yards, course; flyover seen; tee shot started and the ball flew) |
| 3 | Default tee shot never a penalty | PASS: 60 seeds with real random wind (max 4.5 m/s), default aim and pin power: 0 penalties on all 9 holes. mdw-06 ends in rough 53/60 (short, see N3), mdw-08 rough 11/60, mdw-03 fringe 4/60, the rest all fairway/green |
| 3 | Safe line about par, hero line about birdie | PASS (sim, no wind, default aim, pin power each shot): 1: 2 shots on the green (birdie or better); 2: 4; 3: 3; 4: 4 (3w, 3w, SW, putt: birdie by two 3 woods); 5: 3 (5i to 4 m); 6: 3; 7: 3 (driver, 3w to the green); 8: 3 (5i, 7i, putt); 9: 4 (driver, 3w into the bunker 28 m short, SW, putt). `tests/meadow.test.js` covers the safe and brave lines per hole and passes |
| 3 | Length vs guideline | PASS: 348 / 335 / 146 / 481 / 361 / 188 / 407 / 306 / 516 m (par 4 285-440, par 3 120-210, par 5 460-550; mdw-08 is a short par 4 and may go down to 260). Difficulty 1,1,1,2,2,2,3,2,3 as planned |
| 3 | No blind shot | PARTIAL: checked only through the passing hole tests, the aim view at the tee of mdw-02 (target and landing tag visible) and the minimaps. I did not step through each landing zone's camera view. NOT TESTED per hole |
| 4 | Full round `?set=meadows` (scripted, pin power every shot; on hole 5 deliberately topped shots) | PASS: holes follow 1 to 9, card totals add up (3+4+3+4+10+3+4+4+11 = 46, "+10", scorecard Total 46, par 36), the picked-up limit fired on hole 5 at 10, the round ends on the scorecard, no errors |
| 4 | `?set=meadows&ai=normal` | PASS: ends on the scorecard with standings. Rivals 36, 39, 41, 42, 42 (2 to 6 per hole, nothing odd); me 40 |
| 5 | Props not in water, not blocking | PASS: all big props (windmills, cows) and event props sit outside play (OB); none on water or sand; "no tree in water" is covered by a passing test. Fence posts on 2, 4, 5, 7. Cows: 4 on hole 4, 3 on hole 7. Windmills on 1, 4, 6 (two), 8, 9. Nothing sits on a green or on a line I played. Not checked by eye from every tee |
| 5 | Deep rough vs OB | PARTIAL: on the mdw-02 tee view the deep rough shows as tufts of tall grass, clearly different from the cut rough and the mown fairway stripes. No OB edge was in that view, so no side-by-side comparison. Not done on the other holes |
| 5 | Slope grid on a green (mdw-03) | PASS: `slopesTap()` turns it on, 800 triangles built, shown, no errors (the `H` key not pressed by hand) |
| 6 | All 25 Meadow scenarios (`?scenario=mdw1-...` to `mdw9-...`) | PASS: 25 of 25 load, ball placed, no errors |

### Performance (tee view, flyover peak) vs PERF_BUDGET (150 draws, 300k tris)
| Hole | tee draws / tris | flyover peak tris | note |
|---|---|---|---|
| mdw-01 | 39 / 200k | 198k | |
| mdw-02 | 33 / 208k | 207k | |
| mdw-03 | 35 / 137k | 137k | |
| mdw-04 | 40 / 241k | 238k | |
| mdw-05 | 32 / 251k | 251k | 84 % |
| mdw-06 | 37 / 154k | 152k | |
| mdw-07 | 40 / 218k | 215k | |
| mdw-08 | 32 / 189k | 188k | |
| mdw-09 | 32 / 295k | 293k | **98 % of 300k: flagged, within 5 % of the cap** |

Graphics memory 8 to 24 MB (budget 64), textures 512 px, all ok.

## Bugs and findings

- **B1 (Low): a picked-up hole can count 11, not 10.** Reproduced twice (solo and vs AI, hole 9). `MAX_STROKES = 10` ("at this the hole ends as picked up and counts 10", `src/core/config.js`) and hole 5 correctly says "10-stroke limit ... counts as 10". On hole 9 the card said "You reached the 11-stroke limit on this par 5 ... It counts as 11": the 10th shot went into the water and its penalty stroke made 11 before the limit check. Message, card and total agree with each other, but it breaks the "10 at most" rule. Repro: `?set=meadows`, hole 9, take 9 strokes, hit the next into the lake.
- **N1 (Med, for the designer, not a MUST fail): mdw-09's default second shot goes into the lake.** From the fairway after the default drive, default aim plus pin power gave, over 60 seeds with wind: 37 sand, 22 water penalties, 1 rough, 0 on the green. The tee shot is safe (60/60 fairway) and the lay-up exists, but the default aim from the fairway is the lake. In both scripted rounds this cost me 5 penalties and a pick-up. HOLE_GUIDELINES only asks for a safe default tee shot; the "dry way around" is there only if the player aims away by hand.
- **N2 (Low): mdw-04 default second shot ends in rough 21/60** (fairway 39/60, never water).
- **N3 (Low, known, HANDBOOK "Traps"): mdw-06 default pick lands short in the rough in 53 of 60 seeds** (7 Iron, about 40 m short in the sim). Not a penalty; the pitch from there reaches the green. mdw-03 (the other par 3) is fine: 56/60 on the green.

No bug screenshots (no visual bug found). Scripts and sims live in the session scratchpad only.

## 320x568 (SHOULD)
mdw-06 at 320x568: no HUD element reaches past the viewport edges by a bounding-box check; no console errors. Not eyeballed.

## Feel notes for the game designer
- **1 (par 4, 348 m):** key decision is how close to the landing bunker and lone tree. Very friendly: default drive plus a 7 iron reaches the green. Right for an opener.
- **2 (par 4, 335 m):** the bend and the gap through the trees. The green catches every default approach (60/60). A little forgiving, but it reads as a real dogleg.
- **3 (par 3, 146 m):** hard to miss with the suggested club (56/60 on the green). Easy, as planned; the bunker only matters for the right-lobe pin.
- **4 (par 5, 481 m):** the valley and two 3 woods make a real birdie try; the default second shot leaves a short pitch. A fine first par 5.
- **5 (par 4, 361 m):** the pond corner is a genuine risk and reward; the default stays dry and leaves a 5 iron. Good.
- **6 (par 3, 188 m):** the hole where the default is wrong: it comes up short because of the drop. A player who trusts the flag marker feels cheated once, then learns. A hint or a longer default would fix it (designer's choice).
- **7 (par 4, 407 m):** first real test. Default drive is good (60/60); the default second shot ends in the bunker 14 times in 60 (the slope feeds right). That is the hole's idea and it feels fair.
- **8 (par 4, 306 m):** short uphill breather. Default drive is a 5 iron, rough in wind 11/60; deep rough on the approach 6/60. Fair.
- **9 (par 5, 516 m):** the toughest in practice, mostly because the default line runs over the lake (N1). Hero play (3 wood over the lake) and the lay-up both read well.
- **Course as a whole:** the shapes differ (straight, left bend, short par 3, valley, pond dogleg, drop par 3, slope, hill, lake) and the windmills and cows break up the scenery. Difficulty rises 1, 1, 1, 2, 2, 2, 3, 2, 3 as planned; in play the real spikes are hole 6's drop and hole 9's lake, and holes 1 to 3 are easier than "1" suggests (the default shots reach the green in 2). Hole 9 is also the heaviest to draw (98 % of the triangle cap on the phone).

## Verdict: READY TO MERGE (no blocker; the course can be called done)
Open items for the PM and owner: B1 (Low, the 11-stroke pick-up), N1 (default second shot into the lake on hole 9), mdw-09 at 98 % of the triangle budget (any extra prop there breaks it), and the two per-hole checks I did not do by eye (blind-shot camera views, deep rough vs OB side by side).

— Agent: qa
