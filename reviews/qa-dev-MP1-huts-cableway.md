# QA LIGHT: PR #324 "MP1: mountain huts, church and the cable car"

**Verdict: READY TO MERGE.** No High or Med bugs. One Low, which the dev already raised as PR question 2.

- SHA 3791b4ba (compared with origin/main 13cb103). Headless Chromium, software renderer, 390x844 (main) and 844x390. About 13 minutes.

| Check | Result | Notes |
|---|---|---|
| Full tests, baseline | NOT TESTED | Run by the PM, as asked |
| Cabins: movement, hanging, spacing, ends | PASS | Sampled loop: position continuous, turn changes gradually (at most 0.12 rad per 0.2 m), upright, 8 evenly spaced. One pass into each station looked at in stills: no pop. The turn happens out of sight |
| Cabins through pylon / roof / ground | Low bug 1 | Only at the stations. The pylon hanger/brace graze the dev reported was not checked close up |
| Pause, Restart, Reduce motion, turning the phone | PASS | Stops while paused and resumes by normal frame steps; still with Reduce motion; no jump on rotation; restart starts the line over |
| Hidden tab | PASS (simulated) | Frames withheld for 3 s: no movement, then one capped step (0.2 m). A real phone tab switch was not tested |
| Ball near tower, hut, church, station | PASS | No prop is within 20 m of in-play ground, so none can get between camera and ball. Ball visible in every near view, both with the object ahead and behind. No prop or cabin was hidden or flickered in three shots |
| Props: seating, shadows, look, palettes | PASS | Match the artist's pictures; Meadow and Island read well. The test hole is nearly flat, so steep-slope seating was not judged |
| Quality 0 and 3 | PASS | Line and 8 buildings and towers drawn at both (35 and 31 draw calls) |
| Real holes alp-01, alp-06, alp-09, mdw-18 | PASS | Draw calls and triangles identical to main, no cableway. alp pixel differences are only in the moving sky; mdw-18 was compared by counts only |
| Test hole to real hole and back | PASS | No cable objects left; geometry and texture counts repeat exactly |
| Console errors | PASS | None |
| Full play-through of every hole, desktop 1920x1080 | NOT TESTED | Outside this Light brief |

## Bug 1 (Low): cabins sink into the solid stone base of a station
- Steps: open `?scenario=mp-station` and watch a cabin arrive or leave (about 20 s between cabins). The valley station does the same seen from its front.
- Expected: the cabin goes in through an opening. Actual: it passes down through the front of the stone base until only the hanger is left, then disappears.
- Noticeable in the close-up spot; small from a tee. A designer placing a station close to play would make it more visible.
- Screenshot: `reviews/qa-screenshots/MP1/bug1-cabin-through-base.png`

Viewport shots: `qa-screenshots/MP1/portrait-390x844.png`, `landscape-844x390.png`.

## Feel notes for the game designer
1. The moving red cabins bring the mountain to life and are easy to spot on a phone.
2. The church with its red spire is the clearest landmark of the set.
3. From the tee the huts and firewood are small; place them near where a second shot is played if you want them noticed.
4. Close up, the station looks as if it swallows its cabins through a wall. A dark doorway in the stone base would fix the impression.

— Agent: qa
