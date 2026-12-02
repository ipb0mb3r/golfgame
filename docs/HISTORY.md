# Pocket Links: design history

> **Append-only changelog** of how the rules in [`docs/DESIGN.md`](DESIGN.md) came about: who decided, when, old values, PR numbers, QA notes. Grouped by DESIGN section number. DESIGN says what is true today; this file says how we got there. Add new entries at the end of their section; never rewrite old ones.
>
> The full DESIGN.md text from before the L1 trim (2026-12-01) is in git: `git show ff0d4bf:docs/DESIGN.md`. Anything not copied below is still there word for word.

## §2 Core loop
- Before Phase 6 / 7: one hole per page with an intro card and a result card; no menu, no hole sets, no multi-hole round.

## §3 The 3-click swing
- **S10** (PM, PR #12): widened `SWEET` 0.024 → 0.05 and made `CURVE_SHAPE = 2` the default.
- **S17**, designer tuning 1 (Alexis + playtesters, 2026-11-16: "harder is much better"): `SWEET` 0.05 → 0.045, `CURVE_SHAPE` 2 → 1 (the old linear curve, near-misses hurt), `METER_SPEED` 1.0 → 1.15, `WIND_K` 0.2 → 0.3, harder bunkers (other clubs `maxPower` 0.60 → 0.50, `sweetScale` 0.5 → 0.4; sand wedge 0.85 → 0.75, 0.7 → 0.6), faster greens (§4). Compare the old feel with `?tune=SWEET:0.05,CURVE_SHAPE:2,METER_SPEED:1`.
- **S14** (owner 2026-11-18: "remove the accuracy entirely when putting… slicing is not really a thing while putting"): putting became 2 clicks. Before, a mistimed putt was pushed by the curve error × `PUTT.aimErrorK` (0.25 rad, ≈ 2.1° at acc ±0.15) and a shanked putt went ≈ 8.6° right. "No timing grade on a putt": PM on PR #61.
- **X14** (owner 2026-11-19: "aiming on PC stutters a lot"): held aim turns per frame by game time. X14 first had Shift + ◀ ▶ for fine aim; since Phase BC (PM on PR #68) Shift + arrows move the impact dot and Shift + A / D is the fine aim. The four aim factors became `?tune=` tunables (PM on PR #65).
- **S16** (Gate A C3): before, a click read the marker where it was at the last frame (up to 0.033 meter units off at 30 fps).
- **S18** (designer: "the automatic aim is too strong"): default aim at the green centre. Fringe chips aim at the cup (PM on PR #27: a fringe chip aimed away from the flag felt broken).
- **S19** (owner): chip-range aim at the cup within 30 m.
- **S21** (owner playtest 2026-11-18: "the automatic aiming is still way too easy. On the tee box, the aiming should just be straight away instead of on the green. It's ok sometimes if the default aim ends not in the fairway, makes the player adjust it"). Before S21: par 4/5 tee shots aimed at `aimTarget` itself and par 3 tee shots at the green centre. `teeFacing`: PM on PR #53.
- **X63** lay-up points: owner's pick B on QA N1.
- **S22** (owner, playtest 1): ⚑ for putts only. Owner on PR #53: no "max N%" in the label; minimap only the 50% tick and 1.2× bigger (+44% area), `fitMinimap()` replaced the fixed CSS cap of 100vh − 240 px; a bold white accuracy frame was "way too bold" and hid the timing, so thin edge lines instead. PM on PR #53: only ticks below the cap; Skip may sit over the minimap's corner. PR #63 (owner: "the landing triangle is way too big"): the 3D marker became a small cone; the putt ring had also been drawn, oversized, round every full-shot marker since S22 (`props.js` set `visible` to `undefined`), fixed in PR #63.
- **S23** (owner): blue hazard warning. Since X14 only the full-power flight is checked for trees.
- **S12**: the ⚑ search by bisection instead of scaling the full-power carry (which was ~9% short up to a raised green).
- **S15**: the ⚑ aims where the ball stops. Before, every club landed 95% of the way and a 3 Wood finished 7–11 m past the pin (QA G2). PM on PR #15: reading a ridge stays the player's job. Chips stop short: PM on PR #31 ("harder is much better").
- **S13** auto-pick: bunker caps were 85% (SW) and 60% before S17; PM on PR #15: a fairway bunker is a real recovery choice. Since S18 "reaches" means the green centre, not the pin.
- **S11** lie: the putter override decided by the PM on PR #12. The hidden `lie` power multiplier was removed in S11.
- **S24** deep rough (owner 2026-11-24: "really hard for accuracy and does not go really far with power"; owner picked option C on 2026-11-24: "player should not land in deep rough").
- **Phase BC** (owner 2026-11-19): PM on #68 keep `BC_BACK` 1 (the owner compares 1 / 0.88 later), top and bottom keep the same carry; per-club start angles +15% after an owner playtest; BC5 checked in the browser on PR #68.

## §4 Ball physics
- **Gate A A1/A8**: the hole flow moved into core. **A3**: the state predicates in one place.
- **X53** (owner 2026-11-24: "it looks like it's just sliding"): the rolling ball. Dimple default: owner's pick 2026-11-30 (option D tint). **X53c** (owner: visible backspin on chips and approaches; "low for now").
- **P10** (Gate A T1): before the rest rules, about 1 roll in 6 on hole 2 reached the 40 s timeout (a ball slowed forever where the pull only just beat the grass). The longest roll is now ≈ 24 s (a long putt down hole 2's ridge).
- **G8** (QA B6): before, a lipped-out ball was captured on the next step almost every time.
- **FL1** flagstick test spots: `h1-pin-chip` 27% hits the pole low and drops in, 30% stops by it; `h1-pin-approach` ~85% hops in off the pole, ~88% stops by it.
- **Phase 0**: the last sub-step used the leftover time, so results changed with frame rate (the F0 baseline measured up to 2.4 m between 30, 60 and 144 fps). Hole 1 moved to the slope-aware roll (stop speed 0.06 m/s and the `CREEP` blend instead of its old 0.03 m/s stop) and the hill-aware reach; its rolls end a few cm differently, all baseline shots within 0.5 m.
- **Phase V camera** (owner 2026-11-18). V1: owner on PR #63 "the aiming camera was fine before"; compared `CAM_AIM_HEIGHT` 1 / 1.25 / 1.5 on #63: "the today camera is the best". On main the ball hid behind the hint line in phone landscape and when facing a steep upslope, hence the tilt correction. V3: owner on #63 "one of the joys of golf is the pause after hitting the ball where you wonder where it is going"; PM on #63 count views across the round; QA-1 on PR #64 (full-power drives on tree-lined mountain holes found no side spot) → `CAM.side.tries`. V4: PM on #63 regular route only and the skip-only hint; owner on #63 slow, high start, no dive; "the pause at the hole could be shorter" → `CAM_FLYOVER_PAUSE` 0; the owner liked the 1.4 s orbit.
- **S17**: greens faster (was decel 1.1 / 0.8). On the faster greens a putt reaches the cup slower, so a full putt can only lip out from about 15 m on hole 1 (≈ 11 m before); see the S17 PR for the `CUP_CAPTURE_SPEED` question (TASKS S20).
- **Phase K** (game designer 2026-11-17; K1–K7 built Nov 17). PM review of PR #33: `play.shotWarning()` checked both the full-power and the ⚑ arc. **X14** (PM on PR #65): the visible warning became the full-power arc only, because the ⚑ shows only on putts since S22, and its ⚑ search (about 17 whole rolled-out shots) ran on every aim frame, which was the owner's aiming stutter on the fairway. K5 minimap: a fixed dark-green / grey legend before X26. K8 (owner): holes 1–2 have 25 and 79 in-bounds trees, round trees about the size of the old pines. Before S21 the default tee shot had to be clean (no obstacle warning).

## §5 Terrain and slopes
- **AP1b** terrain mesh: the far ring keeps the old 10 m points (same far silhouettes); the ball sits on the drawn ground as closely as with the old full mesh.
- **X20**: the Mountain `heightAt` about 2× faster with the same bits.

## §6 Putting
- The painted slope grid on hole 2 was meant to become a toggle (task G4); the slope grid toggle shipped as **SG1** (owner, 2026-11-30). `SLOPE_GRID_HEIGHT_RANGE` 0.25 m on a putt: owner pick 2026-11-30. Colour modes: SG1b.

## §7 Weather
- Wind: `WIND_K` 0.2 → 0.3 in S17 (the same wind pushes the ball 1.5× as far).
- Rain rules decided by the game designer 2026-11-16 (Gate A finding A4); Phase 5 moved after Gate B (owner 2026-11-17).

## §8 Rounds, scoring, menus and rivals
- Re-planned 2026-11-17 by the owner: menus, scoring and a 9-hole round before rain. Owner rule 2026-11-17: a course is a playlist of any length.
- **X59**: the stroke cap became a flat 10 strokes on every hole.
- Compact hole card: PM on PR #38; the 2.5 s counted from when the hole is on screen: owner on PR #40. "Out" / "In" names: PM, Phase 7. `intro.grid`: owner on PR #40. Space / Enter on the cards: QA R-1.
- **Phase T**: rivals' best score par − 2, never a hole in one, and the calibration target: owner on PR #44.
- **GB3** touch targets (Gate B, compat B2 + Gate A C7), **GB5** first load (compat B1). These were called G3 / G5 in the Gate B fix pass before the GB rename.

## §8b Art direction and biome sets
- Owner 2026-11-19: art direction, the biome set idea, first biomes (grassland, mountain, beach). Accent and sub-accent: owner 2026-11-19. Mix and match examples: two mountain biomes share pines; *Alpine* (snowy peaks, cooler colours, log lodges), *Rockies-like* (warmer colours, other mountains, maybe city blocks far off). Other biome ideas, **examples only, not the plan:** grass forest · Rockies pines · alpine snow · Hawaii beach · Miami beach (city) · Scotland cliffs · Arizona desert (Grand Canyon) · city central park · a Georgia pines course (tall pines, many flower bushes and beds).
- Decisions on #73 (owner, 2026-11-19): pick list (option A), time of day as its own set, tint-only backdrops, hand-placed big props, rule-scattered small props, internal names.
- **AP5** format (PM on #86): AP5 kept today's looks of `mtn-default` / `proto-default` (hence their waivers); pl-02 and pl-03 use pl-01's red flag and blue tee markers. `meadow-day` was first the proof set (the artist's Meadow palette on old pieces, only via `?biome=`). Readability per-stripe rules: artist on #86. `textures: []` since AP6 (question on the AP6 PR). Engine keys were expected to fold in at ART1 / AP6 / AP7.
- **X26** (owner 2026-11-20: important) minimap in the set's colours; rocks rules: PM on #89; **X27**: the tests check the rule, not the darkening (e.g. a dark lava `#3e3a40` boulder passes as is). At the time all three sets used the darkening step for trees and boulders.
- **X33** slot overrides: artist request.
- **AP7c / AP7d** small props: spec owner-approved 2026-11-23; `PROP_DRAW_DIST` 60 since the owner's pick of 2026-11-23 (was 45); defaults = the owner's pick "C but 2×" after "too subtle". At the spec's Meadow numbers the triangle cap did not bind in sampled views of six holes (at most 8.6k, mtn-09). mtn-07's creek has rock banks, so mtn-04 / mtn-01 show the reeds best.
- **AP7e** big props (spec PR #127). Sizes: owner pick 2026-11-23 after "hard to notice" (at 2.5× the hut's and chalets' doors read giant); it was a single 2.5 for every piece before. The windmill's `wallTop` / `door` slots were folded into `wall` / `spar` (SPEC §3). **AP7j** turning sails (owner 2026-11-25).
- **AP7i** cow (spec PR #147): the spec's 0.42 m neck drop put the muzzle 0.17 m × 2 into the grass, hence 0.22 m. Dev pasture: x 80…108, z 12…−34, 148 m.
- **AP7f / AP7g** fences and event props (spec PRs #135 / #136); **AP7h** park bench; **X50** propWood keys. Dev fence overlay: 595 m.
- **AP6a** sky and backdrops; **AP6b**: clouds behind every hill (QA B1 on #99: a ragged white edge and specks where a puff met a hill in the depth buffer); soft round layers (before, each strip of the ring was lit or shaded from the jag noise: hard vertical streaks); trimmed ocean layers (a thin dark sliver on the horizon, QA note on #99); the sea on the minimap.
- **AP7a / AP7b** trees (artist + QA on #105; artist on #110: no "tower of blobs", birch wider; #105 Q4 the mid colours). Round canopy started at ~43 % before AP7b. Palm "C + a little B" crown (owner). Measured (AP7b palm PR): meadow-day 286k / alpine-day 289k / island-day 263k triangles on mtn-07, 263k / 265k / 241k on mtn-04 (meadow-day with roundCanopy + spruceTree scenery: 287k on mtn-07). No hole had palms in play then.
- **AP6** ground material (lip inside the bunker edge: question on the AP6 PR; the mock-up drew it outside). Smooth edges: owner on #125 ("a little less pixelated"); the hard path and its `GROUND_EDGE_AA` switch were removed in AP7e. Cost measured on the AP6 PR: the detail texture 1.3 MB; gpuMB 7–24 per hole; map painting headless mtn-04 ~0.3 s at level 0, ~0.8 s at 2, ~0.9 s at 1.
- **X43** water (owner: "a simple semi-transparent surface on the water so that it's not just a blue hole"). Soft edge: owner 2026-11-23, the cut edge was "too pixelated with the rock surface on the side. It should blend better, even if the surface ends up a little bit on the rock". Caustic web: owner 2026-11-23, "something like a sunny swimming pool seen from above, but stylized and see-through … some kind of white see-through grid as the water surface, while the existing blue texture would be the bottom"; it replaced the first tint / ripple look, which "just looks like a blur". **X43b** (owner on #131: "no web at all, just the blurred ground" far away; it used to be gone by 75 m). **X43c** (owner on #133: "a little less prominent, more stylized") option B of A/B/C (`reviews/qa-screenshots/X43b-water-options.png`). `WATER_OPACITY`, `WATER_SHEEN` and the `WATER_SURFACE` switch went with the tint look. **X42**: pl-02's opaque `flatPond` (88 %) hid the painted gradient; removed (PM on #131). Triangles per hole: pl-01 1.0k, pl-02 1.4k, mtn-01 6.9k, mtn-03 1.9k, mtn-04 11.5k, mtn-05 6.1k, mtn-06 2.5k, mtn-07 12.2k, mtn-08 2.5k, mtn-09 17.7k; none on pl-03 and mtn-02.
- **AP3** asset loader (AP2 add-ons). Trees, backdrops, props as models were left for AP7.
- **AP0** phone budget (`reviews/art-tech-lead-followup.md` + owner decisions 2026-11-19). fps levels: AP1, PM on #75. The painted map (~1500–2048 px, largest 3150 px) was kept by AP6 because it holds the crisp outlines and the minimap's picture. **GB4** (was G4): map clamp to the GPU's texture size; no hole was blurrier.

## §9 Architecture
- Gate A: C1 (Three.js committed, 0.160.0 first; upgraded to r187 in AP2 / X6), C2 start-up message, C4 quality tunables, C5 `?debug=1`, C7 primary press, A2 hole sessions, A5 tunables, T7 validation. X12 (load time): lazy holes, checks only what the page plays. X10 / X11 debug overlay placement. AP1 instancing.
- **GB1** (was G1) untrusted text; **GB9** (was G9) dev biome sets in `dev-index.js`. Code comments say GB1–GB9 since L2 (#202); two test titles in tests/modulepreload.test.js still start "G5:" / "G9:".

## §11 Decisions log (full, dated)
| Date | Decision | Why | Revisit when |
|---|---|---|---|
| 2026-11-16 | **The target platform is the browser** (desktop and mobile), for now | The game is easy to share by link and doesn't need an app store | If Steam, console or app-store releases become a goal |
| 2026-11-16 | **Stay on Three.js** (not Babylon, not a full engine) | It's enough for browser graphics, characters (glTF) and sound. Agents know it best. It's lightweight on mobile. The golf physics is custom anyway | Review B: the Tech Lead assesses whether the art, character and sound goals need more. If the platform changes → run an engine test (one hole + character + sound) in Godot |
| 2026-11-16 | **Three.js stays in `src/game/` only** | Keeps the gameplay portable if the renderer or engine changes later | Never. This is a permanent rule |
| 2026-11-16 | **Menus and the HUD are DOM overlays**, not 3D UI | Simpler, accessible, good on mobile | If in-world 3D UI is needed |
| 2026-11-16 | **Ramming a putt too hard should fail** (lip-outs stay out) | Rewards speed control over aiming at the back of the cup | After playtesting rain (wet greens are slower) |
| 2026-11-16 | **Driver is auto-picked only on the tee; sand wedge from bunkers** (S13) | Matches player expectations; manual choice is still free | |
| 2026-11-16 | **Putting stays 3 clicks for now** (S14 open). *Superseded on 2026-11-18* | Decide together with the next 3-click system pass | Next swing design pass |
| 2026-11-16 | **Rain and lie:** a wet bunker raises the cap (+0.10, all clubs incl. sand wedge), wet rough shrinks the window (×0.85), other surfaces keep cap and window | Firm wet sand is easier, heavy wet rough is harder; readable on the meter | After the rain playtest |
| 2026-11-16 | **Three.js is committed in the repo** (`vendor/`) instead of loaded from unpkg | Works when the CDN is blocked or down, offline play, no agent workaround, upgrade = swap one file | |
| 2026-11-16 | **Swing tuning 1 ("harder is much better"):** `SWEET` 0.045, old linear curve (`CURVE_SHAPE` 1), meter speed 1.15, wind ×1.5 (`WIND_K` 0.3), harder bunkers, faster greens (S17) | Designer + outside playtesters: the game was too easy, near-misses must hurt, approaches should run out on the green | Next playtest |
| 2026-11-16 | **Default aim is a starting point, not the answer** (S18): approaches aim at the green centre, par 4/5 tee shots at a fairway target, putts at the cup. The landing ring and ⚑ stay but ignore wind | Gives the player a decision on every shot. Wind becomes a real read | After playtest |
| 2026-11-17 | **Menus, scoring and a 9-hole round (solo or vs 5 AI rivals) come before rain** | Makes the prototype a complete game you can play start to finish | |
| 2026-11-17 | **First course: mountain, as a prototype test run**, co-designed hole by hole with the owner (`docs/HOLE_GUIDELINES.md`). Not final content: real courses come after a genre study for the course designer and an art style decision | Rocks and trees fit the new obstacle mechanics. Tests the engine and the designer workflow cheaply | After the test run |
| 2026-11-17 | **Trees are real obstacles:** solid trunks, leaves that slow and deflect the ball, a rock/hard surface, and a warning on the aim preview (no blind shots) | Trees "sometimes in the way" create choices (cut the corner or play safe) | After hole 3 playtest |
| 2026-11-17 | **Chip-range aim:** within ~30 m, the default aim is the cup on any surface (S19) | From close to the green the player always wants the flag | |
| 2026-11-17 | **The ⚑ aims where the ball stops** (S15), not where it lands | One rule for every club: the flag means "finish here" | |
| 2026-11-17 | **A course is a playlist of hole ids of any length**; groups of 9 with subtotals; fits a phone in portrait (owner, Phase 6) | Courses can be built and reordered freely from existing holes | |
| 2026-11-18 | **The game opens on a menu; dev links skip it** (Phase 7) | A game you can start and finish without editing the address | |
| 2026-11-18 | **Pausing mid-swing cancels the swing** (no stroke) | The meter runs on real time; freezing it would let a player pause just before the sweet spot | If players complain |
| 2026-11-17 | **A ⚑ chip stops 1.5 m short** (`CHIP_FLAG_SHORT`, PM on PR #31) | No free chip-ins | Owner compares 0 / 1.5 / 3 |
| 2026-11-18 | **Every tee shot aims straight ahead along the tee's facing**, at the club's carry (S21, owner playtest 1) | The default aim was still too easy | After the next playtest |
| 2026-11-18 | **Putting is 2 clicks** (S14, owner: "remove the accuracy entirely when putting… slicing is not really a thing while putting") | Putting is about reading the line and the speed | After the next playtest |
| 2026-11-18 | **No ⚑ on full shots; a power bar in quarters and an aim marker** (S22, owner playtest 1) | The ⚑ answered the power question for the player | After the next playtest |

## §12 Supported browsers
- Gate A C9 set the floor. WebGL 1 support ended with Three.js r163 (noted in AP2). **GB4** (was G4, compat B3): lost-graphics notice.
