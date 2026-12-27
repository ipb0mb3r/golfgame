# QA: PR #344, Mountain 6: the cliff (LIGHT)

**Verdict: READY TO MERGE**, with one Medium camera bug on topped shots (B1) that the owner should see first. If a blank screen on a topped ball is not acceptable to him, treat it as NOT READY.

- SHA: `5b794fc`, compared with `origin/main`. Environment: headless Chromium, software rendering, 390x844 main viewport. Shots were hit with `__golf.testHit` on a stepped game clock (30 frames = 1 s), calm wind.
- Time: about 24 minutes (budget 20; screenshots are slow here).
- Full tests and baseline: not run, the caller is running them.

| Check | Result |
|---|---|
| Tee view, clubs and turning | PASS. Ball, aim mark, green, peaks and cable car in view. Camera spot identical for Driver to S Wedge; the putter moves it closer (normal). Smooth positions when turned up to 180 degrees, always at least 1.6 m above ground |
| Default, flag, short, left, right shots | PASS. Ball stays in the picture (one flag-shot sample off screen), camera clear of the ground. See N1 on the wall |
| Topped (12%) | FAIL, see B1. The ball rolls out and ends playable |
| Weak (21%) | NOT TESTED in the browser (run timed out). Covered only by a Node sweep |
| Four spots | PASS. Ball visible at all four; lie and club text are clear |
| Behind the wall | PASS with a note (N2) |
| Flyover and intro | PASS (two flyover frames only). Intro text reads correctly |
| Cable car, green, creek, bunkers | PASS by eye from tee, flight and green |
| Edges of the rock, floating or flickering things | PASS in the frames looked at; no floating props or gaps to the sky. Not a close inspection |
| alp-05 / alp-07 unchanged | PASS by diff only (`plan.js` changes only the alp-06 line). Not played |
| 844x390, 1920x1080 | PASS, tee view only |
| Console errors | None (only headless GL warnings) |
| Frame time against main | Software GL, one sample: median 198 ms (PR) vs 175 ms (main), 168,662 vs 150,586 triangles, 46 vs 45 draw calls. About 13% slower here; says little about a phone |
| Real keyboard swing | NOT TESTED |

## Bugs
**B1 (Medium): a topped tee shot fills the screen with flat green and the ball is gone.**
Steps: `?scenario=alp6-cliff-tee`, 5 Iron, default aim, about 12% power. About 3 to 5 s after the hit the view is mostly, then completely, plain green; the ball is not visible. It comes back by about 5 s showing the ball at the foot of the wall. The camera sits at its 0.5 m ground clearance around then. Expected: the ball stays in view. Seen on the one topped line played.
![B1](qa-screenshots/mp4b-topped-green-screen.png)

**B2 (Low): weak balls take a long time.** The topped shot took 17 s from hit to aiming again, the last 8 s or more as a slow roll on grey rock. A Node sweep found weak shots lasting about 30 s (5 Iron, straight, 10%). Nothing stayed stuck and Skip is offered.

**B3 (Low): looking back from the foot of the wall is a nearly plain dark grey screen.** `?scenario=alp6-cliff-foot`, turn 180 degrees. ![B3](qa-screenshots/mp4b-foot-turned.png)

## Notes
- **N1: the wall did not appear in the flights I recorded.** The default and flag shots both used the follow-behind camera, which looks forward; frames 1 s apart show sky, peaks and green, no wall. The PR says the wall is seen "in every normal tee shot". By `pickFlightView`, only the side or landing cameras could look back at it, and I did not record one. The owner should check this on his phone.
- **N2: behind the wall** (ball placed at x -6, z -29): grey rock fills most of the screen and the green is hidden. The ball is visible, a warning says "The cliff is right in front of you: aim around it", and the minimap helps. Understandable, not pretty. A Node sweep (1,253 non-penalty weak shots, 7 to 25%) had 25 (2%) end 26 to 36 m from the tee, matching the designer's figure.

## Feel notes for the game designer
- The tee view is lovely: a long drop, a small green, the cable car and the peaks. It reads as the signature hole.
- In the air the shot feels high, but with the follow camera you mostly watch sky. You may not notice the cliff you just flew over.
- From the tee you do not really see a cliff: the grass just ends. On a wide screen the side rocks look like two flat-topped boxes on the lawn.
- Topping the ball is the weakest moment: a green screen, then a long slow trickle over grey floor.
- The dark rock between the pieces reads more like flat grey floor or paint than like stone.

## Screenshots per viewport
![390x844](qa-screenshots/mp4b-390x844.png)
![844x390](qa-screenshots/mp4b-844x390.png)
![1920x1080](qa-screenshots/mp4b-1920x1080.png)

— Agent: qa
