# Course designer handbook

> What the first real course (Buttercup Meadows, holes 1–6, 2026-11-24/25) taught us, for the next course designer.
> **Read in this order:** this file → `docs/course/MAP_STUDY.md` (how good holes are shaped) → `docs/GENRE_NOTES.md`
> (the owner's rules, **L1–L21** in §6d) → `docs/HOLE_GUIDELINES.md` (lengths, fairness MUSTs) → the course's plan
> (`docs/COURSE_PLAN_MEADOW.md`). Where they disagree, the newest owner rule wins (GENRE_NOTES §6d, then MAP_STUDY).

## 1. Working with Alexis (owner)
- **Ask for his ideas first**, then give options **A / B / C with a recommendation**. Short, plain messages; he has a
  BI/data background, not a programming one.
- **Keep it cheap** (owner token rules, 2026-11-24): plans in text; **1–2 pictures per PR** (the minimap is usually
  enough); never re-open an image to look at it again; short PR text.
- **Sketch-tool link on your branch (owner, 2026-12-05):** whenever you push a hole (or a change to one), give him a link
  that opens **your branch's version** of the hole in the sketch tool, so he can redraw on it without waiting for a merge:
  `https://raw.githack.com/ipb0mb3r/golfgame/<your branch>/tools/sketch/index.html?hole=<hole-id>`
  (e.g. `…/golfgame/course/mdw-16/tools/sketch/index.html?hole=mdw-16`). It works because the tool loads the hole files
  next to itself; the hole must already be listed in its course's `index.js` on the branch. Write `index.html` in full
  (raw.githack has no folder index). Put it in chat **and** in the PR next to the play links. After a new push,
  raw.githack can show the old version for a few minutes. His drawings stay on his device until he exports the JSON.
- **He merges hole PRs himself.** Open the PR and stop; **don't message the PM**. No QA per hole: one QA pass on the
  whole course at the end. Your own checks stay (§4).
- **He sketches on minimap screenshots** (a red/orange/blue/yellow shape on our map). Turn the sketch into hole
  coordinates (§5) and follow its idea closely: his sketches are the brief. Since 2026-11-29 he can also send a
  sketch-tool file (`docs/course/SKETCH_FORMAT.md`). Either way the shapes **don't have to match exactly** (owner, L22):
  keep the intent, shape it with the rules, and say where you differ.
- He often batches comments ("don't change yet, I'll drop comments"): wait for "go", then list what you will do.
- Rules he gives are **for every hole from then on**: write each one into GENRE_NOTES §6d (next free L-number) in
  the same commit, and add a test when it can be checked (tests/meadow.test.js has examples).
- Several holes per PR is fine when he asks (holes 1–3, then 4–6); give him a link **per hole** and a round link.

## 2. The hole kit (`src/holes/kit/`, `makeCourseHole`; Meadow wraps it as `makeMdwHole` in `src/holes/meadows/course.js`)
Everything is hole data: no engine change. A field left out keeps the old behaviour, so Mountain 9 stays bit-exact
(`tests/terrain-exact.test.js`). Copy any Buttercup hole (`src/holes/meadows/mdw-0N.js`) as a starting point. **A new hole = its file in the course folder + one line in that folder's `index.js`** (holes in playing order; since L3 `sets.js` imports courses only). Its test spots go in the folder's `scenarios.js` (2–3 per hole; ids unique across every course) and its par / length / difficulty in the folder's `plan.js` (TL4: so two course designers never edit the same file).

**A new course** (TL4), e.g. Alpine in `src/holes/alpine/`:
1. `course.js`: wraps the kit's `makeCourseHole` with the course's biome (the kit has no default) and intro (copy `meadows/course.js`). The intro's steps, blurb and tagline are **your design notes: players don't see them on the hole cards** (HC1, owner: the player finds the hole out himself), so don't write them for players. Only the Practice list shows a tagline, and it lists only the prototype holes.
2. The holes, `alp-01.js` …, and `index.js`: `export default { id, name, tag?, dir: 'alpine', holes: [...], scenarios }` (copy `meadows/index.js`).
3. `scenarios.js`: `export default { 'alp1-…': { hole: 'alp-01', … } }` (copy `meadows/scenarios.js`).
4. `plan.js`: `export default { par, biome?, lengths: { 3: [lo, hi], 4: …, 5: … }, minLength?, holes: { 'alp-01': [par, length m, difficulty] } }` (copy `meadows/plan.js`).
5. One line in `COURSES` (`src/holes/sets.js`; newest first = first on the menu).
6. Your own `tests/<course>.test.js` for the key shots (copy `tests/meadow.test.js`).
7. Regenerate (don't hand-edit): `node tools/modulepreload.mjs` (index.html), `node tools/tri-estimate.mjs --write`, `node tools/hole-study.mjs --write`. The biome set is the artist's (`src/biomes/`); v2 shots are added by the owner (guarded file).

| Field | What it does | Notes |
|---|---|---|
| `layups: [{ x, z }]` (optional) | **Lay-up aim points** (X63). When the straight line from the ball to the green centre crosses water or OB, the default aim of a full shot is the nearest lay-up point ahead of the ball (closer to the cup, ≥ 30 m away); the auto club reaches it. Going for the green is the player's choice (aim by hand). | Dry ground (validated), where the next shot has a clear line to the green. Not for the tee shot. mdw-09. |
| `land: { pts }` | The playable **clearing** (closed outline, Chaikin-rounded). Outside it is OB, painted dark, filled with scenery forest. | Keep the OB box (`ob`) around it: props and fences are checked against the box (walls and the gate against this outline itself, §2b), and the stakes stand on it. |
| `land.deepBand: { w, wob, seed }` | **Deep rough layer** just inside the clearing's edge (owner L20), width `w`·(1 ± `wob`). | `w: 7–8, wob: 0.75` gives 2–14 m. |
| `land.deepJoin` | How round (m) the join between the layer and a `deepRoughs` blob is (default 18; L21). | |
| `land.open: [blob]` | **No trees** (edge clumps or scenery forest) inside: keeps a view open (mdw-04's pasture). | |
| `land.forest` | Scenery-forest density factor outside the clearing (default 1.6). | |
| `fairwayShapes: [{ pts }]` | Fairways drawn as **outlines** (closed, rounded): pinch, swell, lean, split. Several shapes = separate fairways with rough between (mdw-04). | Use these, not `fairways` (centre line + width: tube-like). |
| `deepRoughs: [blob]` | A dangerous deep-rough **area**; merges into the layer with a rounded fillet. | Keep ≥ 13 m from the fairway; never on the green. |
| `green.lobes / wob / rot / blend` | **Blob greens** (beans, kidneys). | Cup in the middle of a lobe (L18) or dead centre sometimes. |
| `blend` on any blob | Lobes melt into **one smooth shape** (L17, L21). | 0.5 for bunkers/greens; 0.8–1.0 for big ponds. |
| `forest: { edgeGap, inset, clump, back: false }` | With `land`: trees in **clumps of 1–3 along the clearing's edge**. | `clear: [{ pts, w }]` keeps a corridor (the brave line) free. |
| `oak(x, z, s)` (`meadows/course.js`, from the kit) | A round tree in play. | Must stand on rough / deep rough, ≥ 2 m from water (a test checks). |
| `TEE_DRESS` (`meadows/course.js`) | Validated tournament-tee spots (tent, flags, bench) for a tee at (0, 0). | |

### 2b. Hay, stone walls and the gate (VP1, DESIGN §8b "Side props"; look: `?hole=dev-side-props`)
Beside the course only, never in play (owner). All in `scenery`; `turn` 0 = the front faces +z (the tee), the long side runs along x.

```js
scenery: {
  // all of these: up to the real edge of `land`, every part out of bounds + 0.5 m (also inside the OB stakes' box)
  bigProps: [
    { id: 'haycock', x: 21, z: -180 },
    { id: 'roundBale', x: 12, z: -179, turn: 0.8 },   // turn it so a round end shows
    { id: 'baleStack', x: -26, z: -183 },             // flat: turn its front to the player
    { id: 'hayCart', x: 7, z: -181, turn: 0.3 },
    // the gate and the wall's loose pieces, in line with the wall
    { id: 'fieldGate', x: -7, z: -147 },              // needs a 14 m gap in the wall line
    { id: 'wallStile', x: 9, z: -147 },               // needs a 6 m gap
    { id: 'wallEnd', x: 21, z: -147 },                // 3 m past the line's last point; falls away toward +x (turn: Math.PI for −x)
  ],
  // the wall itself is a fence line; one entry per unbroken piece, a corner = one more point
  fences: [
    { id: 'stoneWall', points: [[-34, -123], [-34, -147], [-14, -147]] },
    { id: 'stoneWall', points: [[0, -147], [6, -147]] },
    { id: 'stoneWall', points: [[12, -147], [18, -147]] },
  ],
}
```
- With `turn: t` the piece's long side runs along (cos t, −sin t) in (x, z): put the wall's points on that line.
- `scale` 0.9–1.15 (optional). Under 60 m of wall per hole. Triangles: haycock 150, bale 240, stack 960, cart 784, end 110, stile 268, gate 189, wall ~28 per metre.
- An error "would stand in play … the deepRough at (x, z)" means that spot of the piece is not out of bounds: move the piece out, or pull `land.pts` in there.
- Trees in play and the forest can hide them: `forest.clear` for the trees along the clearing, `land.open` for the scenery forest.
- Trees that stood too close to another tree are thinned out **after** `forest.clear`, so clearing one can bring its neighbour back: list `hole.obstacles` before and after, and widen the corridor a little.
- On a phone (390 px wide) the tee view reaches about 13° to each side: the gate needs its whole 14 m inside that.
- A wall is only 2.4 m high, so it is a thin line from 150 m or more. To be noticed it wants a shot from 50–80 m, e.g. behind the green, in front of trees (mdw-10).
- A prop beside the first leg is mostly outside that view. Past the drive zone, on the outside of a bend, it shows from the tee, even 400 m away (the cart on mdw-16), and few shots reach the trees you clear there.

### 2b-2. Mountain huts, the church and the cable car (MP1, DESIGN §8b "Mountain huts and the cableway"; look: `?hole=dev-mountain-props`)
Beside the course only, never in play (owner). `alpine-day` offers them all.

```js
scenery: {
  bigProps: [
    { id: 'aFrame', x: -34, z: -164, turn: 0.3 }, { id: 'logHut', x: -15, z: -164 },
    { id: 'woodPile', x: 3, z: -161 }, { id: 'chapel', x: 24, z: -166, turn: -0.4 },
  ],
  cableway: {
    // in the order of the line; leave out `turn`, the towers then follow the line
    towers: [
      { id: 'mountainStation', x: 62, z: -28 }, { id: 'pylon', x: 58, z: -122 },
      { id: 'pylon', x: 38, z: -212 }, { id: 'valleyStation', x: -68, z: -232 },
    ],
    cabins: 8, // optional
  },
}
```
- **How a line ends.** With a station: the cabins go in and turn inside. With a pylon: the line is *open*, it runs on straight past that pylon by itself and fades out far away. So hole 1 = station, then pylons; a hole the line only passes = pylons alone; the last hole = pylons, then the valley station.
- **The last span aims the run-on:** let it lead away from the course or along its side, never back over it. "would hang over the course", "would stand in play" or "one would still see it stop" past an open end: move the last pylon out, or add one.
- `cabins` counts those between your own towers. The run-on adds more at the same spacing (100 to 150 m of cable per cabin looks right).
- Every tower, and the 16 m strip under the cables (8 m to each side), must be out of bounds. "would hang over the course … at (x, z)" names the spot: move the towers out, or pull `land.pts` in.
- "a cabin would be … m over the ground": the span is too long or there is a rise under it. Add a pylon. Next to a station the cable is only 10 m up, so on level ground keep the next pylon within about 150 m.
- Keep the first bend gentle: a tower may be at most 0.6 rad off either of its spans.
- "would brush the tree in play": clear it with `forest.clear` along the line. The scenery forest steps aside by itself.
- Triangles: aFrame 138, logHut 438, woodPile 720, chapel 266, stations 428 / 600, pylon 168, each span 320, each cabin 156, an open end about 2,000 in all.
- These rules are checked by `node --test` and when the hole loads.
- **Lessons from holes 1, 6 and 9 (MP3a).** A phone never shows what stands beside or behind the tee, not in the flyover either (it starts low over the tee, looking ahead). A line on the right from 230 m on shows well without clearing a tree: cabins hang above them.
- The last pylon sets where the far cabins fade out: keep it a little to the side of the aim marker.
- To turn a station's open front toward the approach, put the first pylon close to it (about 30 m), on the side of the player. It also lifts the cabins over a bank. Keep white and red houses out from behind the flag as seen from the usual approaches.
- Moving a tower reshuffles the scenery trees and stones. A stone or tree right at the end of the hole's map leaves a long dark stripe on the ground behind it (an engine flaw): look at the ground behind the green again after every move.
- **Lessons from holes 2, 7 and 8 (MP3b).** Look from where the default drive really ends (play it 40 times and take the middle), not only from the spec's spot. No tree has to go: line the piece up with a gap in the trees along the clearing, seen from that spot, and put it as close behind them as the rule allows, so it stays in the gap from other spots too.
- The church shows above every tree; the huts (about as high as a pine) only in a gap or on higher ground. The A-frame's flag stands 9 m to its right (+x): count it in, a phone's view ends about 14° to each side.

### 2c. The great oak, the stump and the hollow log (VP2, DESIGN §4; look: `?hole=dev-naturals`)
Natural pieces that stand **in play**; the ball hits them. In the hole's `obstacles`, with the kit (`../meadows/course.js`):
```js
obstacles: [ greatOak(-46, -178, { turn: -0.3 }), hollowStump(-25, -158), hollowLog(-13, -192, { turn: 0.4 }) ]
```
- `turn` in radians (the log lies along (cos turn, −sin turn): turn 0 = across the line of play), `scale` 0.9–1.15, `onFairway: true` if it stands on the fairway. Nothing else: the sizes are fixed.
- **Room:** oak crown 16 m round (air under it up to 10.5 m), stump 1.5 m, log 15.2 m long and 3.45 m high. Every part of the log must be in bounds and off the tee, fringe and green.
- **The log wants even ground:** at most 30 % slope along it and 0.6 m of bumps under it, or `validateHole` says so.
- The log is higher than the aiming camera (2.6 m): from right behind it goes half see-through, from farther back it hides the ground behind it. Keep it off the line from the usual landing spot to the flag.
- **A long shot that only clips the log's top flies on, often out of bounds** (mdw-11). Before you pick its spot, count the log hits that end in a penalty on several lines, also a few degrees off the flag: 10 m along the hole changed that from about 1 shot in 4 to 1 in 50. Best is where the usual shots come down into its front.
- **The oak in play from the tee: about 150 m out** (mdw-13). A full Driver flies 11–13 m high from 80 to 150 m, then drops: at 150 m it brushes the leaves and a low one (top of the ball) goes under; at 185 m it is down to 7 m and misses them. No tee shot clears the crown (21 m); a high 7 Iron from 60 m does. For the phone's tee view keep the trunk within 10° of the aim.
- **What you see is what the ball hits**, roots and log ends included (the moss is soft). The oak's roots reach 4.5 m and the stump's 3 m from the middle: they must be in bounds and off the tee, fringe and green too.
- **The stump by a tee** (mdw-10): 50–60 m out and about 5 m off the drive's line it shows clearly on a phone and every normal drive is high above it. Closer than about 40 m a spot off the line falls outside the screen.
- The forest and scenery trees keep clear by themselves, so adding one can take away planted trees near it: look at the hole again. Hand-placed trees do not move; take out the ones it replaces.
- **A gate at water** (MP3d, alp-04): a rock only asks something where the ball is low. A full 3 Wood is 14 m up or more from about 60 to 150 m out, 13 m at 160, 10 m at 170, 7 m at 180; a full-size boulder is 10.5 m, 12 m at scale 1.15. So the rock for a long second shot stands about 165 m from the ball, on the far bank, and the rock for the lay-up at most 40 m in front of it (there a 3 Wood at the flag's power is 10 m up, a 5 Iron 13 m). Stagger the two along the water: it looks natural, and each rock asks one shot. On the phone the aim view shows only about 14° to each side of the aim, so a gate has to fit in that.
- A ball that hits a big boulder's side at full speed flies on 30 to 50 m: near an out-of-bounds line some go out, at any turn of the rock.
- They change shots, so a hole that gets one needs new baseline shots (the guarded files go through the PM).

### 2d. The mountain's rocks (MP2, DESIGN §4; look: `?hole=dev-rocks`)
Four rocks for Edelweiss Peaks that stand **in play**. In the hole's `obstacles`, with the kit (`./course.js`):
```js
obstacles: [ bigBoulder(37, -160, { turn: 0.4, scale: 1.1 }), slab(21, -146, { scale: 0.7 }), crag(-33, -388, { turn: 0.3 }), cliff(30, -150) ]
```
- In the data: `{ type: 'rock', look: 'boulder' | 'slab' | 'crag' | 'cliff', x, z, turn, scale, onFairway }`. `turn` in radians, `scale` 0.6–1.15, `onFairway: true` if any part stands on the fairway. `boulder(x, z, r)` is still the small plain one.
- **Room** at scale 1, from the middle to the farthest stone: boulder 10.3 m, slab 7.3, crag 8.2, cliff 14.1 (it lies along x at turn 0). Height: 10.5, 2.5, 14.6, 16.5 m. **Every stone** must be in bounds and off the tee, fringe and green; the message names the spot.
- **Ground:** at most 35 % slope under a stone. Water under a rock is fine.
- **A tee above a steep edge** (MP4; look: `?hole=dev-steep-tee`, 19 m, and `dev-steep-tee-25`). The cameras now manage a drop of **19 to 25 m within 24 m** right in front of the tee (`-25 * ss(12, 36, -z)`). Nothing to set: the aim view looks out over the edge by itself when the ground within 30 m of the ball falls 14 m or more. Keep it under 30 m, or the flyover gets too fast.
  - **Cliffs go at the foot of the face, not on it:** the face is steeper than the 35 % a rock may stand on. With the edge above, that is `z` −38 to −39 or farther at scale 1.15 (artist's spots at −31 and −33 are refused).
  - **Mind their tops:** at 1.15 a cliff is 19 m high. With a 19 m drop the middle one, on the line to the flag, hid the green from the tee: make it 0.9, or put a gap there. With 25 m all three stay below the view.
  - **A ball stops on the face:** rough holds it on any slope, even 120 to 160 %. Expect short shots to stop there with a strange lie.
  - **How alp-06 does it (MP4b), better than a grass face:** a grassy ledge 6.5 m down (topped balls stop there and can play on), then a sheer edge over 2 m, then the wall right in front of it. With grass between face and wall about 1 topped ball in 8 was stuck for good. The cure is data only: a `rocks` patch with `h: 0` over the edge and the floor behind the wall (bare rock does not hold a ball), a gap of about 5 m between the pieces, and a floor that falls away from the wall and toward the gaps (16 % and 9 % there; the sum under a rock stays below 35 %). **A rock floor's slope (MP4c):** rock holds a ball back up to 26 % and lets it rest under about 10 %; in between a slow ball creeps at 0.3 m/s for up to 8 s. So a way out needs about 25 % or more (soft rolls included), or almost none. The rocks' 35 % limit leaves little room: make the way out a wide shallow channel, not steeper ground everywhere, and simulate every version: small changes leave more balls behind the wall. Then nothing is stuck, but about 1 in 50 still stops behind the wall, where the ledge hides the ball from the camera. Closing the crack instead (ground right up to the stones) does not work: the stones are not round, a ball still falls in.
  - The wall is seen by the camera that films a tee shot landing on the green and by everybody on the green, never from the tee; the regular flyover only passes over its tops.
  - **Show the wall in the opening flight (X80): `flyoverFrom: { x: -14, z: -150 }`** in the hole's data. The flight starts at that spot in the valley, looking back up at the tee, then rises over the wall and the tee, turns round and shows the green. Everything else (height, speed, where it ends) is set for you.
    - Pick a spot on open ground in front of the wall, 90 to 220 m from the tee (100 to 120 m from the wall shows most of it on a phone), at least 12 m lower than the tee. The camera flies in a straight line from there to just behind the tee, so nothing tall may stand on that line.
    - Put it a little to one side of the line to the flag: the camera turns past the other side (from the left it turns past what stands on the right, on alp-06 the cable car).
    - `node --test` and the page refuse a spot that can't work and say why. Look at it with `?hole=<id>`. Use it only where there is a wall to show, so that it stays special.
- **Play:** what you see is what the ball hits. No ball stays on a rock: it rolls off, from the slab in 2–4 s. So the slab is a way across or a bad bounce, never a place to play from.
- Boulder, crag and cliff are far higher than the aiming camera (2.6 m): keep them off the line from the usual landing spot to the flag. They go half see-through when the ball lies close behind.
- **To punish a short drive, use the cliff, not a boulder** (MP3e, alp-05): a boulder's round top kicks a ball that is coming down on, often out of bounds or right to the green; the cliff's sheer side throws it back. At scale 0.6 it is 10 m high, and a full Driver clears it 146 m out (12 m up), one at 90 % does not. Try several turns: the out-of-bounds share went from 6 to 25 in 100 with the turn alone.
- The spec's spots (SPEC §7) on alp-05 pass the rules, but the boulder there hits good drives too; see alp-05's plan entry. On alp-04 they pass but a good shot flies over all four (see the gate below). On alp-02 the spec's crag spot is out of bounds; it stands at (−17, −292) instead (next point).
- **A peak that asks for the angle** (MP3c, alp-02): behind the green nothing ever hit it. Halfway along the approach, on the line from the rough to the flag, it costs the pulled drive about 0.2 strokes and the usual lines nothing. A 7 Iron is 14–15 m up at its highest, about 70 m out, so with a good lie and swing it just clears a full-size crag there; a 5 Iron (about 11 m) and a 3 Wood aimed at the top do not (a full 5 Iron along the starting aim slips past its right shoulder, QA #333). The crag's long side runs along the hole at turn 1.5 or −1.6 (only 5 m to each side), and −1.6 puts the tall part on the right.
- They change shots, so a hole that gets one needs its study and perhaps new baseline shots (the guarded files go through the PM).

## 3. Design lessons in one place (details: MAP_STUDY, GENRE_NOTES L12–L21)
- A hole is a **place**: a clearing with an irregular edge, rough, a blobby deep-rough layer, then OB forest.
- **Fairways have character**: narrow off the tee, a fat landing zone, pinches, leans, splits; they flow into the green.
- **Every hazard asks a question.** Combos (a bunker plus a tree where you'd dodge it, map 6); "hit it shorter" is a
  real safe line; the inside of a dogleg is hazard (trees, bunkers, water), never empty grass; close the free
  bail-outs (mdw-05's deep rough right of the lake).
- **Bunkers:** big, deep bowls (L12), close to play (L13, L25: touching or a few metres off with rough between), never on the green (L19); one feature bunker by the green,
  even on easy holes. **Greens:** big blobs (L16). **Everything round** (L21).
- **Make neighbouring holes different** (owner: mdw-03 and mdw-06 were too alike): a different drop, green shape and
  bunker places.
- **Show the showpieces**: open views to pastures and windmills (`land.open`); trees on water's edge stand on grass.

## 4. Checks before every PR (and their traps)
1. `FULL=1 node --test` before the PR (all must pass; plain `node --test` is the fast sample, fine while you work). After a hole's terrain changes: `RECORD_TERRAIN=1 node --test tests/terrain-exact.test.js`
   (check only your holes changed) and `node tools/record-baseline-v2.mjs` (check only your shots moved).
2. `node tools/tri-estimate.mjs --hole <id>` (fast, no browser; `node --test` fails a hole over budget; then `node tools/tri-estimate.mjs --write` to refresh the cache) and `node tools/perf-check.mjs --hole <id>` ≤ 300k triangles (Meadow holes 1–6: 137k–251k).
3. A headless look: the minimap, and one game view when the hole has a view or a drop worth checking.
4. Shot sims with `tests/mtn.test.js` helpers (`startAt`, `shot`, `layup`): the safe line (≈ par), the brave line
   (≈ birdie), the price of a missed brave shot, and the default tee shot (never a penalty).

**Traps we hit (and the fix):**
- **"No real hole uses X yet" tests** (big props, fences, event props, meadow-day, deep rough): the first real use
  breaks them. Change them to "every real hole passes the check" and say so in the PR.
- **Par 3s: the default tee aim is the club's FLAT carry** (engine S21). On a big drop (mdw-06, ~23 m) the auto club
  is a 7 Iron aimed at 150 m: it lands short (the ⚑ power is right). `aimTarget` does nothing on a par 3. Reported
  to dev in PR #151; tests allow a non-penalty default there.
- **Mixed surfaces in front of a green** (rough, then fairway, then a raised bank) make "more power" not always
  "further": the ⚑ search falls back to "land 75% of the way". Keep one surface along the line into the green.
- **BC4 shaped-landing test** (`tests/shape-preview.test.js`): on downhill tee shots the left/right shaped landings
  can cross near the landing (< 1 m apart). Change the valley depth or the hill behind the green a little.
- **BC4 preview tolerance** at some bunker test spots (a Driver from sand): move the scenario spot a few metres.
- **AP1b terrain-mesh test** near a steep pond far from any fairway: bring the fairway to the water (better design
  anyway) or make the bowl shallower.
- **Pond lobes** can show as separate ponds or with a V notch: add a connecting lobe and raise `blend`.
- `validateHole` does not reject a hand-placed tree in water: `tests/meadow.test.js` does for Meadow.

## 5. Helpers (`docs/course/scripts/`, not part of the game)
- `surface-text.mjs <hole> x0 x1 z0 z1`: the hole's surfaces as text plus the closest deep rough to the fairway.
- `top-down.mjs <hole> '#hex' out.rgb`: a top-down picture with a chosen deep-rough tint (a colour mockup).
- `from-picture.mjs picture.png --meta 1:4:409,…`: a picture of real-course hole cards → a first sketch per hole (§7).
- The minimap screenshot and the shot sims are small Playwright / Node scripts; the pattern is in
  `tools/perf-check.mjs` (serving the repo to Playwright) and `tests/mtn.test.js` (`startAt`, `shot`, `layup`).

## 6. Sketch → coordinates
**A sketch file from the owner's sketch tool** (`tools/sketch/`, a `sketch-<hole>.json`): its fields are the hole kit's (raw points, metres, tee at (0, 0)), so copy `land.pts`, `fairwayShapes`, fences and the cup as they are; `markers` (version 2) are generic props by role (landmark, building, animals, tree, tree clump) drawn at real size: a `piece` is a locked library piece, **`null` = "designer picks": choose a piece of that role from the hole's biome** (herd `count`, tree `s`, clump `r`); drawn greens / bunkers / ponds / deep roughs are outlines with a `fit` blob hint to start from; read his `notes` and `arrows` (slopes, drops) for the heights. Format: `docs/course/SKETCH_FORMAT.md`. (CS1c: `hole.par` is his par pick; shapes he traced from a picture are plain outlines; the picture itself is never in the file.)

The minimap keeps the map's proportions. Find the scale from two known points (the tee at (0, 0) and the aim marker
or the cup), then x = (px − tee_px) / scale, z = −(tee_py − py) / scale. Print the result as text (one character per
surface every few metres) to check it before rendering a picture.

## 7. Picture → sketch (CS4)
**The owner's flow (2026-12-22):** he finds an "overview" picture of a real course's hole cards (a grid of dark cards,
each with a "N / Par P / Y yds / Hcp H" box, a fairway, a green, bunkers, a dark tree band, a flag and red / white / blue
tee dots) and gives it to you. You make a first sketch per hole with the script below and send him a sketch-tool link
per hole; he tweaks them in the sketch tool and exports the JSON; you build each hole from **his tweaked sketch** (§6).

**The theme rule (owner, in his words):** the picture gives the **routing**: the shape, length, bends, fairway width,
bunkers, green shape, tees and par. **You adapt the rest to the course theme:** hills and slopes, green breaks, trees,
how wide the rough is, and water / OB. Alpine = lots of hills and elevation changes; beach / island = water as the
out-of-bounds; meadow = gentle rolls, trees and ponds. Give the course **its own name**, and tweak holes so they play well
in our game (lengths, L-rules, fairness): the picture is **inspiration, not a copy** of the real course.

**Run it** (plain Node; PNG needs nothing, JPG / WebP use Playwright's Chromium):
```
node docs/course/scripts/from-picture.mjs picture.png --meta 1:4:409,2:5:538,3:3:155 [--along] [--out folder]
```
- Type each card's par and yards from the picture into `--meta card:par:yards,…` (cards are numbered in reading order,
  as the script prints them). It does **not** read the text (no OCR). Yards are optional (see Scale). One card:
  `--par 4 --yards 409`. A picture it cannot split: `--card x,y,w,h` (repeatable).
- Out: `sketch-card-N.json` (sketch tool → **Import .json**) and `preview-card-N.txt` (one character per 5 m:
  `=` fairway, `G` green, `B` sand, `#` tree band, `T` tee, `F` cup, `.` rough), also printed. The default folder is in
  `/tmp`: **never commit the picture, its crops or the output** (a real course's layout). For the owner's links, put
  your adapted hole on your branch as usual (§1).
- **Scale: the par sets the size, the yards only nudge it** (owner, 2026-12-22: "the yardage does not have to be
  exactly the same; base the size on the par, since our game is not like real life"). Tee → green centre lands inside
  our range for the par (`PAR_LENGTHS` in `tools/sketch/sketch-core.js`, the sketch tool's guide); the card's yards place
  it inside that range in proportion to a real-world range per par (`REAL_YARDS` in `picture-core.mjs`), so a long real
  par 4 stays a long par 4 for us. Par alone (`--meta 1:4,2:5`) gives the middle of the range; no par = a par 4.
  Measured straight, or along the fairway's centre line with `--along` (better on a dogleg).
**What it reads:** the cards (dark rounded boxes in a grid), the tee (the white dot, else the middle of the red / blue
dots), the cup (the green's centre, else the flag's foot), the fairway(s), the green, each bunker and the dark tree band
(split on each side of the tee → cup line, as deep rough: turn it into trees, deep rough, water or OB for the theme),
the fairway's centre line (as the play line) and a first playable area (a box 20 m around everything). Up on the picture
= toward the green; the tee is at (0, 0).
**What it cannot read:** heights, slopes and breaks (the cards are flat), water (no colour for it yet), the text, the
tee boxes' real spread, a green hidden under the flag (a tiny green may come out missing: draw it), cards in other
colours (the reference colours are `PIC_COLOURS` in `docs/course/scripts/picture-core.mjs`). Check every preview, then
the sketch tool. Example output from a synthetic test card (no real course): `docs/course/img/cs4-synthetic-card-1.json`.

— Agent: course-designer
