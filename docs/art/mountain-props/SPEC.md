# Mountain props: build spec (VA4, owner picks 2026-12-26)

Twelve pieces in three sets for Edelweiss Peaks, so each hole feels like its own place through shapes, never through colour. The reference geometry is `pieces.js` beside this file: `PIECES[id].build()` gives parts in the big-props format (`{ positions, indices, w, lo, hi }`, colour = mix(slot lo, slot hi, w)), foot centre at the origin, front facing +z. **All sizes are already the drawn size, so the library `size` is 1.** Triangle counts, sizes and the fit in §5 come from `node docs/art/mountain-props/check.mjs`.

— Agent: artist

| Image | What |
|---|---|
| `01`–`03` | round 1: options A, B, C per set (shapes in `options.js`) |
| `04-picks-on-the-holes.jpg` | the cableway and the rocks, close up and on holes 1, 5, 6, 9 |
| `cabins-moving.mp4` | the moving cabins on hole 1, at double speed |
| `05-hut-mix.jpg` | round 2: huts with or without hay |
| `06-huts-and-village.jpg` | the huts on holes 2, 7, 8, the village on 9, the cliff on 6 |
| `07-hole-2-stones.jpg` | hole 2, three choices for the rocks (C picked) |
| `08-hole-4.jpg` | the boulders on hole 4 |
| `11-rocks-in-the-game.jpg` | MP2: the artist's rocks (top) and the same rocks in the game |

The pictures are the real game with the pieces slipped in (`rig.cjs`, jobs in `jobs2.cjs`, sheets by `sheets.py`). They are mock-ups: balls hit nothing in them, and the placement rules were switched off.

## 1. The owner's picks
Rustic look · cableway **A** (timber and stone) with **moving cabins** · rocks **A** (round and fat) · huts **mix 2**: the A-frame, a log hut, stacked firewood, the pointed church · the **rocky peak** (`crag`) on hole 2 · boulders at hole 4's creek. The tall stone (`needle`, rounds 1 and 2) is **out**: it looked like a concrete pillar. He disliked the hay on poles and the onion dome, so there is **no hay on the mountain**: hay stays special to the meadow.

| Piece id | Triangles | Drawn size, w × d × h (m) | Footprint radius (m) | Kind |
|---|---|---|---|---|
| `mountainStation` | 428 | 18.4 × 20.0 × 16.8 | 13.6 | man-made, beyond OB |
| `valleyStation` | 600 | 28.7 × 20.0 × 16.8 | 20.8 | man-made, beyond OB |
| `pylon` | 168 | 13.6 × 5.0 × 28.5 | 7.1 | man-made, beyond OB |
| `cabin` | 156 | 4.5 × 6.3, hangs 8 m below the cable | – | hangs on the line (§4) |
| `boulder` | 240 | 18.0 × 12.8 × 10.5 | 10.3 | natural, **may be in play** |
| `slab` | 70 | 14.2 × 14.1 × 2.5 | 7.3 | natural, **may be in play** |
| `crag` | 459 | 15.2 × 10.4 × 14.6 | 8.2 | natural, **may be in play** |
| `cliff` | 486 | 26.7 × 13.1 × 16.5 | 14.1 | natural, **may be in play** |
| `aFrame` | 138 | 16.4 × 10.2 × 11.6 (with its flag) | 11.1 | man-made, beyond OB |
| `logHut` | 438 | 11.4 × 11.8 × 10.6 | 7.6 | man-made, beyond OB |
| `woodPile` | 720 | 14.4 × 5.0 × 6.2 | 7.6 | man-made, beyond OB |
| `chapel` | 266 | 12.2 × 19.8 × 32.6 | 11.4 | man-made, beyond OB |

Hole `scale` range: man-made pieces 0.9–1.15; rocks 0.6–1.15 (the pictures use 0.65 to 1.1, and 0.6 for one boulder). Every piece is under the 1,500 limit.

## 2. Shapes in words
- **mountainStation:** a chalet on a stone base, open at the front (+z), with a big red cable wheel inside and a round red and white sign in the gable.
- **valleyStation:** the same house with a lower waiting room on its +x side, a bench and a clock on a post.
  *Changed in MP1 (dev), so the cabins glide in instead of sinking through the stone:* the base is open at the front between two stone sides, a dark doorway stands behind the wheel, the wheel is a little smaller (2.8 m) and 1.3 m higher.
- **pylon:** *(MP1: the cables hang 0.75 m farther out, the top beam is 10 m and the two small braces are steeper, so no hanger or cabin touches the timber.)* two leaning timber legs on a stone foot, two cross beams, a brace, a small shingle roof. Its wide side is x, so the cables run along z.
- **cabin:** a square red cabin, a band of windows, a white roof, a steel hanger.
- **boulder:** one ball-shaped rock with moss on top and two small stones beside it. **slab:** a low round table. **crag:** a rocky peak, wide at the foot, four mossy steps up to a point, two low stones beside it. **cliff:** six fat columns, three high at the back and three low in front.
  *Changed in MP2 (dev), so a ball always rolls off:* every flat top rises a little to one point, on a ledge toward the taller stones behind it; the slab's rim is 2 m and its middle 2.45 m high; one front column of the cliff stands 0.5 m farther back.
