# Meadow props: build spec (VA3, owner picks 2026-12-23)

Eleven pieces in three sets for Buttercup Meadows, so each hole feels like its own place through shapes, never through colour. The reference geometry is `pieces.js` beside this file: `PIECES[id].build()` gives parts in the big-props format (`{ positions, indices, w, lo, hi }`, colour = mix(slot lo, slot hi, w)), in metres at 1×, foot centre at the origin, front facing +z. Triangle counts and sizes below are measured from that file.

— Agent: artist

| Image | What |
|---|---|
| `01`–`05` | round 1: options A, B, C per set (shapes in `options.js`) |
| `06-chosen-set.jpg` | the chosen set close up, with colour tests in the Island and Alpine sets |
| `07-on-the-holes.jpg` | the chosen set on holes 1, 11, 13, 16 and 18 |

The pictures are the real game with the pieces slipped in (`rig.cjs`, jobs in `jobs2.cjs`). Balls do not hit anything in them.

## 1. The owner's picks
Hay **A** (round and soft) · walls **A** (dry stone, red-roofed gate) · oak and stump **A** (wide umbrella, hollow stump) · trunk **C** (hollow log) · flowers **B** (poppies and daisies).

| Piece id | Triangles | `size` | Drawn size, w × d × h (m) | Footprint radius (m) | Kind |
|---|---|---|---|---|---|
| `haycock` | 150 | 1.8 | 7.2 × 6.9 × 5.4 | 3.6 | big prop, beyond OB |
| `roundBale` | 240 | 1.8 | 3.5 × 4.4 × 4.5 | 2.6 | big prop, beyond OB |
| `baleStack` | 960 | 1.8 | 13.7 × 3.5 × 12.2 | 7.0 | big prop, beyond OB |
| `hayCart` | 784 | 1.8 | 11.1 × 6.2 × 10.6 | 5.7 | big prop, beyond OB |
| `stoneWall` (`WALL`) | 170 per 4 m at 1× (post 10 + span 160) | `FENCE_SCALE` 1.5 | 6 m per segment, 2.4 high | – | **fence look**, beyond OB (§4) |
| `wallEnd` | 110 | 1.5 | 8.3 × 3.8 × 2.4 | 5.3 | big prop, beyond OB |
| `wallStile` | 268 | 1.5 | 6.0 × 4.0 × 3.6 | 3.1 | big prop, beyond OB |
| `fieldGate` | 189 | 1.6 | 13.8 × 3.9 × 10.0 | 7.2 | big prop, beyond OB |
| `greatOak` | 616 | 1.5 | 35.5 × 30.7 × 21.5 | 18.2 | natural, **may be in play** |
| `hollowStump` | 190 | 0.9 | 5.4 × 5.7 × 2.5 | 3.2 | natural, **may be in play** |
| `hollowLog` | 256 | 0.8 | 15.3 × 4.7 × 5.2 (body 3.5 high) | 7.9 | natural, **may be in play** |

Hole `scale` range for all: 0.9–1.15. Every piece is under the 1,500 limit.

## 2. Shapes in words
- **haycock:** two rounded 10-sided tiers, like the game's trees, dark at the foot and light on top.
- **roundBale:** a 12-sided drum lying along x, bevelled rims, a ring pattern on both ends, two dark twine bands.
- **baleStack:** six bales, 3-2-1, their round ends facing the front (+z). It is flat: turn the front to the player.
- **hayCart:** a four-wheel wagon with ladder ends and red hubs, a soft heap of hay, a pitchfork. Its long side faces the front.
- **stoneWall:** two courses of big blocks and a row of leaning cap stones. **wallEnd** falls away toward +x into loose stones. **wallStile** is a wall panel with wooden steps on both sides and a post.
- **fieldGate:** two stone pillars, a timber frame, a low red roof, a pale sign with three buttercups.
- **greatOak:** a flared trunk, three limbs in view, five flat crowns making one wide umbrella, a swing with a red seat.
- **hollowStump:** flared roots, a pale rim, a dark hollow, a little moss.
- **hollowLog:** a fat trunk lying along x, open at both ends with pale rims, two branch stubs, moss.

All flat-shaded toon, double-sided, fogged, like the other big props.

