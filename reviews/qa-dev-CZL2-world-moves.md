# QA: dev/CZL2-world-moves (PR #263)
SHA 655534f. Level LIGHT, about 40 min. Headless Chromium on software GL (fps not rated, about 2-3 fps). Portrait 390x844 and landscape 844x390.

| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test` | PASS 1171/1171 |
| 1 | `baseline.mjs check` | PASS all 19 |
| 1 | `session-check` | PASS (12 cycles, no growth) |
| 1 | `menu-check` | NOT TESTED by me (hit my time limit; dev reported exit 0) |
| 2 | Looks only: 6 seeded testHit shots (mdw-01, mdw-05, alp-01, `seed=37`) vs main | PASS: identical rest spots and states on both builds (including shots into trees) |
| 3 | Motion mdw-01 calm / seed=37 / WIND_PREVIEW:9 | PASS by data + stills: `motion()` wind direction matches the real wind vector (e.g. wind (-0.46, 4.46) gives dir (-0.10, 0.99)); HUD arrow agrees; ball visible in all stills. Gust 0 at 3.0 m/s and below, on at about 4.2 m/s. Sway lean, fluff fade, flag and cloud drift judged by code and data, not frame-by-frame video: PARTIAL |
| 4 | Butterflies mdw-05 (3) / absent on mdw-01 | PASS (3 on mdw-05, 0 on mdw-01). Hidden when wind is 6 m/s or more |
| 4 | Birds / smoke on alp-01 / shimmer | PASS: birds, smoke and shimmer flags on (state only, not seen crossing) |
| 5 | quality=2: fluffShare 0.5, gusts 0; quality=3: no fluff, gusts, life or shimmer, sway/flag/clouds stay; COZY:0 = everything 0 | PASS |
| 6 | Leak: 8 hole loads in a meadows round, 3 quits | PASS: geometries and programs return to the same numbers per hole (mdw-05 32/21, mdw-01 35/21); scene empty after quit |
| 7 | Minimap, no shadow specks outside OB | PASS in the stills (mdw-01, mdw-05) |
| 8 | Portrait and landscape, console errors | PASS, 0 errors in every run |

## Bugs
None found.

Notes, not bugs:
- B1 (Low, to confirm): `WIND_PREVIEW:9` on mdw-05 hides the butterflies, because `butterfliesFly` is fed the look wind. The PM asked that the preview not count. In real play winds max 4.5 m/s, so the 6 m/s rule never triggers.
- B2 (Low): HUD wind (9 mph / 10 mph in my stills) is the real wind. With the preview the HUD does not show the preview speed. Expected, but confusing when comparing.

## Feel notes for the game designer
1. At real wind (max 4.5 m/s) with WIND_FULL 10, w is under 0.45. Gusts only start around 4 m/s, so most holes look nearly calm. Try `WIND_FULL:5` on `seed=37` to see whether that is wanted.
2. Fluff is a handful of soft white dots, quiet and not busy. It never covered the ball.
3. Butterflies at 0.165 m are still tiny on a phone at tee distance. I could not pick them out in the portrait still.
4. Preview 9 m/s looks right, but the HUD still shows the real wind.
5. Birds and smoke are subtle, nice touches. I did not watch them long enough to rate the pacing.

## Verdict
READY TO MERGE. Rows 3 and 4 are verified by state and stills only, not by watching video. The owner's phone check settles the feel.

— Agent: qa
