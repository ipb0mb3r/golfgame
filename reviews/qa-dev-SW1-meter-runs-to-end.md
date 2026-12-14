# QA report: PR #230 SW1 (meter runs on to the end)

- SHA tested: 84be62ee2c1acab6d2ae8e01ace97ac280fdefd6 (dev/SW1-meter-runs-to-end)
- Environment: headless Chromium (Playwright 1.63, software GL), local http.server, Node 22. Level: LIGHT. About 25 min.
- Method: software GL renders ~4 fps at 1080p, so timing tests ran with the render call stubbed (game logic and the real clock untouched, ~62 fps). Swing clicks were `keydown Space` events sent in-page at chosen meter values (and real Playwright key presses / `tap()` on #swingBtn for the touch and first-pass checks). Screenshots used real rendering (phone one has the 3D canvas stubbed, UI only). Shot power read by wrapping `play.swing`.

## Results
| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test` | PASS 1047/1047 |
| 1 | `tools/baseline.mjs check` | PASS all 19 shots match |
| 2 | mdw-01 full shot: power -> runon to top -> turn -> accuracy; ends the shot | PASS (power click 0.511: marker ran to 0.99, turned, 3rd click at -0.006 took the shot) |
| 2 | Power mark stays at the set power during run-on | PASS (#powerMark shown at the set power from click 2 to the shot; screenshots) |
| 2 | Shot power = set power | PASS (set 0.617 -> swing power 0.617; 0.511, 0.319 same) |
| 2 | Space during run-on ignored (no accuracy, no cancel) | PASS (phase stayed `runon`, strokes unchanged; also by tap on phone) |
| 3 | Capped lie (h3-rock, cap 0.9) turns at the cap | PASS (max marker value 0.896 on rock, 0.991 on an uncapped hole; grace click on rock gives power 0.9). h1-bunker and h1-pond-carry have cap 1 in this build (not capped), they behave as uncapped |
| 4 | No 2nd click -> MAX! grace click works | PASS (click 0.07 s into grace -> power 1) |
| 4 | Past grace -> NO POWER mini shot | PASS (power 0.15, outcome topped) |
| 4 | No click at all -> cancel, no stroke | PASS (outcome cancel, strokes 0) |
| 4 | Shank (no 3rd click) | PASS (outcome shank, acc -0.2, power kept, 1 stroke + the next lie shown) |
| 5 | Putt (h1-green): 2 clicks, no run-on | PASS (click 2 -> phase done, state roll, acc 0) |
| 6 | `tune=METER_RUN_ON:0` old behaviour + TUNED badge | PASS (marker back at once after click 2; badge "TUNED · METER_RUN_ON 0") |
| 7 | Touch 390x844: 3 taps on SWING | PASS (runon, tap ignored, 3rd tap shot, stroke 1), no console errors |
| 7 | How to Play shows new text | PASS ("...and the marker runs on to the end of the bar, then comes back...") |
| 8 | Timing numbers | see below |
| - | Full play-through of every hole, other viewports, fps | NOT TESTED (Light) |

## Timing (item 8), power about 30 %, from click 2 until the marker is back in the accuracy zone (value <= 0.045)
- New (run-on): 1436 ms (click 2 at power 0.308)
- Old (METER_RUN_ON 0): 237 ms (click 2 at power 0.312)
- Maths check: (1 - 0.3 + 1 - 0.045)/1.15 = 1.44 s. The wait after click 2 is (2 - power - 0.045)/1.15 s: about 1.4 s at 30 %, about 0.9 s at 100 %.

## Bugs
None found.

## Feel notes for the game designer
1. A low-power shot now makes you wait about 1.4 s after click 2 (was 0.24 s). A chip feels like it has a long pause where you must stay still; a driver at full power waits under 1 s, so short shots are now the slow ones.
2. The white power mark staying on the bar is clear. During the run-on the moving marker passing the mark and carrying on to the end reads naturally as "power locked".
3. Pressing Space/tapping during the run-on does nothing, silently. A nervous double-tap on phone is harmless, but there is no sound or flash to say the tap was ignored.
4. The hint text on phone changes to "Power set! Wait for the marker to come back for ACCURACY", which tells the player what to do during the pause.
5. Click 1 to the accuracy window: a 30 % chip takes about 1.7 s, a full drive about 1.8 s. They are now nearly the same, which may feel more even.

## Verdict
READY TO MERGE

— Agent: qa