## 3. Slots → palette keys
| Slot | Key | Used for |
|---|---|---|
| `hay`, `hayLow` | **`hay`, `hayLow` (new, optional)** | light and shaded hay |
| `twine`, `dark` | `trunk` | twine, shaded wood and bark, hollows |
| `wood` | `wood` | light side of wood and bark |
| `red` | `roof` | gate roof, wheel hubs, swing seat |
| `stone`, `stoneTop` | `rock`, `propSnow` | stones, pillars, the sign |
| `sun` | `propA` | the buttercups on the sign |
| `leafLow`, `leafTop` | same names | crowns, moss |
| `cut` | `path` | pale cut wood |

**Why two new keys:** no existing key is hay-coloured in every set. `subAccent` is right in the meadow but magenta on the Island. Add them to `OPTIONAL_PALETTE_KEYS` with **fixed defaults** `hay: '#ffc21a'`, `hayLow: '#c58a52'`, like `cowCoat`. No set has to change. The hay is a warm golden brown, darker than the yellow land (`land` `#faee60`).

## 4. The wall is a line
Lay `stoneWall` with the **fence** system (`scenery.fences: [{ id: 'stoneWall', points }]`), so it follows a slope and turns corners. `WALL` in `pieces.js` has the two parts: `post` (one tall joint stone) and `span` (x from 0 to 1), spacing 4 m. At 1.5× that is about 28 triangles per metre: **keep a hole under 60 m of wall** (about 1,700 triangles).

`fieldGate`, `wallStile` and `wallEnd` are single big props placed in line with it. The line leaves a gap for them: 14 m for the gate, 6 m for the stile. A wall line ends where a `wallEnd` starts (its solid side is −x).

## 5. Motion
Only the **swing** moves. `greatOak` has a second part, `swing`, built about its own top. Its place on the tree at 1× is `(6.4, 6.7, 0.8)` (`PIECES.greatOak.pivot.swing`).
- It turns about its local x axis: angle = A × sin(2π t / 3.6 s), A = 0.05 rad in calm air up to 0.16 rad in a strong wind.
- Hold it still off screen, and with reduce motion on. Cost: one extra draw call.

Nothing else moves. The oak's crown and trunk are one part, so please do not apply the treetop sway to it.

## 6. Solid parts (in play)
Sizes are as drawn, at hole `scale` 1; multiply by `scale`.

| Piece | Solid | Centre | Radius | Height |
|---|---|---|---|---|
| `greatOak` trunk | upright cylinder, as for today's trees | the foot (x, z) | 1.9 m | 0 to 15.6 m |
| `greatOak` leaves | today's leaf ellipsoid, centred on the trunk top | 15.6 m up | 16 m across the ground | 10.2 m tall (10.5 to 20.7 m) |
| `hollowStump` | upright cylinder with a flat top, no leaves | the foot | 1.5 m | 0 to 2.1 m |
| `hollowLog` | **lying cylinder with flat ends** | axis 1.65 m up, 7.6 m to each end | 1.8 m | top at 3.45 m |

- **Oak:** in today's format `{ type: 'tree', trunkR: 1.9, trunkH: 15.6, canopyR: 16, canopyH: 10.2 }`. There is about 10 m of air under the leaves, so a low shot passes beneath. The limbs and the swing are not solid.
- **Log:** the axis runs from local x −7.6 to +7.6. In the world, local +x points to (cos turn, −sin turn) in (x, z). Treat it as solid all through: the hollow, the stubs and the moss do not count. Bark should take speed off the ball, like a tree trunk.

