# QA: PR #326 MP2 rocks (dev/MP2-rocks), LIGHT

**Verdict: READY TO MERGE.** No High or Medium bugs. One Low. No real hole gets a rock in this PR.

- SHA: `2938046930bc9efaa6fa93630ccb6bfc2ce773ff`
- Environment: headless Chromium (software GL, so slow frames), 390x844 touch, then 844x390; physics probes in Node.
- Time: about 25 min (budget 20).
- Full suite and baseline: run by the caller, not repeated.

| Item | Result | Note |
|---|---|---|
| Hits on all four rocks | PASS | About 9,300 random shots (full swings and putts) at the dev hole's rocks, about 3,400 with a hit: no ball more than 5 mm inside, none still moving after 60 s, no gain in speed above 0.02 m/s at a hit, at most 7 hits in one shot |
| Wedged against or between stones | PASS | Sample of balls resting against a rock (all four between two stones): each could be played at least 5 m away |
| Bounce where the rock is drawn | PASS | Seen on the four hit spots; no gap or pass-through visible |
| Landing on top | PASS | See below |
| Behind each rock | PASS | Six aim directions each: ball visible, warning and red marker name the obstacle, clear directions exist |
| Flicker while turning | PASS | Boulder and cliff, full turn in 45 steps: see-through switches off once and on once. Slab and crag: stills only |
| Warning, red marker, minimap | PASS | All four names correct. Rocks show as dark shapes on the minimap |
| Today's boulder and a tree (mtn-06, alp-02) | PASS | "Off the rock!" / "Off the tree!"; the same two shots end at the same spot on main and on the branch (Node) |
| Cable car station | PASS | Inside is dark brown and reads as an inside |
| Quality 0 and 3, Reduce motion on | PASS | Test hole tee view, no errors |
| Landscape 844x390 | PASS | Crag and behind-cliff: nothing cut off or overlapping |
| Console errors | PASS | None (only GL / canvas performance warnings from the headless browser) |

## Slow roll-off
- **From real shots it is short.** Straight shots from 12 to 80 m in front of the slab: 872 hit it, and the longest time on the rock was 0.8 s. None took over 3 s.
- **The long case exists but needs a near-dead drop onto the middle.** Forced drops from above the slab: 8.0 s on the rock in the worst of 3,000 (9.3 s until the ball stops), 4 % over 4 s. The cliff's worst was 5.2 s, boulder 1.5 s, crag 2.6 s.
- **It can be skipped.** The Skip button appeared during the roll and ended the shot at once.
- I did not get a good view of a long roll in the browser (the ball was placed by hand, so the camera did not follow). Judge the look on a phone.

## Bugs
**MP2-1 (Low): the warning says "(0 yd)" or "(1 yd)" when the ball lies against a rock.**
Steps: `?scenario=rk-behind-boulder` (or `rk-behind-crag`), Tee off.
Expected: wording that reads naturally at this range, for example "the big boulder is right in front of you".
Actual: "At full power this shot hits the big boulder (0 yd)". Screenshot of the same case at 1 yd after `rk-cliff`: `reviews/qa-screenshots/mp2-cliff-rest.png`.

## Feel notes for the game designer
1. When the ball lies right against a tall rock, the camera is inside it and the whole screen turns grey and see-through. You can play, but it is not obvious that you are looking through a rock. The warning text and red marker are what tell you.
2. On the "Against the cliff" spot the ball stops just in front of the cliff, and the next shot starts aimed into it. You have to turn away yourself.
3. The slab roll-off should rarely feel like a wait. If it ever does, Skip is there.
4. The crag and boulder hide what is behind them from the aiming camera, as the dev says. Keep them off the line to the flag on real holes.

## Not covered
- Real phone and frame rate.
- Real-finger swings (shots used the test hook) and holding the aim buttons for a full turn.
- Low, bounce, rolling and corner hits were checked by the Node probe, not watched one by one.
- Rocks on steep or uneven ground in the browser.
- Desktop 1920x1080 and a full play-through of real holes (not part of this brief).

Screenshots: `reviews/qa-screenshots/mp2-portrait.png`, `mp2-landscape.png`, `mp2-cliff-rest.png`.

— Agent: qa
