# Course plan: Buttercup Meadows (front nine planned; back nine from the owner's sketches)

> Proposed by the course designer, **approved by Alexis (owner) on 2026-11-24** (text-only talk, kept cheap on purpose). Biome set: `meadow-day`. Built from `docs/HOLE_GUIDELINES.md` and `docs/GENRE_NOTES.md`. Hole ids `mdw-01` … `mdw-09`. Details (exact shapes, hazards, green slopes) are settled in each hole's PR; Alexis plays and comments on each one. The back nine (holes 10–18) gets its own plan later.

## The course (owner)
- **Name:** "Buttercup Meadows" (working name, owner likes it "for now").
- **18 holes**; this plan covers the **front nine**. The back nine will be **harder**.
- **No big idea or gimmick** (owner): "this is a field course with some windmills". Unlike the mountain prototype (the creek), there is no signature hazard; variety comes from the hole shapes, the hills and a few ponds.
- **Ramp:** holes 1–3 are **relatively flat, without being literally flat** (gentle rolls, shaped surroundings). From hole 4 on, **bigger hills and water** come in. Not too hard: the front nine peaks at difficulty 3.
- **Trees:** the Meadow set's trees as they are (round trees and conifers along the fairways, a few in play).
- **Fences** along the OB side are OK. **Pastures** beside some holes (4 and 7), fenced, beyond OB, for **cows later** (the cow piece doesn't exist yet: the set's `bigProps` is only `windmill`; the pasture is built now, cows added when the artist makes them).
- **Tournament props** (tent, feather flags, bench) on **holes 1, 2 and 3**, then light. Hole 18 gets the full dressing as the course's last hole.
- **Windmills** high on hills beyond OB, seen from the tee or the approach, never hiding a shot.

## The plan

| # | Id | Par | Length | Shape | Diff. | Green |
|---|---|---|---|---|---|---|
| 1 | mdw-01 | 4 | ~350 m | Straight, gentle rolls, N | 1 | Big, gentle tilt |
| 2 | mdw-02 | 4 | ~340 m | Curves **left** around a group of trees, E | 3 | One clear slope |
| 3 | mdw-03 | 3 | ~150 m | Simple, slightly raised green, S | 2 | Wide, gentle |
| 4 | mdw-04 | 5 | ~480 m | First real hill: down into a valley, up to the green, W | 1 | Raised |
| 5 | mdw-05 | 4 | ~370 m | Dogleg **right** around a pond, N | 2 | Two-tier |
| 6 | mdw-06 | 3 | ~175 m | Downhill from a raised tee over a dip, E | 4 | Water short-right |
| 7 | mdw-07 | 4 | ~400 m | Along the side of a big slope, S | 3 | Tilts hard (first tricky green) |
| 8 | mdw-08 | 4 | ~300 m | Short, uphill to a hilltop green, W (breather) | 3 | On the hilltop |
| 9 | mdw-09 | 5 | ~520 m | Curves **left** around the lake, N | 2 | By the water, a little raised |

*Diff. (2026-12-13): the label the hole study measured (`node tools/hole-study.mjs`, owner said go); the AI rivals score from it. The planned ramp was 1, 1, 1, 2, 2, 2, 3, 2, 3.*

| # | Safe line | Hero line | Props (outside play) |
|---|---|---|---|
| 1 | Centre/left of the wide fairway | Right side near the tree line, better angle in | Full tournament tee (tent, flags, bench); 2 flags behind the green; a windmill on the far hill behind the green |
| 2 | Out to the right, mid-iron in | Cut close to the trees inside the bend, wedge in | Lighter tournament tee (tent + 2 flags); fence along the OB side |
| 3 | Middle of the wide green | At the pin near a bunker (front-left, right) | Bench + 2 flags at the tee; flags beside the green |
| 4 | Lay up left of the pond on shot 2 | Long 2nd shot past the pond, reach in two | Fenced **pasture** on the left hillside beyond OB (cows later); a windmill above it |
| 5 | Around the pond, longer approach | Carry the pond's corner, short iron in | Trees and fences only |
| 6 | Wide bail-out left (bank, a bunker) | At the pin, water short and right | **Two windmills** on the hill behind the green (the postcard view) |
| 7 | Middle/right: the slope feeds right toward rough and bunkers | Up the high left side: flat lie, clear look | Second fenced **pasture** on the right beyond OB |
| 8 | Iron to the flat at the foot of the hill, wedge up | Driver up the slope near the green; deep bunkers cut into the hill if short | A windmill right behind the green (aim point) |
| 9 | Three shots up the right | Carry part of the lake on shot 2, reach in two | 2 flags beside the green; a windmill across the lake |

