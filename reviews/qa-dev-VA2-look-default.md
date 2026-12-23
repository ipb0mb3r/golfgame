# QA Light: PR #303, VA2 "the new look is the default"

**Verdict: READY TO MERGE.** No High or Medium bugs. Two Low notes, neither blocks.

- Tested: `b04f582` (branch `dev/VA2-look-default`)
- Environment: headless Chromium (software WebGL), served locally, 390x844 unless noted
- Level: LIGHT, about 16 minutes. fps here (2 to 4, several pages at once) says nothing about a phone.
- No page or console errors in any page that loaded.

## Holes opened
- Flyover (two frames each, not the whole flight) and tee: mdw-02, 04, 05, 06, 08, 10, 11, 12, 14, 15, 17, 18; alp-02, 03, 05, 07, 08, 09. With the holes the dev and PM opened, that is every mdw and alp hole.
- Also: mdw-01 (look, biome, badge, aim toward OB), mdw-09 (quality 0 and 3), mdw-06 (played out), a `?set=meadows` round over holes 1 to 4.

## Results
| Item | Result | Notes |
|---|---|---|
| FULL=1 node --test, baseline | NOT TESTED | Run by the PM (1271 pass, 19 match); not repeated, as asked |
| New holes: groves, landmarks, land edges, horizon seams | PASS | In the frames seen: aim line, flag and landmarks clear; no tree in a building or fence; no seam or hard colour edge |
| Edge of play readable, hole and small map | PASS | Dark rough against yellow is very clear. Aim dots, labels and flag read well |
| Aim line over the yellow | PASS | Turns blue when the shot goes OB, which shows well on yellow (see note 2) |
| Oval tee | Low bug | BUG-1 |
| TUNED badge 390x844, 320x568, 568x320 | PASS | Swing, club and control boxes identical with and without it; long list cut with "…" or fits at 568 |
| `?tune=LOOK:0` | PASS | Dark land (#315a24), dark small map, badge says LOOK 0 |
| `?hole=mdw-01&biome=alpine-day` | PASS | Alpine land colour (#2c5b26), no yellow |
| One hole to the end | PASS | mdw-06: one real keyboard swing, then scripted putts, to the result screen |
| Round, hole to hole | PASS | mdw-01 to 04: horizon, clouds and trees change and reload; yellow stays |
| Quality 0 and 3, mdw-09 | PASS | 292k / 37 draws and 228k / 34; same look, no missing horizon or groves |
| Desktop 1920x1080 | PASS | mdw-01 tee only |
| `tools/menu-check.mjs` | NOT TESTED (stalled) | Killed at 200 s (exit 124). It was in `teeOff` (line 74, waiting for state `intro`), called from the menu-path loop (line 94). No check lines had printed |
| A full play-through of every hole by keyboard | NOT TESTED | Not possible in the LIGHT budget |

## Bugs
**BUG-1, Low. The tee's painted-over corners still say "Tee box".** Seen on mdw-01; the code does this on every hole.
- Steps: open `?hole=mdw-01`, then in the console `const b=__golf.ball; __golf.place(b.x+3.1, b.z+3.5)`.
- Expected: what the ground shows matches the lie. Actual: the ball sits on ground painted as rough, and the screen says "Tee box · easier timing".
- Reaching a corner in real play needs a very short shot backwards or sideways off the tee, so it will almost never happen. The lie favours the player.
- Screenshot: `qa-screenshots/VA2-bug1-tee-corner-390.png`

**Note 2, Low (not reproduced as a problem).** On the small map the yellow aim line would be faint where an in-bounds shot crosses yellow land, as on a dogleg. Straight from the tee the OB line is blue and clear. Worth a look on the phone.

## Feel notes for the game designer
1. The yellow fields do a lot of work: you can see at once where the hole ends, even on the small map.
2. The groves with gaps feel more like countryside than a hedge, and the windmills show through nicely.
3. On some mountain holes (alp-08 most of all, also the end of the alp-07 flyover) one very large grey-teal mountain face now fills much of the sky. It looks flatter and gloomier than the holes with white peaks.
4. The oval tee looks softer and more natural than the box.
5. On mdw-15 and alp-03 the camera still looks almost straight down for a moment after you skip the flyover before settling behind the ball. It settles fine; I did not compare it with main.

## Screenshots (one per viewport)
`qa-screenshots/VA2-view-390-mdw-01-aim-left.png`, `VA2-view-320-tag.png`, `VA2-view-568x320-tag.png`, `VA2-view-1920.png`

— Agent: qa
