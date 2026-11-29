# QA: CS1c sketch tool picture, trace, resize (PR #170)

- SHA: ef8f605 (branch `dev/CS1c-sketch-picture-trace-resize`). Level: LIGHT, about 15 min.
- Environment: headless Google Chrome via Playwright 1.63, 1440x900, `python3 -m http.server` from the repo root, `tools/sketch/?hole=mdw-04`. Real mouse clicks/drags for the picture, scale clicks, tracing; panel inputs filled by Playwright. Test picture: 800x600 PNG made in-page (dark ground, green rectangle fairway, light-green circle green, blue ellipse pond, tan ellipse bunker).
- Not run (no game code changed, per PM): baseline, menu-check, perf-check, node --test.

## Results
| # | Item | Result | Notes |
|---|------|--------|-------|
| 1 | Load picture, drag, rotate, opacity, lock, eye, remove, no network | PASS | Loads at 0.375 m/px. Opacity 1 and rotation 10 set. Locked: drag delta 0,0 and rotation field disabled; unlocked: drag moved it. Eye: canvas pixel went picture colour, ground colour, picture colour again. Remove clears `picture` and the image. Only network request after load is a local `blob:` GET; no POST, no external host. (The rotate-handle drag itself was not tried; the rotation field was.) |
| 2 | Set scale m and yd | PASS | Two clicks 600 px apart, 300 m: picture is 399.85 m wide (expected 400; 0.04% off, 0.5 m snap). Then 300 yd: 600 px = 274.57 m (expected 274.32, 0.09% off). Footer cursor readout over the same two spots on the grid: x differs by 274.6 m. |
| 3 | Trace | PASS | Pond: 17 points, bbox 112.6-247 x 249-350.7 px (true 110-250 x 250-350). Tolerance 5 / 40 / 100 / 150 gives 20 / 17 / 20 / 19 points, all <= 20, 150 did not leak into the whole picture. Undo removes it (one step). Fairway: 8 points, bbox 300.5-499.4 x 61-540 (true 300-500 x 60-540). Green (inside fairway): 18 points, bbox 355-445 x 65-154 (true 355-445 x 65-155). Bunker: 17 points, 570-670 x 166-235 (true 570-670 x 165-235). |
| 4 | Export has no image; reload and re-load snaps back | PASS | `toFile` JSON (4155 chars) and the Copy clipboard text (6371 chars): no `picture` key, no `data:` / base64. After reload the placement is kept, panel says "Load the same file again: it snaps back where you left it", re-loading the file restores x, z, scale, rot, opacity identical to before (byte-equal), toast "pic.png is back where you left it". |
| 5 | Resize / rotate / mirror on mdw-04 | PASS | Base: tee-cup 479.4 m, bunker extent 15 x 23.5 m, green 36.1 x 31.3 m. Length 240 m (whole, keep sizes): cup 240 m, fairway 54x286 -> 27x143, bunker and green stay 15x23.5 / 36.1x31.3, marker moved (-86,-228 -> -43,-114). Keep sizes off: bunker 7.5x11.8, green 18x15.6 (scaled). Percent 50: 239.7 m. Length only: fairway width stays 53.8, length 144.6; with keep off the bunker/green shrink only along length (15.1x11.8). Rotate 30: tee stays, cup (270,-396), length unchanged 479.4. Mirror: cup x 36 -> -36. Each action is one Undo and the JSON is byte-equal to before; all undone together gives the original. |
| 6 | Par check | PASS | On the 481 m hole: par 3 says "too long for a par 3 (120-210 m)", par 4 "too long for a par 4 (285-440 m)", par 5 is fine (460-550). Warnings use the HOLE_GUIDELINES ranges and show with a warning sign in the panel. See bug B1 (footer lags). |
| 7 | QA #169 fixes | PASS | Legend (18 rows, last row bottom at y=841, tools panel does not scroll) fully visible at 1440x900. Reach rings, all clubs: labels (driver 215, 3w 195, 5i 170, 7i 150, 9i 125, pw 105, sw 75) are fanned on separate angles, no overlap at default zoom. Screenshot: `reviews/qa-screenshots/CS1c-1440x900.png`. |
| - | Console errors | PASS | No page errors. One 404 on load (not a script; most likely the favicon). |

## Bugs
- B1 (Low): the status bar at the bottom keeps the old par warning after you click a different par button. It only refreshes when the mouse moves over the drawing. Repro: open mdw-04, click par 3 then par 4: the panel says par 4 but the footer still says "too long for a par 3 (120-210 m)" until you move the mouse. Expected: footer follows the picked par at once. No screenshot.
- Note (not a bug): scale accuracy is limited by the 0.5 m snap of the two clicked points, so a short calibration line gives a slightly off scale. Clicking two far-apart points (as done here) keeps the error under 0.1%.

## Feel notes for the game designer
- Set scale is clear: two clicks, type the distance, pick metres or yards, Apply; the toast says how wide the picture became, which is a good check. Pick two spots far apart.
- Click-to-trace feels magic: pick a pen, tick Trace, click the pond, and you get an outline you can still edit. The default tolerance worked on flat-colour areas; on a real photo with shading, expect to nudge the slider.
- Resize is understandable; "Keep sizes" is the key option (greens and bunkers stay playable size when a hole is shortened). Having Rotate and Mirror one click each with Undo feels safe. The panel is folded by default, so it is easy to miss on first use.
- The legend and reach-ring labels are now readable at laptop size; the left column is tidy.

## Verdict: READY TO MERGE
All 7 MUST items pass. B1 is a cosmetic Low issue, can follow later.

— Agent: qa