## Checks against the guidelines
- **Par 36:** 2 par 3s (3, 6), 5 par 4s (1, 2, 5, 7, 8), 2 par 5s (4, 9). No par 3 at hole 1 or 9.
- **Lengths** inside the ranges (par 3 120–210 m, par 4 285–440 m, par 5 460–550 m; raised for the back nine by owner rule L24: par 3 130–230, par 4 300–470, par 5 480–590). Par 5s are reachable in two only on the hero line.
- **Pacing:** 1–3 gentle and fairly flat (diff. 1), 4–6 introduce hills and water (2), 7 the first test (3), 8 a breather (2), 9 the front-nine finale (3). No two jumps in a row.
- **Shapes:** straight (1), curve left (2, 9), dogleg right (5), uphill short par 4 (8), side-slope hole (7). Directions rotate N, E, S, W.
- **Water** only from hole 4, always on the hero side with a dry way around (4, 5, 6, 9). No forced carries.
- **Greens:** a mix: gentle (1, 3), one slope (2), raised (4, 8, 9), two-tier (5), hard tilt (7).
- **No blind shots:** the uphill holes (4, 8) keep the green in view from the landing areas; the raised tee on 6 shows the whole hole; windmills and props stay out of every shot's line.
- **Engine features only:** no new mechanic or piece is needed (cows are art, waiting on the artist; the pastures are fences).

## As built, holes 1–9 (map-study style, 2026-11-25, PR #151; holes 7–9 2026-11-27/28)
The holes were rebuilt after the owner's map study (`docs/course/MAP_STUDY.md`, `docs/course/HANDBOOK.md`): a
clearing in the forest, outlined fairways, a blobby deep-rough layer, bigger bowl bunkers, blob greens. Where the
table above differs, this is what exists.

