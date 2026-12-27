# QA LIGHT: PR #337 (X70 softer-shot warning, X71 bunker club)

**Verdict: READY TO MERGE.** No High or Medium bugs. Four Low items.

- SHA `06375b8`. Headless Chromium (software rendering, shared and busy machine), 390x844 and 844x390, plus Node sweeps on the real core. About 16 minutes.
- Full tests and baseline: not run here (the caller runs them).

| Item | Result |
|---|---|
| alp-04 (-12, -347), 3 Wood: message, real ball hits | PASS (hits the boulder; 5 Iron is clear; aiming 2° right also clears it) |
| alp2-over-the-peak, 5 Iron: message, real ball hits | PASS (hits the peak; 7 Iron is clear; a very small turn right also clears it) |
| Message kinds: target only, full only, both, tee, ball against something | PASS. Text fits at 390x844 and 844x390; the longest wording also fits at 360x640 |
| Lay-up spot / flag variants of the "target only" message | NOT TESTED in the game (my sweeps found none) |
| Red marker, red label, minimap cross with the message | PASS |
| Club change | PASS (message updates on the next frame in the cases tried) |
| How often it shows | PASS. 7,160 sampled aims: 391 warnings (5.5%), main 387 |
| Bunkers | PASS. Greenside picks unchanged and get out; where the pick changed (mdw-07/08/13, alp-02/05/09 samples) the new club gets out, the old one moved 0 to 5 m |
| Putt and chip | PASS (no warning in the spots tried) |
| Speed, CPU 4x slower | PASS with a note. Warning cost per aim step, median: main 3.1 to 3.9 ms, PR 6.1 to 6.3 ms. Frame time (about 165 ms, rendering-bound here) shows no clear difference. p95 was too noisy to use (31 and 122 ms in two runs) |
| Console errors | PASS (none) |

## Bugs
- **L1 (Low): "use a higher club" often needs more than one step.** alp2-over-the-peak, pick Driver: it says "use a higher club", but 3 Wood and 5 Iron still warn; only 7 Iron is clear. In a sweep, 24 of 40 such messages still warned on the next club. It was never false: some higher club was always clear (0 of 40 without one).
- **L2 (Low): words change back and forth while turning.** scenario=mdw13-oak with the Driver or 3 Wood, hold ▶ past the oak: the message switches between "Played to the green…", "This shot… higher club", "This shot… aim around it" and "At full power…". With 3 Wood over a 40° sweep: 12 changes (main: 1). Driver: 19 (main: 11). alp2-over-the-peak 7 Iron: 6 (main: 1). The red state itself is steadier than the words.
- **L3 (Low, mostly there before): buttons jump 17 px.** At 390x844, when the message goes between one and two lines, Landing, Slopes and the impact ball move up and down (alp2-over-the-peak: 644 to 627 px). The meter, aim buttons and SWING stay put. Main also jumps when its warning appears; the PR adds more switches between one-line and two-line messages (L2).
- **L4 (Low): "aim around it" alone although a higher club would clear.** 7 of about 60 sampled "both / target" warnings.

## Are the words clear?
Yes. "Played to the green, this shot hits the big boulder (43 yd): aim around it or use a higher club" reads naturally and tells the player what to do.

## Feel notes for the game designer
1. The red label over the ball's line shows the full-power distance (for example "216 yd"), while the message talks about a softer shot and a hit at "43 yd". The two numbers can look unrelated.
2. In the "target only" case the player is not told that a full-power swing would get past. That is fine as advice, but a player who swings hard will see the warned shot "work".
3. "Use a higher club" can mean two or three clubs higher.
4. Past a tree line, the sentence changes more than the player needs; the red colour alone tells most of the story.
5. The bunker pick is a clear improvement: the old pick often left the ball in the bunker.

## Screenshots (one per viewport)
- `reviews/qa-screenshots/x70qa-390.png`
- `reviews/qa-screenshots/x70qa-844.png`

## Not covered
Real phone and real frame rate; hand play of a whole hole (frequency came from scripted sweeps); shaped shots; wind; lay-up and flag "target only" wording in the game; the dev's "up to 0.15 s late" delay was not timed separately.

— Agent: qa
