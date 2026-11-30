# QA: SG1 slope grid (PR #182)

SHA 2c60091 (branch dev/SG1-slope-grid). Headless Chromium (software GL), 390x844 and 320x568, LIGHT. Over the 15 min budget (menu-check alone took about 25 min in this container).

| # | Item | Result |
|---|---|---|
| 1 | No console errors on mdw7-the-shelf, mdw7-tilted-putt, h1-green; button and H toggle; off by default; aria-pressed + `.on` class follow | PASS (button tap and H each flip it; `slopeGrid()` on/off matches) |
| 2 | Full shot: grid around the landing marker (21x21 m box); moves with aim (12x right: box key f\|-23\|-217 to f\|4\|-237, marker x -13 to +14); hidden in flight (`shown:false`); back at next aim with the same state (on, shown within 0.1 s) | PASS |
| 2b | Kept across holes in a round (`?set=meadows`, 2 holes) | PARTIAL: hole 1 grid on with H. Hole 2 not played by hand; session-check covers "kept on over 3 loads" |
| 3 | Putt: box covers ball + cup (`p\|-45\|-409\|19\|12`); pulses run downhill; ball, cup and aim dots stay on top | PASS. Pulse direction by code reading: core flow = h[k] - h[k+1], positive = downhill toward +x/+z; shader phase `m - t*v` moves toward +m for v > 0. Consistent. Not compared against live pixels. Screenshot shows ball, aim dots and flag drawn over the grid |
| 4 | `node tools/baseline.mjs check` | PASS (all 19 shots match) |
| 5 | session-check; perf-check mdw-09 | PASS. session-check: slope grid +1 geometry / +1 texture, kept on over 3 loads, off again. perf mdw-09: 32 draw calls, 295k tris at the tee (293k flyover peak), 23.6 MB, ok. The grid is off by default so this is without it; it adds 1 draw call and 396 to 800 tris |
| 6 | `node tools/menu-check.mjs` (alone) | PASS (All 441 checks passed) |
| 7 | 320x568, full shot: Slopes 110-191 px, Landing 12-104, ball icon 244-308, same row, no overlap (53 px gap). Putt: Slopes 88-169, Read 12-82, no overlap | PASS |

## Bugs
None found.

Observation (not a bug): in one run the first sample right after the state turned to `aim` showed `shown:false`; in another run it was shown within 0.1 s. Not visible to a player.

## Feel notes for the game designer
- Readable at phone size on the putt: orange lines on the pale green are clear, the white pulses are crisp, line density is fine at 390 px.
- The flow is thin dashes, not loud, and should not distract during the meter. I only saw still frames, so please feel it live.
- From the tee (about 200 m) the grid is only a 21 m patch round the landing marker, so it helps judge the landing slope mainly when zoomed in or with the landing view. I did not check it visually from the tee.
- Orange is the steep colour on Meadow grass and has good contrast. I did not look at the flat and gentle colours on fairway or rough.

Screenshots: reviews/qa-screenshots/sg1-mdw7-tilted-putt-390.png (putt, 390), sg1-shelf-320.png and sg1-putt-320.png (320).

Verdict: READY TO MERGE (round persistence only covered by session-check, live pulse direction checked by code reading).

— Agent: qa
