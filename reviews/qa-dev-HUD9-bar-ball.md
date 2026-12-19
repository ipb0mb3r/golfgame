# QA: dev/HUD9-bar-ball (PR #284: HUD9a power bar, J9a sparkle / pulse, HUD10a impact ball)

- **SHA tested:** a1a2e8b6364a8d4f866e83f50a4f6d7197b6d588 (origin/dev/HUD9-bar-ball, includes the pulse fix). Compared with origin/main.
- **Env:** headless Chromium (Playwright, software WebGL), local http servers (branch + main), seed 7.
- **Level:** LIGHT (35 min budget). **Time:** about 35 min.
- PM's FULL / baseline / menu-check not re-run (PM did them). I ran `node tools/session-check.mjs`: ok.

| # | Item | Result |
|---|---|---|
| 1a | Bar geometry at 320x568, 568x320, 390x844, 844x390, 1280x800, Paper + Glass, mdw-01 + alp-01, lies tee / fairway / rough / sand | PASS (80 / 80 combinations): bar 12 px, marker 3 px, numbers 25 / 50 / 75 / 100 present, 9 px, inside the frame, no overlap with each other or the bar; target strip left / width within 1 px of the sweet zone; sun ▲ centred on the perfect line; strip on the bar. Sweet width follows the lie (320 px: tee 24.7, fairway 20.5, rough 14.4, mdw sand 12.3, alp sand 8.2 px) |
| 1b | Putt (green, auto putter): strip, ▲ and sweet hidden | PASS (all 20 viewport / hud / hole combinations; numbers stay) |
| 1c | "NO POWER" readable at 320 px | PASS (looked at it: white caps on the red bar, legible; hint above says it too) |
| 1d | Marker coming back never hides the target | PASS by layout: strip + ▲ sit under the track (target top >= bar bottom in every case), look checked at 320 and 568 |
| 1e | Real keyboard swing the same as main | PASS: real Space for click 1, then scripted marker values (see note). Same events (start, power, runon, turn, accuracy) and the same stop point on main and branch (0.4, -168.8 for power 0.75 / acc 0) |
| 2a | Sweet-zone hit: strip flash + 6 sparkles | PASS (SWEET:0.2 and default tune acc 0.02: flash class, 6 sparkles). A miss (acc -0.12, default tune): no flash, no sparkles |
| 2b | Sun ring pulse only on full-power click | PASS: power 0.98 -> pulse; MAX! grace click (power MAX=1) -> pulse; power 0.6 / 0.7 with the marker running on to the top -> no pulse; miss -> no pulse |
| 2c | Reduce motion -> only the flash | PASS (`data-motion=reduce`: flash yes, sparkles 0, pulse 0) |
| 3 | HUD10a ball: curve / high / low same as main | PASS: 6 points (centre, left, right, high, low, high+right) x 20 combos: caption identical to main, `data-curve` / `data-height` match the caption, SVG present, ball never overlaps the meter, club or minimap, on screen |
| 3b | 568x320: no arrow, left of the minimap | PASS (Paper + Glass, both holes) |
| 4a | No console / page errors | PASS (all runs) |
| 4b | Seeded testHit on mdw-01 rests as main | PASS: 5 shots (0.8/0, 1/0, 0.6/0.1, 0.9/-0.12, shank) identical to main |
| - | Rough / sand power click at the cap with no MAX! | NOT TESTED (by the rule only value >= 0.97 or a MAX! click pulses; a click at a 0.85 cap with the marker below it gives no pulse) |

**Note on method:** a headless software renderer is too slow to click a marker at 0.98 by hand. For the power / accuracy clicks I set the marker value and clock in the page, then sent a real `KeyboardEvent` (Space) through the game's own listener. Click 1 was a real Playwright key press.

## Bugs
None found.

Minor observations (not bugs):
- OBS-1 (Low): on a rough / sand lie the cap is 0.85 / 0.75 / 0.5, so a "full" click there only pulses via a MAX! grace click (the PM's rule). A player who clicks right at the cap before the marker turns gets a sparkle but no ring. Fine if intended.
- OBS-2 (Low): the PR text says the 568x320 ball is the 64 px footprint of ball A; it measures 58 px (the same ball size on every viewport). It fits and overlaps nothing.

## Feel notes for the game designer
1. The thin white marker plus the mint strip below the bar is much easier to read than the old pill: you can watch the marker come back and still see exactly where to click.
2. The 25 / 50 / 75 / 100 numbers are small (9 px) but readable even on a 320 px screen; they give the bar a "ruler" feel.
3. The sparkle and flash only show on a good click, so they work as a reward; the sun ring on a full-power click is a nice little second reward but it only shows on a really full click (or MAX!), so it feels rare.
4. The new ball with the curved sun arrow says "this will curve left / right" at a glance, better than the caption alone; on small landscape phones the caption only is shown (no arrow), which is a bit less clear.

## Verdict: READY TO MERGE

— Agent: qa
