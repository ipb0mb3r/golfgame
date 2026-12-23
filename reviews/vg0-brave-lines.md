# VG0: does the brave line pay?

Task VG0, measured on main (the hole data is the same before and after #299). No game, hole or test files changed.

## The answer in one table

"Strokes" = average strokes to finish the hole when the tee shot goes down that line. Lower is better. A gap under about 0.1 is a tie.

| Hole | Review's claim | Verdict | Key numbers (distance left to the pin after the tee shot, strokes) |
|---|---|---|---|
| mdw-12 | Driver clears the lake, 3 Wood and 5 Iron get wet | **Confirmed** | Water: 3 Wood 96%, straight 5 Iron 54%, long Driver 0%. Long Driver 232 m, 4.21. Lay-up 7 Iron 345 m, 4.60 |
| mdw-18 | A straight Driver on the suggested line hits the oak | **Partly** | Aimed at the hole's marked landing spot: 48% hit a tree. The aim the game gives you on the tee: 10%. Left of oak 202 m, 3.90. Right 194 m, 3.92 |
| mdw-08 | Cutting over the wood gains only about 30 m, most lines hit leaves | **Confirmed** (leaves: only the straight-over line) | Safe 3 Wood 110 m, 3.60. Past the wood 83 m, 3.90. Over the wood 90% hit trees, 4.80 |
| mdw-14 | High shelf and low side leave about the same | **Confirmed** | Low side 157 m, 3.88. Shelf edge 159 m, 3.95. Deep shelf 190 m, 4.16 |
| mdw-07 | The high shelf gains nothing | **Confirmed** | Middle 158 m, 3.92. Shelf 163 m, 4.05 (12% sand) |
| alp-02 | Left, middle, right leave about the same | **Confirmed** | Left 152 m, 3.92. Middle 144 m, 3.79. Right 144 m, 3.78 |
| alp-07 | The high line gains little over the low one | **Partly** | High (game aim) 156 m, 4.04. Low 146 m, 3.92. Low hits the green more (58% vs 48%), with 0% water |

## How this was measured

- 200 tee shots per line, full power. Every line got the same 200 sets of wind and mistakes, so lines compare fairly.
- Mistakes: the third click is off by up to 0.06 of the meter either way, power by about 4% (the same player as `tools/hole-study.mjs`).
- Wind: any direction, 0 to 5.5 m/s.
- After the tee shot, the study player finishes the hole: it takes the game's own aim, club and flag power, with the same mistakes.
- Cross-check: a "thinking" player that also tries other clubs and aims for later shots, on a few lines (20 to 50 rounds per line).
- I chose the lines after trying every tee aim in 4-degree steps with Driver, 3 Wood, 5 Iron and 7 Iron.

Cross-check results (thinking player, safe against brave, strokes). Small samples, so only gaps of 0.3 or more are solid on their own:

| Hole | Safe | Brave | Rounds | Same conclusion? |
|---|---|---|---|---|
| mdw-12 | lay-up 4.70 | long Driver 4.30 | 20 | yes |
| mdw-18 | left of oak 3.92 | right of oak 3.90 | 40 | yes, a tie |
| mdw-08 | 3.58 | 3.68 | 50 | yes, no gain |
| mdw-14 | 3.86 | 3.84 | 50 | yes, a tie |
| mdw-07 | 3.92 | 4.00 | 40 | yes, no gain |
| alp-07 | 4.10 | 4.05 | 40 | yes, a small gain at most |

alp-02 was not cross-checked.

## What the simulated player cannot tell us

- It does not aim off for wind, shape the ball (impact point) or use part power off the tee.
- Its follow-up shots do not look for trees, so a bad angle behind a tree may be judged too harshly or too kindly.
- It cannot say whether a line is *visible* or tempting from the tee, or whether it is fun. That needs a playtest on the phone.
- The suggested fixes below are **not tested**. Each needs this measurement again after the change.

## Hole by hole

### mdw-12 (the lake)
**What a player experiences:** the two "sensible long" clubs drown. The long Driver to the right is safe and best (on the green in regulation 98% of the time, birdie or better 74%). The 7 Iron lay-up the game picks is dry but costs about 0.4 strokes and leaves 345 m. So the careful player is not forced into water, but is punished for any club between 7 Iron and Driver. A Driver aimed straight is also dry (4.45).

**Smallest fix to try:** move the lake about 40 m further from the tee, so 3 Wood and 5 Iron stop short of it and the Driver has to decide. Check the second shot afterwards, since the carry gets longer.

### mdw-18 (the oak)
**What a player experiences:** with the aim the game gives you, the oak is rarely hit (10%). A player who turns toward the marked landing spot hits it about half the time (4.04 against 3.91). Going right of the oak saves only 8 m and nothing on the score, so there is no real choice. The 3 Wood is clearly worse (4.34).

**Smallest fix to try:** move the marked landing spot and play line a few metres left of the oak (or the oak a few metres away from it). Making the right side worth it (the review asks for 25 m) is a second, bigger change.

### mdw-08 (the wood)
**What a player experiences:** cutting past the wood does get you closer (83 m against 110 m), but 29% of those drives end in sand and the score is worse (+0.30). The thinking player narrows the gap to about +0.1 (3.68 against 3.58), still no gain. A smaller cut lands in sand 42% of the time and ties. Aiming right over the wood hits trees 90% of the time.

**Smallest fix to try:** take away or move back the sand that catches the cut (the far edge of the second leg), so a good cut leaves a clean short pitch. Lowering the wood alone would not help the line that already gets past it.

### mdw-14 (the two levels)
**What a player experiences:** upstairs and downstairs feel the same: 157 m and 159 m, and the green is hit slightly less from upstairs (66% vs 72%). The thinking player finds them equal (3.86 and 3.84). Further left just lands in rough.

**Smallest fix to try:** let the shelf fairway run on about 25 m further than the low side (the review's idea), so upstairs gives one or two clubs less.

### mdw-07 (the hillside)
**What a player experiences:** the drive that does reach the shelf stops no closer (about 5 m further) and risks the sand in the bank below. The brave shot is slightly worse, not better. The 3 Wood to the shelf is worse again (4.25). The angle does not make up for it: the green is hit less often (68% vs 84%).

**Smallest fix to try:** remove or shift the bunker in the bank, and move the shelf 25 to 30 m nearer the green.

### alp-02 (the ridge)
**What a player experiences:** middle and right are the same shot with the same result, and left is a little worse. Far right is a real mistake (18% water, 4.45). There is nothing to choose.

**Smallest fix to try:** make the deep front-left bunker guard more of the green from the middle, so only the right side gets an open approach. The review's three terraces would be the bigger version.

### alp-07 (the hay slope)
**What a player experiences:** the low line already pays a little: 10 m shorter than the game's own aim and more greens hit. The score gain (0.12) is right at the edge of what 200 rounds can show. It carries no risk: the creek was never found on that line. Much further left is rough and no gain.

**Smallest fix to try:** bring the creek about 10 m closer at the low landing (the review's idea), so the small reward has a risk. Lowest priority of the seven.

## Feel notes for the game designer

- mdw-12 is the one that will feel unfair: picking the "safe-looking" mid club ends in the lake.
- On mdw-07, mdw-14 and alp-02 the hole text invites you to be brave, and nothing rewards it. Players will learn to hit down the middle every time.
- mdw-08 is a trap rather than a gamble: the brave shot looks good on distance and still scores worse.

— Agent: qa
