# Pocket Links design review

## The golf is good. The game around it is thin.

Pocket Links has a real golf game in it. The swing asks for skill, the lies and slopes matter, and the screen is calm. Most small golf games never get this far.

What is missing is everything around the shot. The game forgets a round if you put the phone down, keeps only a best score per course, and gives you no reason to choose today over any other day.

Three rules also work against its own depth. From close range a hard putt makes reading the green unnecessary, the swing has a cliff edge between perfect and poor, and the safest tee shot is almost always the longest one. Two of the three are one-line changes.

## Ten changes, in this order

Small = tune or rearrange, medium = a new screen or rule, large = a new system.

1. **Save the round, and offer “Continue”** (Medium). Closing the page, or a phone that clears the tab, loses everything up to hole 18. By my estimate that is up to 25 minutes of play. Save after every shot, so reopening can’t be used to undo one, and make Continue the big button on the home screen.
2. **Make holing out depend on speed** (Small). The cup swallows a ball rolling fast enough to run about 24 ft past. So from 16 ft you can ignore the slope, aim straight, fill the bar and hole 98%. Lower one setting (cup capture speed) from 3.2 to about 1.8 and reading the green starts to matter.
3. **Remove the cliff in the swing** (Small). On a full drive, 46 thousandths of a second late is perfect and 48 is 14 yards off line. Let the miss grow from zero at the edge of the green zone, then narrow the zone slightly so the game doesn’t get easier overall.
4. **Let a drag on the course aim the shot** (Medium). Dragging sideways is most people’s first try on a phone. Today that starts the swing meter and moves nothing. Drag should aim; a clean tap should still swing. Start the swing when the finger lifts, but keep the second and third taps on the press, so timing stays exact.
5. **Offer short rounds, and a gentle front door** (Small). A course is only a playlist, so three-hole and nine-hole rounds are cheap. Send a first-time player straight to three easy Buttercup holes. Hide the three prototype courses, and let Practice open the real holes.
6. **Make bravery a real choice** (Medium). Full power is the easiest click on the bar and the straight tee line is nearly always right. Give the last tenth of power a narrower accuracy zone. Then rework the tee shots on Buttercup 2, 5 and 8, where the brave line gains nothing.
7. **Drop the ball beside the water** (Medium). A water ball is replayed from the same spot, so the punishment is doing the same shot again. Drop it near where it went in, one stroke added. The mistake costs less and leads to a new shot, as it often does in real golf. Keep replay for out of bounds.
8. **Close the free restart** (Small). Pause, then Restart hole, wipes a bad hole from a scored round and keeps the same wind. It makes the best score and every win against rivals mean little. Give one “mulligan” (a forgiven shot) per nine, marked on the card. Keep free restarts in Practice.
9. **A daily three, and a handicap** (Large). Three real holes chosen by the date, the same for everyone, about five minutes. Beside it, one number that sums up your recent golf and moves after each round. The first is a reason to come back tomorrow, the second a reason to care how you play.
10. **Give the rivals a way of playing** (Medium). They are five names on one dice roll. Give each a pattern you can learn, set their level from your handicap in place of Easy, Normal and Hard, and add one line per hole about what just happened.

## What works, and should be protected

- **The three-tap swing.** It has a rhythm, a pause for nerves, and three ways to fail. Tap times are read from the tap itself, not from the screen’s drawing speed, which is fair on slow phones.
- **No power hint on full shots.** The game tells you the distance and the full carry and leaves the sum to you. That small calculation is the heart of golf. Never add a “suggested power” mark.
- **Lies that change the swing.** Rough cuts power to 85% and shrinks the accuracy window by about a third. You feel the lie in your hands rather than reading about it.
- **Buttercup 17 and Edelweiss 8.** These are the two best risk decisions I tested: a short par 4 you can attack, with water waiting. They are the model for the other holes.
- **Ball shaping.** Hitting low, high or round a tree is optional, easy to ignore, and shown by the aim line. That is the right place for depth.
- **Speed and restraint.** Skip, a flyover that a tap ends, a stroke limit of 10, hints that retire after three swings. Protect all of this.

## Findings by area

### The first five minutes

Good once the ball is in the air, untidy before that.

