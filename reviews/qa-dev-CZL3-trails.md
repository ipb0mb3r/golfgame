# QA report: dev/CZL3-trails (PR #265), LIGHT

- SHA: c66fb1f0db82f27fdcf59fff3f7723d313c36cfe
- Environment: headless Chromium (Playwright), software GL (SwiftShader), local http servers, viewports 390x844 and 844x390
- Level: LIGHT. Holes: mdw-01, alp-01, dev-tap-in, test9. Time: about 30 min

| # | Item | Result |
|---|---|---|
| 1 | `baseline.mjs check` | PASS (all 19 match) |
| 1 | `session-check.mjs` | PASS (12 cycles, no growth) |
| 2 | Sameness vs main, seeded testHit (seed 77, 5 shots, no wind) on mdw-01 and alp-01 | PASS (end positions identical to 3 decimals) |
| 3 | Soft ribbon, full shot, portrait + landscape | PASS: cream, thin, tapers, fades after landing; no beam from the tee; ball visible |
| 3 | Ribbon on a chip (S Wedge) | PASS (ribbon, same look as the full shot) |
| 3 | Ribbon on a putt | NOTE: no trail at all on a putt (the trail records flight samples only; a rolling ball draws none). Main also draws no line on a putt (same recording rule); not diffed pixel by pixel |
| 4 | Rainbow on "Perfect!", real keyboard + `SWEET:0.2` | PASS (pastel, glow quad present) |
| 4 | Rainbow on testHit(1, 0) | PASS portrait and landscape |
| 4 | No rainbow on "Nice shot!" (testHit 0.6 / 0.95) | PASS (plain cream ribbon) |
| 4 | No rainbow on putts | PASS by code and by play (a putt has no trail) |
| 5 | Wiggle on `dev-tap-in`, putt 40 % | PASS (flag stays shown after holing, no error). Motion itself NOT measured at real pace, see notes |
| 5 | Wiggle on a chip-in | NOT TESTED (could not find a holing chip in the time) |
| 5 | Bloom bump | NOT TESTED (bloom not inspected in software GL) |
| 6 | `COZY:0`: main's 1-px line, no wiggle (pole stays hidden at the cup) | PASS |
| 6 | `?quality=3` | PASS (loads, ribbon draws, no errors) |
| 7 | hole to hole to quit, no leak, no console errors | PASS (session-check; no page or console errors in any of my runs). My own memory numbers (24 vs 35 geometries) compare different holes, not a leak test |

Note: the "perfect glow" object exists in the scene under `COZY:0` and `quality=3`; it is hidden unless a Perfect shot flies (not a bug, only noted).

## Bugs
None found.

## Feel notes for the game designer
1. Ribbon in portrait: it reads as a soft thin cream thread. Nice and calm, but on the tee shot it gets thin at the far end, almost a hairline. Fine if you want it quiet; if you want the shot to feel "drawn", raise `TRAIL_WIDTH`.
2. Rainbow: the colours flow and are clearly different from the cream ribbon, but on a phone it is narrow. The glow round the ball is hard to see against the bright sky. A Perfect shot reads mostly from the "Perfect!" text; a wider rainbow would add the wow.
3. Wiggle at the putt camera: the pole moves only a few pixels at the base and the cloth is above the view. Frames I caught showed about 3 px of sideways movement at mid-pole on a 390 px wide screen. It is subtle; I think the 0.16 rad is too small for the putt view. The card ("Eagle!") also covers the cup within about 1 s.
4. A putt shows no trail at all, so the reward on a short putt is only the flag and text.
5. Swiftshader cannot run at game speed (about 750 ms per screenshot), so the 0.6 s wiggle and fade timings were judged from frames, not from live feel. The owner should judge on the phone.

## Verdict
READY TO MERGE (no bugs; wiggle size and rainbow width are tuning questions for the owner).

— Agent: qa