| # | Par, length | As built |
|---|---|---|
| 1 | 4, 348 m | Fairway leans right, pinches before the green. A lone tree right of the landing zone (lay back short = safe, past it = wedge); the landing bunker removed (owner, 2026-12-01: keep the opener easy). Big feature bunker back left of the green; cup dead centre. Big deep-rough area on the left. Full tournament tee, flags behind the green, windmill. VP3a (2026-12-24): the field gate ahead on the left with a stone wall both ways; the left out-of-bounds edge comes in beside it (z −108 to −196, about 10 m of rough at the narrowest). |
| 2 | 4, 335 m | Bends left; the inside of the bend is rough with two tree clumps and a bunker in the gap (brave = through the gap, 70 m left). Pinch bunkers outside the corner; big lone tree as the safe aim. Deep rough swells into a big area under the left trees. VP3b (2026-12-26): one long stone wall (53 m and a stile) over the bank outside the corner, in place of the rail fence. |
| 3 | 3, 146 m | Tee clearing opening into a round clearing; fairway blob in front; bean green, cup in the right lobe beside a big feature bunker wrapping the right. VP3a (2026-12-24): six haycocks in an arc beyond the green. |
| 4 | 5, 481 m | Two fairways split by a gap of rough (no cross bunker, owner); lay-up fairway runs to the pond; neck up to the raised green ("the small hill into the green", owner likes it). Open view to the pasture (4 cows) and windmill, no trees in front (`land.open`). |
| 5 | 4, 361 m | Dogleg right round a **big lake** (owner: "a lot bigger"). Brave = carry its corner (~35 m of water); a weak carry is wet. Deep rough and trees close the bail-out right of and above the lake; a knoll on the shore; trees round the lake on the grass. |
| 6 | 3, 188 m | Hilltop tee **~23 m above** a bowl (owner: "much deeper", unlike hole 3). Diagonal kidney green, cup by the water short right; bunkers behind (long back left, pot back right); fairway bail-out short left running under the green. Two windmills behind. Use the ⚑ power (HANDBOOK §4). |
| 7 | 4, 407 m | Owner's pick A (2026-11-27). The ground falls right the whole way (about 9 %, steeper off the right of the landing zone). Brave: a flat shelf on the high left, past a bunker cut into the bank and a clump of oaks. Safe: the middle; a drive down the right is fed into the long low-side bunker or the rough, and from there the approach carries a bunker at the green's front right. Bean green tilting hard (about 3.8 %, 2.8 % at the cup) to the low front right; cup in the upper back-left lobe; a pot behind it. The showpiece (owner): a fenced pasture with 3 cows on a knoll right behind the green, as close as OB + 5 m allows; no trees between the course and the pasture (owner: "so we can see"). VP3b (2026-12-26): one runaway round bale at the foot of the pasture, below the cows. |
| 8 | 4, 306 m | Owner's pick B (2026-11-28, "round the shoulder"), redone the same day (owner: the shoulder patch of fairway "seems unnatural", "way too easy"; his pick A). A clean dogleg left climbing round a hill to a big, gentle green on its top (about 9 m up). Safe: an iron to the corner on the right (≈ 130 m left), a pitch up. Brave: fly the small wood on the shoulder (10 oaks, a deep-rough band through it: owner's sketch file 2026-11-30) with a full, straight Driver onto the second leg (≈ 80 m left); a little short is rough or the corner bunker (bigger toward the second leg, owner: cutting the corner with a Driver is a real challenge), left is the wood, right or long the bunker on the leg's far edge. A deep bunker by the green's right, a feature bunker behind it. A windmill on a knoll beyond the green. |
| 9 | 5, 516 m | Owner's pick A (2026-11-28, "lakeside finale"), redone from his sketch the same day ("the sharp left hook is unnatural"), then from two sketch-tool files (2026-11-29). One long fairway up the right, its drive zone set right, away from the lake (the tee box turns a little right to face it), swelling into a big rounded end at the top that wraps across to the green. Rough with trees between the drive zone and the lake; a big deep-rough area left of it (pulled back from the fairway, L20/L22). The lake kisses the fairway's left edge further up. Safe: lay up in the rounded end (≈ 110 m pitch). Brave: after a good drive, a full 3 Wood of ≈ 205 m over the lake reaches in two; a bit short is the long bunker across the green's front (also where the default second shot ends: never wet), 75 % power or less is wet. A lone tree on a ring of rough in the fairway. Six flags in an arc behind and beside the green (owner: the last hole gets more), a windmill across the lake. X63: `layups: [(4, -400)]`, so the default second shot from the fairway aims at the lay-up, not over the lake (60 seeds: 0 water, 60 fairway; then a 9 Iron from about 106 m reaches the green 60/60); going over the lake is the player's choice. |

## Back nine (holes 10–18)
- **Owner (2026-12-02):** "slightly harder while keeping it easy as a first course". The owner sketches the holes
  in the sketch tool (10, 11 and 12 drawn so far); the owner's sketches are the brief, one hole per PR.
- **Proposed by the course designer (the owner went straight to his sketches; change freely):** difficulty 2–3, never
  higher; harder through slightly narrower landing areas, greens that tilt more often, water on about 3 holes and a
  few more bunkers guarding the short way in. Still: a dry way round every hazard, no forced carries or blind shots,
  the default shot never wet or OB. Par 36 again (two par 3s, five par 4s, two par 5s; no par 3 at 10 or 18). Hole 10
  an easy restart, a breather mid-way, 17–18 build to the finish; the "two terraces" and "climb across the slope"
  ideas below; hole 18 gets the full tournament dressing.