#### Four taps and a flight before the first swing

Play, Solo, a course, Tee off, then a flyover of about ten seconds unless you tap it away. The first course listed is Edelweiss Peaks, which opens with a 24-yard drop, not the gentle Buttercup. Below them are three courses tagged Prototype.

A new player meets the workshop before the game.

**Do this** (Small). On a first visit, one Play button that goes straight to a three-hole Buttercup round (I would start with 3, 1 and 13). The mode menu appears after that.

#### The words are for a keyboard

On a phone the hint says “click or press Space to swing”.

It is the one line a new player reads, and it describes another device.

**Do this** (Small). On touch, show a pulsing SWING button and no sentence. After it, one word per stage is enough: Power, then Accuracy.

#### Practice is a tester’s list

It offers the three prototype holes and then 141 test spots with titles such as “Hollow left of the bunker”. None of the 27 finished holes is listed as a hole you can choose.

A player who lost to a hole can’t go back and learn it.

**Do this** (Small). Practice opens a course map; tap any hole you have reached. Keep the test spots behind the debug setting.

### The swing

The strongest part of the game. Two adjustments would make it feel fairer and last longer.

#### Perfect, or 14 yards away

The green zone is forgiving inside and brutal at its edge. The chart shows the same full drive at different lateness. In my simulated rounds, smoothing the edge took a middling player from about 1 under to about 7 under on Buttercup, so the zone must shrink a little to compensate.

| Late (ms) | Today (yd off line) | Suggested, before narrowing the zone |
|---|---|---|
| 0 | 0 | 0 |
| 40 | 0 | 0 |
| 46 | 0 | 0 |
| 48 | 14.5 | 0.4 |
| 60 | 18.1 | 5.4 |
| 80 | 24.1 | 13.5 |
| 100 | 30.1 | 21.6 |
| 130 | 39.1 | 33.7 |

A miss you could barely feel is punished like a bad one, which reads as unfair. A slightly better swing also earns nothing.

**Do this** (Small). Start the curve at zero at the zone’s edge. Then tune the zone’s width until scores return to where they were.

#### Full power is the safe choice

The bar allows about a sixth of a second for full power, longer than any other click in the game. Stopping at 75% needs care, and being 50 thousandths of a second out costs about 13 yards with the Driver.

“How hard do I dare to hit it?” should be the most tempting question on the tee. Today the answer is always “all of it”.

**Do this** (Small). Above 90% power, the accuracy zone narrows step by step, down to about 70% of its width at full. Show it on the bar as it happens. No text needed.

#### “Perfect!” only rewards big hits

The word and the rainbow trail need 97% power or more. A flawless pitch at half power says “Nice shot!”.

The delicate shots are the ones worth praising.

**Do this** (Small). Award Perfect for timing in the middle of the zone, at any power.

### Putting

It looks thoughtful, with a slope grid and two views. The rules let you skip all of it.

#### Hitting it hard replaces reading it

I tried 54 positions at each distance, spread over all 27 greens, always aiming straight at the cup. In the real game I also filled the bar from 16 ft and it dropped.

| Distance | Holed today (straight, full bar) | With capture speed 1.8 |
|---|---|---|
| 10 ft | 100% | 0% |
| 16 ft | 98% | 2% |
| 26 ft | 87% | 0% |
| 39 ft | 24% | 0% |

The easiest reliable putt is also the dullest one. The grid, the Read view and the sloping greens can’t matter until this changes.

**Do this** (Small). Lower the cup’s capture speed to about 1.8 and try it by hand. In my test every one of these putts could still be holed with the right aim and a pace just past the mark.

#### Very short putts are chores

From 5 ft, a straight putt at the marked power goes in 97% of the time even with sloppy timing. Each one still takes several seconds.

A step with no doubt in it is waiting.

**Do this** (Small). A ball that stops within about 3 ft is tapped in for you, with the stroke counted.

### Decisions and risk

The holes are drawn with safe and brave routes. The scoring rarely notices.

#### Aim where the game points and hit it far

For a simulated middling player, the best tee shot was within five degrees of the starting aim on 13 of the 14 par 4s I tested. On most of them the longest or second-longest club was best, with almost no penalties.