- **aFrame:** roofs down to the ground, one window with flowers, a red flag with a white cross on a pole.
- **logHut:** log walls on four mushroom-shaped stone feet, stones on the roof, two windows with flowers, wooden steps.
- **woodPile:** three rows of cut logs, ends to the front, under a sloping roof.
- **chapel:** white walls, a grey roof, a tower with a golden bell and a tall red spire.

All flat-shaded toon, double-sided, fogged, like the other big props.

## 3. Slots → palette keys
All keys exist in every set, so nothing new is needed.

| Slot | Key | Used for |
|---|---|---|
| `rockLow`, `rock` | `bank`, `path` | shaded and light rock. A **warm** grey, so it stands out from the blue-grey peaks (today's `rock` key would blend in) |
| `pale`, `white` | `propSnow` | slab tops, church walls, cabin roofs |
| `moss`, `mossLow` | `leafTop`, `leaf` | moss, flower box leaves |
| `wood`, `dark` | `wood`, `trunk` | timber, shaded wood, door openings |
| `roof`, `steel` | `roof` | shingles, the cabin's hanger |
| `inside` | `indoor` | the dark doorway inside a station: a dark brown, the trunk colour made darker *(MP2; it was `shadow`, the mountains' own blue-green)* |
| `red` | `accent` | cabins, wheel, sign, flag, flowers, spire |
| `gold` | `subAccent` | bell, cross |
| `glass` | `glass` | windows |
| `cut` | `path` | cut ends of the firewood |

## 4. The cableway is a line
Suggested data: `scenery.cableway: { towers: [{ id, x, z, turn }, …], cabins: 8 }`. The towers are the stations and pylons in order.

- **Cables:** two, one on each side. Each tower holds them at `HANG[id]` = [half the gap, height, z] in its own frame: stations `[3.2, 10, 9]`, pylon `[5.75, 25.5, 0]`. Join each cable to the nearer side of the next tower, so the two never cross.
- **Sag:** between two towers the cable hangs 3.5 % of the span lower in the middle: `y −= 0.035 × span × 4t(1 − t)`.
- **Drawing:** a dark line 0.32 m thick (`#3a4650` in the pictures; pick a palette mix), four-sided, about 20 pieces per span, all merged into one mesh. No shadow.
- **Cabins (owner: they move):** evenly spaced on one loop, down one cable and up the other, at **4 m/s**. Each faces along the cable and hangs straight down. One instanced mesh, one draw call.
- **The turn at the end of the loop must never be seen.** It happens inside a station, or at an extra tower out of sight. *(MP1: a line that ends at a pylon now runs on and fades out by itself.)* **Hole 6 needs one more tower** behind the hill: in the picture its line ends at a tower one can see.
- Hold the cabins still with reduce motion on.
- Nothing on the line stops a ball.

**If the dev wants to build it in two steps:** first the cables with cabins hanging still in good places, then the movement. The shapes and the data stay the same.

## 5. Solid parts of the rocks
> **Built in MP2 (dev), tighter than asked:** the ball hits the drawn faces themselves. Each stone is convex and its solid is the space behind its faces, so the difference is 0 (2 mm with the sums), on the sides, the rims and the tops, at any turn, scale and slope. The table below is the plan the stones are cut from. A changed stone must stay convex (tested). No ball rests on a rock: it rolls off. The fit figures below are the artist's, from before.

Metres at scale 1, in the piece's own frame (`SOLIDS` in `pieces.js`); multiply by the hole's `scale`. All are kinds the game has: a ball like today's boulder, and an upright post with a flat top like the hollow stump. **No new kind of solid is needed**, but posts must come in other sizes than the stump's.

| Piece | Solids: (x, z), radius, height |
|---|---|
| `boulder` | balls: (0, 0) r 6.2, middle 4.0 up · (7.2, 2.8) r 2.5, 1.6 up · (−6.4, 3.4) r 1.8, 1.1 up |
| `slab` | post: (0, 0) r 7, rim 2, middle 2.45 |
| `crag` | posts: (0, 0) r 5, top 4.6 · (−1, −0.6) r 3.9, top 8.4 · (−0.3, −1.2) r 2.8, top 11.8 · (−1.2, −1.4) r 1.7, top 14.4 · (4.6, 1.8) r 3, top 2.8 · (−4.8, 2.4) r 2.4, top 2 |
| `cliff` | posts: (−8.8, 0) r 4.4, top 13 · (−1.4, −0.6) r 4.8, top 16 · (6.8, 0.2) r 4.6, top 14 · (−5.2, 4) r 3.1, top 7 · (2.8, 4.1) r 3.3, top 8.4 · (10.6, 3.4) r 2.8, top 6 |

- **Fit, measured on the sides:** the drawn rock is at most 0.36 m inside or 0.30 m outside its solid; the `crag` is looser, 0.58 / 0.42 m. That is looser than the meadow's log and stump (0.12 / 0.15 m), because these rocks are three times bigger with flat faces. If the reviewer wants it tighter, use more sides.
- **Not checked:** the rims on top (the drawing is slightly rounded there), and rocks standing on a slope, where they must follow the ground.
- A ball can come to rest on the slab, the crag's ledges or the cliff. Please check that it can be played from there, or let it roll off.

## 6. Shadows
`cliff`, `woodPile` and `pylon` are long or thin and need the narrow shadow (the meadow's `LONG_PIECES`). All three lie along x, as that rule expects. The others keep the round one. For the `boulder` and `crag`, use the big stone's radius, not the whole footprint.

## 7. Suggested spots (the course designer decides)
Checked at 390 × 844 from the shot named. "Trees" = what had to go in the pictures (`forest.clear` in `jobs2.cjs`). None of these spots has been run through the OB rules yet.

| Hole | Props, (x, z), turn, scale | Seen from | How it differs | Trees |
|---|---|---|---|---|
| **1** | mountain station (17, 14, 2.94); pylons (58, −235), (46, −350), (34, −470), (22, −600), turn 0.1; 8 cabins | tee: the line on the right. The station is beside the player, so only the flyover shows it | the ride you just left | along the line, 14–18 m wide |
| **2** | A-frame (26, −434, −0.2, 1.15); crag (−40, −394, 0.3) | approach from (−4, −232) | one lonely hut, one rocky peak | behind the green |
| **3** | nothing new; take the tall chalet away | – | water leads here | – |
| **4** | boulders (24, −402, 0.5, 0.65) and (−3, −404, 2.4, 0.6) at the creek, (40, −432, 1.2, 0.8), (−34, −352, 3.6, 0.8); no chalets. **They stand in play, either side of the shot over the creek, so the hole study must be run again** | lay-up (2, −342) and drive (4, −262) | a rock gate over the water, no huts | none |
| **5** | boulders (37, −160, 0.4, 1.1), (60, −140, 2); slab (21, −146, 0, 0.7) in place of the three rock patches | (2, −66), over the corner | the only rock field, in play. | the pines at (24, −146) and (22, −124) |
| **6** | pylons (78, −120, 0.15), (55, −268, 0.12), (38, −410, 0.12) and one more out of sight; 6 cabins; no chalets. The cliff: §8 | tee: right of the shot | the cable car passes by | along the line, 18 m wide |
| **7** | log huts (−20, −480, −0.25, 1.15), (−98, −476, 0.4, 1.15); firewood (−44, −478, 0.1, 1.15) | approach from (14, −262) | a small farm on the slope | behind the green, 34 m wide |
| **8** | church (−120, −322, 0.8) | tee and approach, left of the green | one spire above the trees | round the church; one pine still hides part of it on the approach |
| **9** | valley station (−47, −562, 0.9); pylons (30, −590, 1.3), (130, −625, 1.3), 5 cabins; church (−104, −560, 0.5); A-frame (−128, −546, 0.7); log hut (4, −556, −0.2); firewood (22, −552, −0.3); chalets (−78, −592, 0.4), tall (56, −572, −0.5) | approach from (20, −385) | everything together: you have arrived | behind the green, 24 m wide |

Chalets then stand only on hole 9, as the owner wants. Story of the round: leave the cable car (1) → the lonely hut (2) → the rock gate over the creek (4) → the rock field (5) → the cable car passes (6) → the farm (7) → the church (8) → the village and the valley station (9).

**Triangles:** the tee and approach pictures drew 148,000 to 273,000 in total, hole 9 the most. That is one view, not the budget check: run `node tools/tri-estimate.mjs` once they are placed.

## 8. The cliff on hole 6 waits for a camera fix
A real cliff needs steep ground (`-19 * ss(12, 36, -z)` in place of `140`) with three cliff pieces in a row: (−26, −31), (0, −33), (26, −31), turned to the green, scale 1.15. It looks right from below (picture 06), but **from the tee the aiming camera then looks down at the ground**. The guest artist met the same problem. Cliffs beside today's slope were tried too: they can't be seen from the tee and the trees hide them from the green.

So: keep hole 6's ground as it is until the camera can handle a steep edge. The steeper ground also changes play and the flyover, so it needs its own hole study.

## 9. Requests for dev
1. **Add the pieces** to the library with the ids, sizes and slots above. The artist then adds the ids to `alpine-day`.
2. **The cableway** (§4): cables and moving cabins.
3. **Rocks in play** (§5): `boulder`, `slab`, `crag`, `cliff` as obstacles with their own look, each made of several balls or posts, with the aim warning and the right mark on the minimap.
4. **Man-made pieces** keep the real OB edge rule (`ob: 'edge'`), as the meadow's do: the station stands right beside hole 1's tee.
5. **Narrow shadows** (§6).
6. **The tee camera above a steep edge** (§8). Can wait.

## 10. Done when
- Each piece matches `04` and `06` and its count above; a test keeps them within the limit.
- A dev test set shows all twelve, the rocks in play and one cableway with moving cabins.
- A ball bounces off every rock where the rock is drawn.
- The course designer has placed them and every hole is under 300,000 triangles.
