# QA LIGHT: PR #332, "Mountain 2: the rocky peak"

**Verdict: READY TO MERGE.** No High or Med bugs. Two Low items, neither blocks.

- SHA tested: 7f6c670cf63d213ecb11bf889a68041754a9f8ac (branch course/mp3c-alp-02-crag)
- Environment: headless Chromium (software WebGL), local server, 390x844 and 844x390, game time fixed at 1/30 s per frame
- Level: LIGHT. Time spent: about 27 minutes (over the 20 asked)

| Item | Result | Notes |
|---|---|---|
| Full tests, baseline | NOT TESTED | The PM is running them |
| Safe line (default aim) | PASS | Holed, scripted after the first tee shot |
| Brave line (down the right) | PASS | Drive to fairway, 7 Iron to the green, no peak warning, both viewports |
| Pulled left | PASS | Rough, red warning, glancing hit, ball in play |
| Three new test spots load and play | PASS | One card text is wrong (B1) |
| Left rough: blocker understood, way round, warning on and off | PASS | From alp2-round-the-peak the warning clears from 3 degrees right, or 6 degrees left |
| Hits, low and high | PASS | Deflects off the drawn faces, "Off the rock!" shows, camera follows |
| Gap between rock foot and slope | PASS | None seen. Computed: the rock's bottom is at least 2.1 m under the ground at every point of its foot |
| Ball flying behind the peak | PASS, see B2 | It is cut to an outline and stays readable; no flicker |
| Landing view beside / behind the peak | PASS | The peak is cut or out of frame; the target is visible |
| Ball resting against it (8 touching spots, 6 more close by) | PASS | Ball visible. Every touching spot had at least 4 of 12 compass bearings without a warning |
| Fairway middle and brave side free of peak and warning | PASS | No rock warning on any fairway spot of a grid, x -18 to 30, z -200 to -300 |
| Intro card, flyover, minimap mark, hut, snowy peak | PASS | The minimap mark is small and sits under the aim line |
| X73: edges of the map, alp-02 and mdw-01 | PASS | No dark stripe or missing shadow looking out at all four edges |
| Real keyboard play-through | PARTLY | Intro and tee shots by Space; the rest by `__golf.testHit` |
| Desktop 1920x1080 | NOT TESTED | Not asked for |
| Console errors | PASS | None |

## Bugs

**B1 (Low): the "over the peak" card says a 5 Iron flies into it, but at the offered aim it clears it.**
Steps: open `?scenario=alp2-over-the-peak`, press the left club arrow once (5 Iron), keep the aim, hit at full power.
Expected (card text and PR): the ball hits the peak. Actual: no warning, no hit; it passes just right of the top, flies over the green and stops in the back rough (z -376).
The 5 Iron only hits when aimed 1.5 to 3 degrees left of that.
Screenshot: `reviews/qa-screenshots/mp3c-peak-B1-5iron-no-warning.png`

**B2 (Low, possibly as designed by X72): the camera passes through the top of the peak and the peak vanishes.**
Steps: on alp-02, ball at (-20, -255) (`__golf.place`), S Wedge, full power, aimed at the peak's middle (-17, -292).
Actual: the ball clears the top, the flight camera follows through the upper rock (inside it for a few frames), and the peak turns into a thin wireframe and then nothing for about a second.
Expected by a player: the peak stays solid until it is off screen. Screenshot: `reviews/qa-screenshots/mp3c-peak-B2-camera-through-peak.png`

## Feel notes for the game designer
1. The pulled drive now clearly reads as a mistake: the peak fills the view ahead and the red line says why. Turning a little right fixes it, which feels fair.
2. A glancing hit is not much of a punishment. A full 3 Wood that clipped its side from the left rough carried on to beside the green.
3. Right behind the peak the screen is mostly grey rock and the starting aim points straight into it. You need to turn about 35 degrees or more. It is clear, but it takes a few taps of the arrow on a phone.
4. From the tee on a phone the peak hides behind the yellow distance label, so a first-time player learns about it from the intro card or the flyover, not the tee view.
5. From the right side of the fairway, on a phone, I could not see even the edge of the peak (ball at (21, -222)). It is a left-side feature only; the brave line never meets it.

## Screenshots
`reviews/qa-screenshots/mp3c-peak-390x844.png` and `mp3c-peak-844x390.png` (one per viewport).

## Not covered
Full tests and baseline, desktop 1920x1080, a real phone, fps, sound, wind other than 0 in the test spots, the other test spots on this hole.

— Agent: qa