**Changed in VP2** (PM on PR #315: "what you see is what the ball hits"), so a ball never lies inside the drawn wood:
- **Roots** are round bars that slope into the ground (`roots` in `pieces.js`), and the same bars are solid: oak six, 0.6 m thick to each side, out to 4.05–4.5 m; stump five, 0.4 m, out to 2.6–3 m. The trunks stand on a straighter foot between them. Numbers: `NATURALS.roots` in `src/core/config/physics.js` = the ones in `pieces.js` × the drawn size, so change both together.
- **The log's ends are flat and solid to the last centimetre** (half length 7.6 m), as drawn; its body is round and even (radius 1.8 m, 12 sides), with the pale rims joined to the bark.
- Fit at the ground, measured against the drawn triangles from all round: the ball is at most 0.12 m inside the wood or 0.15 m short of it (`tests/naturals.test.js`). Moss is soft.

## 7. Suggested spots (the course designer decides)
Coordinates are given where a picture shows the spot; holes 2, 7, 10 and 14 are ideas that were not pictured (hole 3 is in picture 01). "Added" counts the props only.

| Hole | Props | How it differs from the others | Added triangles |
|---|---|---|---|
| **1** | gate (−27, −138, turn 0.5) with a wall line both ways, a stile, two broken ends | the only gate on the course: "you enter here" | ~1,400 |
| **2** | one long wall on the outside of the first leg in place of the rail fence, one stile | a single line, no buildings | ~1,700 |
| **3** | six haycocks in an arc beyond the green | haycocks only: the hay is still loose | 900 |
| **7** | one lone bale beyond OB at the foot of the slope, below the cows | a joke: it rolled down | 240 |
| **10** | the hollow stump near the tee, a short broken wall where the wood begins | old and overgrown | ~600 |
| **11** | the hollow log (−13, −192, turn 0.4) | the only log | 232 |
| **13** | the great oak (−46, −178, turn −0.3), the stump (−25, −158) | one giant alone | 775, in place of six oaks |
| **14** | one bale stack on the high side | the hay is gathered, not yet loaded | 960 |
| **16** | five bales and the cart on the field to the left, in place of the cows and their fence | the working field | ~2,000 |
| **18** | cart, stack, two bales, one haycock behind the green under the windmill, in place of the six flags | everything has come home to the mill | 2,374 |

Story of the round: loose haycocks (3) → a runaway bale (7) → the stack (14) → the field being loaded (16) → home at the mill (18). **Nothing on mdw-09**, which is near the 300,000 budget.

**Things found while making the pictures**
- **The gate cannot be seen right beside hole 1's tee on a phone**: the view is only about 24 m to each side at 100 m. In the picture it stands 140 m ahead, and the land outline on the left is pulled in (points `[-44, -178], [-18, -146], [-17, -100], [-22, -48]`) so that the spot is out of bounds. That narrows the rough there.
- **Holes 3 and 18** need the forest's trees cleared behind the green (`forest.clear`), otherwise they hide the hay.
- **Hole 11:** the hollow log is short, so the right side is open. **Owner's pick:** the log replaces the left front bunker and the **right front bunker stays** (picture 07).
- Keep the log's right end left of the line to the flag: it is 3.5 m high and the aiming camera about 2.6 m up.

## 8. Flowers beyond OB
Yellow buttercups vanish on the yellow land. Owner's pick: **poppies (`propB`) and cream daisies (`propSnow`)** there, 45 per hectare each. Buttercups and a few reds stay in the green rough. This is already written in `src/biomes/meadow-day.js` in this PR (data only).

## 9. Requests for dev
1. **Add the pieces** to `LIBRARY.bigProps` and `bigPropShapes.js` with the ids, sizes, slots and counts above, and the two optional palette keys (§3). The artist then adds the ids to `meadow-day`'s `bigProps` and `fences`.
2. **`stoneWall` as a fence look** (§4). It needs a triangle limit of 170 per segment; today's test allows 100.
3. **OB rule:** big props and fences must stand outside the OB *stakes' box*. Walls and the gate need the **real OB edge** instead (every part on `ob` ground, plus a margin), or they can never be near a tee. Please keep the box rule for the windmill.
4. **Pieces in play:** `greatOak`, `hollowStump` and `hollowLog` are obstacles, not scenery, so they belong in the hole's `obstacles`: the oak as a tree with its own look, the stump as a trunk without leaves.
5. **VG5, the lying collider** for `hollowLog`: the capsule in §6, plus the aim warning and a minimap mark of the right shape.
6. **Shadows:** a prop's painted shadow is a circle as wide as its footprint. That is far too big for the log, the stack and the wall. They need a long, narrow one.
7. **The swing** (§5).

## 10. Done when
- Each piece matches `06-chosen-set.jpg` and its count above; a test keeps them within the limit.
- A dev test set shows all eleven beyond OB, and the three natural ones in play.
- A ball bounces off the log, the stump and the oak's trunk, and is slowed by the oak's leaves.
- The course designer has placed them and every hole is still under 300,000 triangles.