If the starting position is the answer, there is no decision. This is why holes may start to feel alike even when they look different.

**Do this** (Medium). Point the starting aim at the safe side, and make the shorter route worth about half a stroke when it works.

#### Five brave lines, two that pay

Scores below are the average against par after the tee shot shown. Lower is better. On Buttercup 5, carrying the lake is not worth trying even for a near-perfect player.

| Hole | Brave line | Brave score to par | Usual | Pays? |
|---|---|---|---|---|
| Buttercup 17 | Go for the green | −0.70 | −0.41 | Yes |
| Edelweiss 8 | Driver over the creek | −0.53 | 0.00 | Yes |
| Buttercup 2 | Cut the corner | +0.18 | +0.06 | No |
| Buttercup 8 | Driver toward the wood | +0.02 | −0.02 | No |
| Buttercup 5 | Carry the lake corner | +0.86 | −0.08 | No |

A trap that never rewards you teaches people to stop taking chances.

**Do this** (Medium). Bring the lake’s far bank closer on 5. Open the gap on 2 and the second leg on 8, so success leaves a clearly shorter shot from a good lie.

#### Water makes you repeat, not recover

After a splash, or out of bounds, you are back on the same spot, one stroke worse. A deep-rough lie allows only 30% power, so it is a second fixed penalty.

The best stories in golf are escapes. Repeating a shot is not an escape.

**Do this** (Medium). The water drop in change 7. In deep rough, raise the cap a little for wedges only, so there is a hard but tempting way out.

### Difficulty and its curve

The balance is sensible. The shape of it is flat.

#### Rounds that suit the player, roughly

Three simulated players on Buttercup averaged 8 under, 1 under and 13 over par. That is a healthy spread, from few simulated rounds.

You have room to make putting harder without hurting beginners much.

**Do this** (Small). Retune after changes 2 and 3 together, never one at a time.

#### The course doesn’t build

Averaged over my simulated players, 14, 10 and 15 played hardest on Buttercup, 17 played easiest and 18 fell in the middle. On 18 I found no tee shot that gained anything over the obvious one. These are small samples, so take the pattern, not the exact order.

A round needs a finish you think about before you reach it.

**Do this** (Medium). Make 18 the last big gamble: a real chance of birdie and a real chance of ruin.

### Feedback and reward

The moment of success is well done. Memory is missing.

#### Good shots vanish

There is a rainbow, a small “plonk!” and confetti for a birdie. But a 280-yard drive or a holed 40-footer is never named or kept. The final card shows only numbers.

People retell shots, not totals.

**Do this** (Medium). At the end of a round show one line, “Shot of the day: 38 ft for birdie on 6”, with a replay from the same camera. The line is small; the replay is medium.

#### Your own best has no ghost

The home list shows one best score per course, and none per hole.

“I have never made birdie on 6” is a better reason to play than “best −2”.

**Do this** (Medium). A page for each hole: best score, longest drive, closest approach. A small stamp when you beat one.

### Pace and length

Quick shot by shot. Too long as a single sitting on a phone.

#### Eighteen holes in one breath

I estimate 11 to 14 minutes for nine holes and 23 to 28 for eighteen, with 6 to 10 seconds of thought per shot. Roughly half of that is watching or waiting. Buttercup has no shorter version.

Phones are used in five-minute gaps.

**Do this** (Small). Offer 3, 9 or 18 on every course. Show the flyover only the first time a hole is ever played, then on request.

### Modes and rivals

The leaderboard adds a little tension. The people on it add none.

#### Five names, one dice roll

Rivals’ scores are fixed before you tee off and all use the same spread. Only the average differs. “Huge off the tee, huge in the bunkers” plays exactly like “Plays the percentages”. Bea, the best, wins the rival contest 53 to 60% of the time.

There is nobody to learn, fear or enjoy beating.

**Do this** (Medium). Hank is steady and better in wind. Ottoline swings between eagle and disaster on par 5s. Pip runs hot and cold. Keep it as numbers; only the odds change.

#### The drama is there but untold

In my nine-hole match I led after 4, was tied after 7, then Hank made a 2 on the par-4 8th and beat me. The game said “3rd of 6”.

That was a story, and I only noticed by comparing tables.

