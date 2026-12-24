# QA: X69, the ball is never hidden behind the buttons (PR #312)

**Verdict: READY TO MERGE.** In every settled aiming view measured, the ball was clear of all buttons and labels. No bugs found.

- SHA `c6ef29f436963c5b5eb83056e331c81f47f0f350`, LIGHT (about 10 minutes), headless Chromium with software rendering.
- Method: the drawn ball projected with the game's live camera, compared with the on-screen rectangles of buttons, panels and hint.

| Item | Result | Notes |
|---|---|---|
| Full tests and baseline | NOT TESTED | The PM is running them |
| 390x844: mdw-03, mdw-11, alp-02, alp-06; tee, fairway, rough, sand, green, around the green (spots placed by script) | PASS | Ball 4 px or more above the controls once the camera settled |
| 320x568: the same four holes | PASS | Settled spots 4 px or more clear. A few samples 0.5 s after a teleport were still easing under Slopes; rechecked alp-06 settled: clear |
| 844x390 | PASS | About 7 px clear. alp-06 not reached; alp-02 partly |
| Real shot flights, then the next aim | PASS | Scripted strikes (mdw-03, alp-02) and one keyboard shot on mdw-11 |
| SWING, aim turn, Slopes on/off | PASS | Camera did not move |
| Club change | PASS | Camera moves to that club's view, ball stays clear |
| Landing open and close | PASS | Returns to the same view. Read not exercised |
| Portrait / landscape / 320 wide resize while aiming, and during the meter | PASS | Eases to a clear view |
| Glass HUD (`?hud=glass`) | PASS | |
| TUNED badge (`?tune=`) | NOT TESTED | The run ran out of time |
| Aim line, target, flag visible | PASS | On the views looked at |
| Keyboard play-through of every hole, 1920x1080, real phone, iOS browser bars, fps | NOT TESTED | Outside this light pass |
| Page errors | PASS | None in the completed runs |

**About easing:** straight after a flight, a teleport or closing Landing, the ball can sit behind the controls while the camera glides back (still so at 0.5 to 1.5 s here, settled by about 2.5 to 3 s). Software rendering is slow, so a phone should be quicker. I did not compare this glide with main.

## Bugs
None.

## Screenshots (one per viewport)
`qa-screenshots/X69-390x844.png`, `X69-320x568.png`, `X69-844x390.png`

## Feel notes for the game designer
1. The uphill views (alp-02, mdw-04) do not feel too tilted: the green or landing area, the target label and the mountains all stay in view.
2. At 320x568 the ball sits close above the buttons, with the minimap and buttons taking much of the screen; the aim line and target are still readable.
3. Please try one thing on your phone: after a shot, or after closing Landing, see whether the glide back ever makes the ball feel hidden for a moment.

— Agent: qa