- **Plan for holes 13–18** (course designer, 2026-12-03; the owner said "do the 13", so it stands until changed):

| # | Par, length | Idea | Diff. |
|---|---|---|---|
| 13 | 4, ~335 m | The breather after the lake: a gentle dogleg left round a clump of trees, a wide corner, a big flat green; brave cuts the corner past the clump | 1 |
| 14 | 4, ~420 m | The "two terraces" idea, built as one wide fairway on two levels (owner, PR #212): a high shelf on the left, a bank down to the low right side; green on the high level | 3 |
| 15 | 3, ~170 m | Water par 3, the postcard: flat, the green on a point in a pond on the left, a dry bail-out right; two windmills behind | 3 |
| 16 | 5, ~530 m | The "climb across the slope" idea: curves right and climbs to a green on a shelf; brave cuts the corner over bunkers to reach in two; a pasture with cows | 3 |
| 17 | 4, ~285 m | Short risk/reward: drivable with a big Driver, water guarding the green's front right; safe = iron + wedge | 1 |
| 18 | 4, ~440 m | The finale: long, slight dogleg right, bunkers at the landing, big green; full tournament dressing, 5–6 flags behind the green (L23), a windmill | 4 |

Back nine par 36 (par 3s: 11, 15; par 5s: 12, 16); difficulty planned 2, 2, 3, 2, 3, 2, 3, 3, 3 (measured 2026-12-13: 2, 2, 2, 1, 3, 3, 3, 1, 4); water on 12, 15 and 17, the only
forced carry on 12; all lengths in the L24 ranges (about 3,360 m in all).

| # | Par, length | As built |
|---|---|---|
| 10 | 4, 405 m, diff. 2 | Owner's sketch file (2026-12-02). Drive out to the right to a fat landing zone starting about 160 m out, two bunkers on its left edge; the fairway swings back left and wiggles up to a bean green, a big bunker short left by the cup in the left lobe. The landing zone sits in a shallow dip, the second leg rises to a low crest and falls into a swale short of the green (owner's arrows, kept gentle so the green stays in view). Tournament tee (tent, two flags, bench). Owner: cows close to the tee on the left on a small hill, not hidden by trees: a fenced pasture with 3 cows on a small hill about 58 m left of the line and 165 m out (cows must stay outside the OB box + 5 m, and the box keeps 40 m round the green; owner, PR #208: moved forward so they are almost in the tee view, about 29° off the aim), no trees in between (`land.open`). |
| 11 | 3, 228 m, diff. 2 | Owner's sketch file (2026-12-02), at its full length (owner rule L24 raised the par 3 limit to 230 m; a first build squeezed it to 205 m). A carry over a strip of deep rough in front of the tee, a fairway short of the green, two big bunkers across the green's front with a narrow gap, a pot bunker back right, a bean green up on a gentle rise (about 2 m) with a back lobe, three oaks. Owner: "players can get to the green on the first shot, but barely": a full 3 Wood stops on the front fringe, a Driver needs about 90 % power or more; less finishes in the front sand. Safe: lay up on the fairway, pitch up over the sand. A bench at the tee. VP4a (2026-12-26, owner's pick): the hollow log, the only one on the course, replaces the left front bunker, at (-18, -201), turn 0.3; the right one stays. Long shots that lean left stop against the log, short right is sand, and the line to the flag runs between them. |
| 12 | 5, 540 m, diff. 2 | Owner's sketch file (2026-12-02). A high tee (about 7 m up, owner's arrow); the drive goes down and left to a first fairway that ends at a lake running right across the clearing. Safe: lay up off the tee (the default is a 7 Iron), carry about 25 m of water with the second shot onto the long second fairway (X63 lay-up), then up to the green. Brave: a full Driver from the high tee carries the whole lake (a Driver at 85 % or a full 3 Wood is wet). The second fairway swings back right to the green past a row of six oaks on its right; bunkers either side of the green. Two windmills on hills beyond the left OB. The course's one forced carry (short). **Changed 2026-12-23 (VG1a, owner agreed; VG0 measured that the 3 Wood and 5 Iron drowned and the Driver never did):** the lake moved back about 40 m in the middle and lies at a slant (20 m further on the right, 55 m on the left). The default is now a 5 Iron; a 5 Iron or 3 Wood down the game's line stays dry; a full Driver is the gamble, over the near right end of the lake. The first fairway runs about 3 m down to the water so the lake shows from the landing area. |
| 13 | 4, 335 m, diff. 1 | From the plan (no sketch; owner: "do the 13"). The breather: narrow off the tee, a fat landing zone at the corner on the right, then the fairway turns left to a big, fairly flat bean green. Inside the bend a low knoll with a clump of six oaks. Safe: drive to the corner (≈ 135 m left), a short iron in. Brave: a full Driver over the corner past the clump onto the second leg (≈ 95 m left); 90 % finds the bunker under the corner, further left is the clump. A bunker beyond the corner, one short right of the green, a feature bunker behind it on the left. Owner's sketch file (2026-12-04): a new fairway outline (wider first leg, the outside of the corner pulled in, the second leg along the green's front), a bigger diagonal bunker inside the corner, a long strip of bunker along the outside of the corner instead of the one beyond it, deep rough under the clump, four more oaks. VP4b (2026-12-26, owner's pick): the great oak, the only one on the course, replaces the six oaks of the clump, at (-26, -155), turn -0.3; the hollow stump stands in front of it at (-14, -141). The safe drive is unchanged. A Driver that cuts the corner about 6° left just passes the oak; 8° left a normal one meets the leaves and a low one goes under them; 10° left is the trunk. From behind it after a short drive: a high 7 Iron over it or a low 3 Wood under it. |
| 14 | 4, 420 m, diff. 3 | From the plan (owner: "do the 14"), first built as two terraces; owner on PR #212: "I don't really see the point in the two terraces. What if we would join the two of them together while keeping the slope intact". One wide fairway over two levels: its left side is a high shelf that rises (from about 110 m out) to about 4 m above the low right side, with a bank in the middle of the fairway. A drive landing on the bank rolls down to the right. The green is on the high level, raised a little so the low side sees it, tilting toward the bank. Safe: the low right side (the tee box faces it), an uphill approach of about 155–180 m onto a green tilting away. Brave: the high shelf (a flat lie, a straight look in). Bunkers: the shelf's left, the low side's right, one on a small shelf short right of the green at the top of the bank, a feature bunker behind it. Owner's sketch file (2026-12-04, the slope unchanged): the fairway's shelf side pulled in near the tee (a 3 Wood no longer reaches the shelf; it takes a Driver), the low-side bunker replaced by a bigger one further up in a notch of the fairway, a bigger bunker at the top of the bank, an oak left of the fairway by the start of the shelf. A windmill on a knoll beyond the green. VP3b (2026-12-26): one bale stack on the knoll beyond the green, in place of the windmill (one of the repeats). |
| 15 | 3, 175 m, diff. 3 | From the plan (owner: "do the 15, try to keep it different from the other par 3s"). The postcard: flat and mid-length (3 is short and raised, 6 drops, 11 is long up a rise), the only par 3 with the water on the left. A diagonal green on a point running back-left into a pond, the cup in its back-left lobe with water on two sides. Safe: the front-right lobe or the fairway short right, a chip (a short safe shot stays dry). Brave: at the pin; 92 % or a pull of about 10 m is wet. No forced carry. Bunkers right of and behind the green; two oaks on the right; two windmills on the hill behind the green. |
| 16 | 5, 510 m, diff. 3 | From the plan (owner: "do the 16"; the "climb across the slope" idea). A flat first leg to the drive zone, then the hole curves right and climbs a hillside (about 9 m) to a green on a shelf, tilting hard toward its front. Safe: lay up round the outside of the bend (the hillside kicks the ball left), an iron of about 120 m up. Brave: from the drive zone a full 3 Wood straight over the shoulder inside the bend onto a pocket of fairway (about 45 m left); 90 % finds the bunker below it. Owner's sketch file (2026-12-05): the pocket is joined to the fairway along the shoulder, and (owner: reaching in two "is maybe too much") a bunker crosses the end of the run-up to the green: only the longest drive and a 100 % Driver carry it onto the green; anything less finds the sand. Owner (2026-12-04): "less like a boomerang": the fairway is one smooth arc curving right the whole way, and only three bunkers are left (below the pocket, short left of the green, above it). Three oaks. A fenced pasture with 3 cows left of the drive zone, in full view. VP3b (2026-12-26): the cows and their fence are replaced by a hay field on the left past the drive zone: the cart and five bales, in view from the tee; five trees at the far left edge are gone. |
| 17 | 4, 280 m, diff. 1 | From the plan (owner: "do 17"). The short risk/reward par 4 from a raised tee (about 7 m). A pond guards the green's front right. Brave: a full, straight Driver along the pond's left edge reaches the green (95 % stops short in the rough; pushed about 4 m right is wet). Safe: an iron to the fairway on the left (the tee box faces it), then a wedge of about 105 m in from the left. Bunkers left of and behind the green and left of the lay-up; two oaks. |
| 18 | 4, 445 m, diff. 4 | From the plan (owner: "do 18"). The finale: a long par 4 home, a slight dogleg right to a big green in a gentle amphitheatre of mounds. Bunkers frame the landing zone: two on the inside of the corner (right), one long left. Safe: the left half of the landing zone; brave: the right half past the inside bunkers (a little shorter in, a better angle); too far right is sand. Owner's sketch file (2026-12-10, "a bit more interesting"): a lone oak in the middle of the landing zone on a small patch of rough (a drive down the middle hits it: pick a side), and one more oak by the fairway on the way to the green. Bunkers left of and front right of the green. Full dressing (L23): the whole tournament tee (tent, three flags, bench), six feather flags in an arc behind the green, a windmill on the hill beyond it. VG1b (2026-12-23): the landing spot, the play line and the tee's own aim are now one line at (−7, −250), left of the lone oak (it was behind the oak, at (5, −250)). VP3a (2026-12-24, owner's prop plan): the six flags behind the green are replaced by the harvest under the windmill: cart, stack, two bales, one haycock. |

## Ideas kept for later holes (owner, 2026-11-27: "keep the other ideas, I like them")
Offered for hole 7 next to the chosen option A (the hillside); the owner wants them used on a later hole (e.g. the back nine).
- **Two terraces:** the fairway splits into two levels with a steep bank of rough between them. The upper terrace
  (one side) is narrow and closer to the green; the lower one is wide and safe but plays up the hill. The green sits
  on the upper level, tilting back toward the bank. Keep it different from mdw-04's split (no gap of rough across
  the hole: the split runs along it).
- **Climb across the slope:** the hole curves and climbs diagonally up a hill to a green on a shelf cut into the
  hillside, tilting hard toward its front. Brave: cut the corner over the rough and bunkers inside the bend. Safe:
  round the outside, where the slope keeps kicking the ball down and away.

## Building notes
- **Phone budget ≤ 300k triangles per hole** (`node tools/perf-check.mjs`); X47: `meadow-day` is heavy on long holes, so check every hole, and on a heavy one (likely 4, 7, 9) use fewer trees, props or fence.
- Props follow `docs/art/big-props/SPEC.md` §4, `docs/art/fence/SPEC.md` §4, `docs/art/tee-props/SPEC.md` §4 and `docs/art/bench/SPEC.md` §4.
- A course playlist `meadow` / "Buttercup Meadows" goes in `sets.js` once the first holes exist (front nine first, 18 later).

— Agent: course-designer