**Do this** (Small). One line on the hole card: “Hank made an eagle 2. You are one behind.” Reveal it before the table.

#### Winning isn’t remembered

The game saves your lowest score against rivals, whatever the difficulty. It doesn’t save that you won.

A win on Hard should be worth something tomorrow.

**Do this** (Medium). Record wins per rival. Add a one-against-one match, scored hole by hole. It suits a nine and ends early when it is decided.

### Goals and reasons to return

This is the biggest gap. One saved number per course and mode is all there is.

#### Nothing is different tomorrow

Wind changes each round. The flag never moves, and nothing marks a day, a week or an improvement.

Without change or a goal, the second round is a repeat of the first.

**Do this** (Medium). Two or three flag positions per green, one per day. It is the cheapest new content you can make, because one hole becomes three problems.

#### The right goal is golf’s own

There are no coins or levels, and I would keep it that way.

A handicap (a number for how far over par you usually play) is honest, familiar to golfers, and needs no explaining.

**Do this** (Medium). Average the best 4 of your last 8 rounds, scaled to nine holes. Show it on the home screen with a small line of recent rounds.

## Three directions

### The daily card (recommended)

A quiet habit. You open it with coffee, play three holes everyone else also has today, and see your handicap move a little.

- Needs: Saved rounds, a daily choice of holes and flags, a handicap and a short history.
- Gives up: Long sessions and spectacle. Without a server, friends compare by telling each other or sharing a picture.

### The club season

You against five people you come to know. Eight short events, one-against-one matches, a cup at the end.

- Needs: Rivals with real habits, a season table, more written lines, careful balancing.
- Gives up: Some calm: it brings losing, standings and catching up. It also needs the most writing.

### The yardage book

A golfer’s notebook. You learn 27 holes deeply and fill a page for each with records and small challenges.

- Needs: Hole records, moving flags, two or three goals per hole, a replay of your best.
- Gives up: Pull for casual players. It rewards people who already love the course.

**Why the daily card.** It fits a calm phone game, needs no server, and makes good use of the 27 holes that exist. Take the hole records from the yardage book next. The rivals can grow into a season later if people ask for them.

## What I would not do

- More courses now. Twenty-seven holes are enough; moving the flags gives more for less.
- Coins, unlockable clubs or better gear. They replace skill with grinding and break the honesty of a score.
- Streaks that punish a missed day. This game should never nag.
- A suggested-power mark, an automatic green reader or a tutorial with text.
- Live online play. It needs servers and accounts, and the daily three gives most of the pleasure.
- A new swing. Fix the edges of the one you have.

## Only the owner can answer

- Is an ideal session five minutes or twenty-five? That decides between the daily card and full rounds.
- Should a normal player finish around par, or feel proud of +10? Changes 2 and 3 can be set for either.
- Is losing to a rival allowed to sting, or must it always stay gentle?
- Do you want friends to compare results, even without accounts?

### Watch for this when a real person plays

- Where the thumb goes first on the opening tee, and whether they drag.
- Whether anyone uses Slopes or Read before a putt, now and after the change.
- What they say after a small mistime. “Unfair” means the cliff; “my fault” means it works.
- Whether they ever change the club or aim the game gives them.
- The hole on which they stop, and whether they come back without being asked.

## How I tested, and what I couldn’t

- Played in a headless browser: the menus, seven holes shot by shot with real button presses (Buttercup 1, 3, 6, 17; Edelweiss 1, 3, 8), deliberate misses, out of bounds, putts, and a full nine against rivals to its final card. The nine used the game’s own test hooks after the menus. I slowed the meter so that my script could press in time.
- Measured from the game’s own rules in code: timing, putting, tee shots (30 to 50 tries for each choice), whole rounds (6 to 14 per player type) and 4,000 rival rounds per setting.
- My simulated players are guesses. Their typical timing error is 28, 45 or 75 thousandths of a second. They don’t shape shots or think cleverly, so treat small gaps (under 0.2 strokes) as ties.
- Judgement, not evidence: whether it is fun, what brings people back, and the directions.
- Not checked: sound, real thumbs, touch delay, performance on a phone, and a full eighteen played by hand.

— Agent: guest game designer
