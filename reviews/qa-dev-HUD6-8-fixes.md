# QA: dev/HUD6-8-fixes (PR #280)

- SHA: 328a700. Level: LIGHT, about 20 min. Env: headless Chromium (Playwright), python http.server, hasTouch, 390x844 / 844x390 / 568x320 / 320x568 / 1920x1080. Levels: mdw-05 (single hole), meadows round.
- Not re-run (PM did): FULL node --test 1194 pass, baseline 19, menu-check 653/653.

| # | Item | Result |
|---|---|---|
| 1a | Pause -> Settings opens Settings over paused game (390x844, 844x390, 568x320) | PASS |
| 1b | Sound Off, HUD style Glass, Reduce motion On apply at once (settings + body data-hud) | PASS (390, 844) |
| 1c | Back and Esc both return to pause menu; focus lands on the Settings button | PASS |
| 1d | Resume after the detour: plays on, state `aim` | PASS |
| 1e | Esc spam x8 and fast Settings/Esc taps: no stuck or doubled screen (only `pause` or nothing visible; Esc on pause resumes, as designed) | PASS |
| 1f | Settings from the start menu: Back and Esc return to the main menu | PASS |
| 2 | 320x568 pill reads "H#/N · Par N"; worst case "H18/18 · Par 5" fits (scrollWidth = clientWidth, ends 189 px, minimap starts 248 px); 390 and 1920 show "Hole 18/18 · Par 5" in full | PASS |
| 3 | 568x320 impact ball x 326-390, minimap x 479-556: left of it, no overlap; 844x390 and 390x844 unchanged (ball right-aligned under the minimap column) | PASS |
| 4 | Console errors: none (all runs). HUD6: meter looks as on main | PASS (no console errors; meter not pixel-compared, only eyeballed no change in code path) |
| - | Real hole name check: "long-name hole" has no effect on the pill (title has no name) | n/a |

Notes: 568x320 settings Back / Esc / resume / Esc spam were run, "fast taps" on 568x320 not run (844x390 and 390x844 done). The 320 single-hole link (`?hole=`) shows "Hole H5 · Par 4" (no "/N"), which fits.

## Bugs
None.

## Feel notes
1. Pause -> Settings -> Back feels natural; focus returns to the Settings button, so keyboard users are not lost.
2. Esc while on the pause menu resumes the game, so a fast Esc spam after Settings can resume instead of staying paused; fine, but a player mashing Esc may be surprised.
3. "H5/18 · Par 4" on a narrow phone reads clearly.

## Verdict: READY TO MERGE

— Agent: qa
