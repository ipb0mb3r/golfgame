# Prototype Task Checklist

> **For agents:** Work only on the task IDs you were given. A task is done when its acceptance criteria pass **and** it has tests (for anything in `src/core/`). Tick `[x]` in the same PR and add a short note.
>
> `[ ]` todo · `[~]` in progress · `[x]` done · 🅿️ = owner/PM task

## Roadmap at a glance
Done: Phase 0, feel passes 1–3, Gate A + fix passes, K, 6, C (prototype), 7, T, V, BC, the art engine (AP0–AP7j), the Gate B fix pass (GB, two open). Open, in rough order: **Gate B backlog (L)**, Phase A art (the artist's real sets), Phase MP (main menu pass), **Phase 5 rain**, the backlogs below. The old roadmap tables are in [TASKS_DONE.md](TASKS_DONE.md) "Old roadmap".

## Done phases
Every task of these groups is ticked; the text is in [TASKS_DONE.md](TASKS_DONE.md) under the same heading.
- Phase 0: Foundation and engine refactor: done
- Phase 2: Ball physics: done
- Phase K: Obstacles and hard surface (owner, 2026-11-17): done
- Playtest 1 gameplay pass (owner, 2026-11-18): done
- Small gameplay items (owner, 2026-11-18): done
- Phase 6: Multi-hole rounds and scoring (any-length course, solo): done
- Phase 7: Menus: done
- Phase T: AI rivals (owner, 2026-11-17): done
- Load time (PM, 2026-11-18, before Phase V): done
- Phase V: Camera (owner, 2026-11-18, after the playtest 1 pass): done
- Small gameplay items (owner, 2026-11-19): done
- AP7c + X33: small props and the per-pick slot override (PM, 2026-11-22; the engine only, the artist designs the real pieces): done
- AP7d: the artist's small props (dev, from `docs/art/small-props/SPEC.md`, owner-approved 2026-11-23): done
- AP7e: big props (dev, from `docs/art/big-props/SPEC.md`, owner-approved 2026-11-23, PR #127): done
- AP7f + AP7g: fences and event props (dev, from `docs/art/fence/SPEC.md` and `docs/art/tee-props/SPEC.md`, owner-approved 2026-11-23, PRs #135 / #136): done
- X43 + X42: see-through water (owner, 2026-11-23): done
- S24: deep rough (owner, 2026-11-24): done

## Phase 1: 3-click swing

**Phase 1 follow-ups (designer decisions)**
- [ ] **S9** *(later, design feature)* Overpower zone past 100%: more distance, smaller impact zone. Needs designer playtesting first

**Backlog from Feel pass 2 QA (2026-11-16)**
- [ ] **P9** *(low, rare)* `landingPoint` ignores the ground while the ball is rising, so the aim ring and ⚑ can promise a carry when the ball actually hits a bank right in front (QA G1, 2 of 6 430 spots on hole 2). Check the ground on the way up too
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Phase 3: Hills and slopes
- [ ] **T6** *(optional)* Uphill or downhill lie changes the launch angle a little
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Phase 4: Putting and greens
- [ ] **G4** Slope grid as a **toggle** (H key + setting) instead of painted on the texture
- [ ] **G7** *(nice)* Putt preview: show the first ~30% of the predicted line, with no break shown (keeps the skill)
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Feel pass 3 (small, next)
- [ ] **S20** 🅿️ *(owner playtest, no code)* Pick `CUP_CAPTURE_SPEED` (today 3.2) by comparing `?scenario=h1-green&tune=CUP_CAPTURE_SPEED:2.4` / `2.8`. The value goes into the next tuning
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Phase 5: Rain *(moved after Gate B, owner 2026-11-17)*
- [ ] **W1** `weather` field on holes. A hole set can also override it (same holes, rainy day)
- [ ] **W2** `getEffectiveSurface()` applies the wetness rules from DESIGN §7. It's the only place weather touches physics
- [ ] **W3** Rain visuals: particles, darker sky and light, wet ground tint, HUD weather icon
- [ ] **W4** Tests: wetness 0 matches today, wetness 1 rolls 30–50% less, wet greens are slower
- [ ] **W5** "Rainy Day" hole set (holes 1 and 2 with wetness 1)

## Phase C: Mountain course prototype (9 new holes by the course designer, one hole per PR)
See `docs/HOLE_GUIDELINES.md` and `docs/GENRE_NOTES.md`. The course designer designs all 9; the owner plays and comments on each (owner, 2026-11-18). pl-01..03 are not part of it. Branch `course/<hole-id>`, one hole at a time (no parallel course PRs, so `sets.js` never conflicts). Each PR: hole file, scenarios, the hole in the "Mountain 9" set, a test that it validates, v2 shots, a tap-ready link.
- [ ] **C10** Mountain look: sky, light, fog, rock and pine colours, distant peaks (shared scenery for the course)
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Engine wishlist from the genre study (owner, 2026-11-18, not scheduled)
From the owner's design doc "Arcade Golf Course Design Principles", relayed by the course designer. Not planned yet: the owner orders these after the Phase C prototype / at Gate B. Course designers don't wait for them.
- ~~D1 Several tee sets per hole~~ Dropped by the owner (2026-11-18): one tee per hole is fine.
- [ ] D2 Several pin positions per green (4+). Today: 1 cup per hole.
- [ ] D3 Hole intro flyover camera. → **scheduled as V4** (Phase V): the regular route only.
- [ ] D4 Intentional draw / fade. → **moved to Phase BC, ball control (BC1)**.
- [ ] D5 More surfaces: deep rough, waste areas, gorse / heather. Today: fairway, rough, sand, rock, water, OB.
- [ ] D6 Wind shown in the landing zones (flags, trees moving). Today: the HUD arrow and speed, and the flag at the cup.
- [ ] D7 Built walls (stone wall, low wall) as in-play obstacles the ball bounces off. Today: trees and boulders only. Natural rock cliffs need no engine work (steep terrain + rock surface).
- Already there: elevation is shown in the distance readout (`↑`/`↓` yards to the cup, `hud.js`). Rain as a difficulty lever = Phase 5. Character stats for hero carries: out of scope (DESIGN §1).

## Phase BC: Ball control (owner, 2026-11-18/19) ✅ done (#68)
Shape the shot on purpose, before the swing, by **choosing where the club hits the ball** (the impact point). Physics and swing feel change, so AGENTS.md rules 8–9 apply (v2 re-record, per-shot v1 exceptions), and **a centre hit must be exactly today's shot** (every existing baseline shot unchanged). The owner's reference is a screenshot of another game's ball icon with a movable impact dot (learn the idea, copy no look).
**BC0 design, decided by the owner:**
- **Control:** a small ball icon in the bottom-right corner shows the impact point as a dot; it resets to the centre every shot. **Phone:** tap or drag on the ball icon. **PC: Shift + arrows** move the dot (plain arrows still aim). Putts: no impact point (putts stay straight, S14).
- **Left / right = curve, with a "start out, then curve back" flight**, right-handed by default: an impact point on the **left** of the ball starts the ball out to the **left**, then it **curves to the right**; on the **right**, it starts right and curves left. Keep a **handedness** switch in the code from the start (no characters yet; a left-handed player would mirror it).
- **Bottom / top = height:** **bottom** → a **higher** flight that **rolls less** and is **affected more by the wind**; **top** → a **lower** flight that **rolls more** and is **affected less by the wind** (the risk/reward of the choice).
- **Corners combine** both (e.g. low-left = a high flight that starts left and curves right).
- **Readability (BC4):** the aim line and the landing marker show the shaped flight (out and back), so there are no surprises. Never a blind shot.
- **Fairness:** the lie limits the effect (rough and sand reduce curve and height change; capped lies as today). Strength per club: propose it in the PR (e.g. wedges change height most, the Driver curves most).
- **Spin is NOT decided** (owner): maybe later. If it is added, it is a **separate control**, not part of the impact point.
- [ ] BC3 Spin: **undecided**; only if the owner asks, as a separate control
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Phase MP: Main menu pass (owner, 2026-11-19; designed by the ui-designer, built by the dev)
Today's menu (Phase 7): Play → Solo / vs AI / Practice, course list from `sets.js`, Settings. The owner wants room for **more game modes**, better **round and hole selection**, and **round options**. The ui-designer designs it with the owner first (MP0), then the dev builds it in one or more PRs.
- [ ] **MP0** 🅿️ Owner + ui-designer: menu structure and look (screens, flow, mock-ups at phone size). Includes how modes will be added later without a redesign.
- [ ] **MP1** Game modes shown as a list that grows from data (today Solo, vs AI, Practice), so a new mode is a data entry + its rules, not a new menu.
- [ ] **MP2** Round preview: before starting a course, see its holes (number, name, par, length, a one-line **description** per hole). Holes get a `desc` field (course designer fills it). Later: a minimap **preview image** per hole.
- [ ] **MP3** **Build your own playlist:** pick holes (from any course) in an order, play them as a round (any length, DESIGN §8). Saved in localStorage (try/catch), named, editable; vs AI works on it (rivals use each hole's difficulty).
- [ ] **MP4** Round options before tee-off, from data: today wind (on/off or strength?) and vs AI difficulty; **weather** once Phase 5 rain exists. Owner decides the first list in MP0.
- [ ] **MP5** Tests: the new menu model in core (pure), menu-check paths for the new screens, playlists saved/loaded/broken data ignored.

## Phase A: Art pipeline (owner, 2026-11-19; scope from the tech lead)
**Owner decisions (2026-11-19):** **3D cartoony, flat colours but with texture** (stylised, hand-painted / simple textures, never photo-realistic; reference: Everybody's Golf, no realistic trees), light colours, low-poly; **chibi (big-head) 3D golfers**, rigged, not sprites; the **pixel / PS1 effect is a player setting** (AP8), not the fixed look. Owner goals, an animated golfer later (more than one, later; rivals never shown), menu sprites, **modular biome kits**. Target: a **mid-range phone** (iPhone 12 / Pixel 6 class at 60 fps, ≥ 30 fps on an XR class); the owner's S25 Ultra checks the high setting. Sources: `reviews/art-tech-lead.md` (#70) and `reviews/art-tech-lead-followup.md` (owner answers, golfers, app, revised budget and order). Engine tasks in **build order**:
- [ ] **ART1** 🅿️ Owner + artist: **per-biome pass** after AP5 (ART_STYLE §6.2: mood board → library check → proposals → owner approves → build), Meadow, Alpine, Island coast first.
- [ ] **AP7** (M) Kit models for obstacles and scenery, scaled to their colliders, instanced, a cheap far version for the forest.
- [ ] **AP7b** (S–M, from #105: artist + PM + QA) Tree polish before palms and denser forests go on real holes: (1) **palm colliders**: a palm crown is flat, so a palm on a tall canopy collider lets a ball hit "air" (breaks "no blind shots"). Fit check in `validateHole` / tests plus a course-designer rule (flatter, wider palm canopy colliders); (2) **shorter trunks / lower canopies** on pineTree and roundCanopy (artist: less "lollipop"); roundCanopy egg-shaped in very tall colliders; (3) a **cheap far tree wall** (pine / treetop wall) so forests fit the 300k budget (mtn-07 is at 298k with test-trees; **meadow-day is 303k on mtn-07 after #107**: AP7b must bring all three artist sets under 300k on mtn-07 / mtn-04, checked with `perf-check --biome`); (4) the artist's **per-pick slot override** if still wanted. Parts: [x] (1) palms ✅ (dev, owner-approved spec `docs/art/palm/SPEC.md` "C + a little B"): new `palmTree` crown, a round dome of 11 wide, pointed fronds (4 + 7) that arch up and **curl** down (new frond `curl`), a small tuft over the cap, scaled across to 0.95 of the canopy radius; 330 triangles in play (crown 234; was 372), scenery 166, a far version 82; **palm collider rule**: a palm's canopy collider must be wide and flat, half-height ≤ **0.8** × radius (spec 0.65), `validateHole` fails a `look: 'palmTree'` tree on a taller one (`core/trees.js palmColliderError`; test fixture in `tests/validate.test.js`; no real hole has palms in play); a palm in a collider the rule rejects (dev sets on pl-01) is drawn at the spec's proportion; plus the artist's #110 follow-ups: **birch** 5 lobes in two rows, canopy from ~43 % of the tree, wider; **roundCanopy** at most 2 lobe rows (base ring + dome; in tall colliders the lobes grow instead of stacking, ≥ 95 % of the 1.5 collider's height), its **scenery** version lighter (102 triangles, was 170; far 70); physics unchanged; [x] (2) ✅ (dev): `pineTree` 4 fuller overlapping tiers, widest skirt on the collider's floor (332 tris); `roundCanopy` lobes **stacked** for the collider's proportion (`TREE_LOOK.roundCanopy.aspects` 0.9 / 1.25 / 1.5: base ring on the floor, a middle ring in tall colliders, a round top dome, never stretched; ≤ 466 tris), so the canopy starts at the collider's bottom (~30 % of the tree) instead of ~43 %; spruce already filled its collider, birch left airy (artist's call); physics unchanged; [x] (3) ✅ (dev): a cheap **far version** of each gradient scenery piece (`TREE_LOOK[id].far`, 66–102 tris, library `farTris`) drawn beyond `TREE_FAR.from` 35 m outside the OB box, automatic (no set change), same density; all three artist sets now 288–294k on mtn-07, 265–270k on mtn-04; the palm has none (on hold); [ ] (4) slot override: not done (more than 20 min: it touches validateBiomeSet, the minimap rules and biome-check; question in the PR).
- [ ] **AP8** (S–M, after the art exists; owner 2026-11-19: not a priority) [x] Post-processing hook replacing `renderSession()` ✅ (CZL1: `src/game/finish.js`); [ ] **pixel effect first** (render at ½–¼ resolution, scale up; optional palette / dither); presets from the kit later; a Settings switch. Owner compares clean vs PS1 on the real game with it.
- [ ] **AP4** (S) Offline asset prep tool in `tools/`: GLB compression, size checks against the budget (KTX2 later if needed).
- [ ] **AP9a** (S) Golfer hooks: the ball can leave at an animation's contact frame (game layer; physics and baselines unchanged; Skip / test hits bypass), a grey mannequin by the ball in the aiming view (camera and "never blind" checks include it), stance data per club / putter mirrored by handedness. Before the camera / UI work settles.
- [ ] **AP9** (M, later) The golfer: **chibi**, rigged low-poly GLB on a standard skeleton, AnimationMixer, ~10 animations, contact-frame launch, camera offset, handedness mirror. Extra golfers = new models on the same skeleton.
- [ ] **AP10** (S, with Phase U) Self-hosted WOFF2 fonts, SVG icons, a sprite-sheet CSS helper. Fonts ✅ and small inline SVG icons ✅ (CZ1 + CZ2: Fredoka + Nunito in `assets/fonts/`); the sprite-sheet helper is still open.
- App later (not scheduled): a PWA install is S; a store wrapper (Capacitor-like) is M. Keep saves in one module, safe areas, pause when hidden, store-safe licences.

### Art requests from ART1 (artist, #90 Meadow, #91 Alpine, #93 Island coast)
The models and pieces the first three biome sets need. They shape AP3 → AP7 → AP6; the PM turns them into dev tasks as each step starts. Every model fits the phone budget (DESIGN §8b; tree / rock ≤ 300–500 triangles) and the style (ART_STYLE).
- **Trees (AP7):** round tree, conifer, pines, spruces, birch, palm (≤ 400 tris), very tall palm, monkeypod; a treetop wall and a pine wall for the back of the hole (cheap, far).
- **Big props (AP7, placed by hand per hole):** windmill, cow, fence, chalet, hay hut, beach hut.
- **Small props (scattered by rule):** wildflowers, bougainvillea; **smallProps weights + clusters** in the biome set format.
- **Backdrops (library pieces):** horn peaks (Alpine; the artist's mock-up generator is a reference), ocean (Island coast).
- **Rendering:** gradient slots leafLow → leaf → leafTop on trees, an optional per-pick slot override (AP7); the ground material (AP6); a gradient sky (AP6).
- [ ] **AP6a** (owner 2026-11-20: next after AP3, "quick visual wins", S–M) Make the biome sets look clearly different before the tree models: a **gradient sky** library piece (skyTop → skyHorizon, clouds tinted by the palette); two procedural **backdrop pieces**: **horn peaks** (Alpine; the artist's mock-up generator in `docs/art/alpine/` is the reference) and **ocean** (Island coast: a sea horizon, maybe an island); stronger palette tint on the far hills. Code-built (no model files). The artist then picks them in alpine-day / island-day / meadow-day (one-line data changes). Owner trigger: "it's too subtle" with palettes alone on today's pieces.
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Course sketch tool (CS) (owner, 2026-11-29)
- [x] **CS4** **Picture → sketch** (owner, 2026-12-22): `docs/course/scripts/from-picture.mjs` turns a picture of real-course hole cards into a first sketch file per hole (fairway, green, bunkers, tree band, tees, par, length) plus a text preview; the course designer adapts it to the course theme (HANDBOOK "Picture → sketch (CS4)"). Tests: `tests/picture-sketch.test.js`.
- [ ] **CS2** **Preview: play the sketch as a rough 3D hole** (later).
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Slope grid (SG) (owner, 2026-11-30)
- [ ] **SG2** Tune size / spacing / colours / flow with the owner from compare links
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Backlog from the S24 pass and owner ideas (PM, 2026-11-24/25)
- [ ] **X55** Rename the palette key `deepRough` (today = the ground beyond OB) to something like `obGround`, so it can't be mixed up with the deep-rough surface (`roughDeep` key). Touches every set and the tests (PM on #152, low).
- [ ] **X56** `tools/perf-check.mjs` without `--hole` measures only `HOLES`, so dev holes (`DEV_HOLES`, e.g. `dev-deep-rough`) are never measured unless named (#152, low).
- [ ] **X61** **Ball skins** (owner, 2026-11-30): let the player pick the ball's look (a skin), e.g. today's dimple dots (default), the seam stripe (BALL_LOOK 2, keep it for this) and the ring + dots (3); later more skins / colours. Needs a Settings or shop UI (ui-designer first). Look only.
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Backlog from the props and Meadow passes (PM, 2026-11-23/24)
- [ ] **X47** `meadow-day` on mtn-07 measures 303k triangles on main (over the 300k budget; TASKS said 288–294k after AP7b). Find what pushed it up and bring it back under, before long Meadow holes get close (found on #137).
- [ ] **X48** Beyond a hole's map edge the far ground is drawn in 10 m cells, so it can sit a few cm off the true height props stand on (low: hidden by the 0.1 m post sink; on flat pl-01 a course-side tent stands 0.1 m above the far ground, not visible from the course) (#137).
- [ ] **X49** Aiming almost backwards at the tee (about 119° off the line, toward OB) the event-prop tent roof can fill the screen (QA #138, low). Options: a wider camera clear zone, or fade props very close to the camera.
- [ ] **X52** BC4 shape preview from sand: a Driver from a bunker stops 0.64–0.91 m from the shown end (the test's tolerance is 0.5 m and doesn't cover this case) (course designer, #145).
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Backlog from the art passes (PM, 2026-11-22/23)
- [ ] **X35** (from #112) A minimum for the palm collider rule: a very flat collider squashes the palm crown.
- [ ] **X36** (from #116) The small-prop triangle cap (`PROP_MAX_TRIS`) as its own line in `PERF_BUDGET` / perf-check.
- [ ] **X37** (from #116, low) A model rock whose file fails to load falls back without the pick's slot override (X33).
- [ ] **X38** (from #116, low) perf-check measures the tee and flyover but no view from the rough.
- [ ] **X39** (owner, 2026-11-23) A player **view-distance setting** in Settings that changes **only the small props' draw distance** (e.g. Near / Far around today's 60 m default, with far thinning so Far fits 300k).
- [ ] **X40** (from #125) Tee-off wait grows with the painted map (AP6: +1.2–1.3 s headless on mtn-04 / mtn-09): cache or split the map build if the owner notices it on his phone. Relates to X13.
- [ ] **X41** (from #125, only if needed) Let a biome set name its own ground textures in `textures` (today the AP6 ground applies to every set).
- [ ] **X44** (from #131, only if the owner notices) The water surface's far edge on steep creek banks looks slightly scalloped; a finer shore grid would fix it (≈ 2× water triangles).
- [ ] **X45** (from #131) Water look numbers (web strength / tint) per biome set, owned by the artist (e.g. Island's bright cyan bed shows the web less).
- [ ] **X46** (from #131, artist + dev) Drop `furniture.pond` and the `pondSurface` palette key from the biome sets (artist), then delete the `flatPond` library piece (dev): no longer drawn since X43.
- Note: AP7b part (4) "per-pick slot override" was done as **X33** (#116).

## Backlog after the playtest 1 pass (PM, 2026-11-19)
- [ ] X13 Mountain holes still take ~2 s headless to build their 3D scene after X12 (probably the course painter or the terrain mesh). Measure on a real phone first.
- [ ] X15 The real ball tests every obstacle on every physics step (`firstHit` in ball.js): a coarse grid would speed up ⏩ Skip and flights on tree-heavy holes. *(AP1 measured it: the aim-step warning already tests only the obstacles near the aim line (X14), so `firstHit` is ≤ 0.2 ms of an aim step; the aim cost is the terrain (`heightAt`, ~1 µs a call on the mountain holes vs 0.02 µs on pl-01) and the shaped preview. A grid would only help the real ball and ⏩ Skip.)*
- [ ] X16 (to confirm on the owner's phone) A very quick tap on the ▶/◀ touch buttons may not nudge the aim (QA N2 on PR #66; Playwright releases within one frame).
- [ ] Drag aiming on touch → Phase U.
- [ ] **X17** (QA B1 on #72, Low) The `h1-pin-chip` spot's 27% shot holes **without** touching the pole (main ends at the same spot), so the "hits the pole and drops in" text is wrong and no "Off the pin!" shows. Re-pick a power (or the spot) where the pole really causes the drop-in, fix the text, and test that the shot hits the pole.
- [x] **X18** ✅ (fixed by the cozy HUD #272, QA #273) (QA B2 on #72, Low) At 320x568 a 2-line flash ("Off the pin!") overlaps the top-left stroke panel. The shared flash layout → Phase U.
- [ ] **X19** (artist on #73) Colour-blind players: the red tree warning (`#FF4A3A`) is about as light as every rough, so red/green colour-blind players may miss it. Warnings need a shape cue as well as a colour → ui-designer, Phase U.
- [ ] **X22** (dev on #80, Low) `validateHole`'s ground-plane check samples the old mesh grid, not the AP1b tiles (the new terrain-mesh test checks the real lowest point, so nothing is wrong today).
- [ ] **X23** (dev on #80, Low) `tools/perf-check.mjs`: a terrain-triangle column, so the 200k terrain line shows.
- [x] **X24** ✅ (fixed by the cozy HUD #272, QA #273) (QA on #80, Low) At 320x568 the top info panel and the wind badge touch → Phase U.
- [x] **X28** (QA B1 on #95, Low) At 320x568 the intro card scrolls and the loading bar is below the fold (only the greyed Tee off shows) → Phase U. ✅ SF1: a compact intro card at ≤ 360 x ≤ 600 px (card 442 px at 320x568, was 605).
- [ ] **X29** (dev on #95, Low) `tools/session-check.mjs` serves `.glb` as `text/plain` (harmless); the loading bar counts files, not bytes (one file jumps 0 → 100 %).
- [ ] **X30** (dev on #99, Low) A ball landing over the `ocean` sea side is drawn at its `heightAt` height (above the lowered beach / sea) for the penalty moment, like the aim marks there; a splash at sea level later.
- [ ] **X31** (dev on #99, Low) Backdrops (horn peaks) face −z from the hole's middle; a per-hole `backdropFacing` if a dogleg puts them to the side.
- [ ] **X32** (dev on #99, Low) `tools/perf-check.mjs --breakdown` prints only the first 10 kinds (backdrop pieces cut off); `tools/session-check.mjs` doesn't load the AP6a test sets.
- [ ] **X21** (idea, not planned) Lighter shaped-preview roll while ◀/▶ is held; owner: centre vs off-centre impact feels the same on his S25 Ultra (PR #77), so only if a mid-range phone shows a difference.
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Phase U: UI pass, phones and desktop (owner, 2026-11-18, not scheduled yet)
A big pass on the whole interface so it works well on both phones (portrait and landscape, touch) and desktop (large screens, mouse and keyboard). Scope to be set with the owner before it starts (likely together with the art style decision): HUD layout per screen size, menus, touch targets, readable text sizes, the minimap and power bar placement, settings. Small HUD fixes until then go in the backlog, not in a separate pass.
- [ ] U0 🅿️ Owner + ui-designer (with the PM): scope and priorities of the UI pass (what screens, what devices, reference screenshots). The main menu part is Phase MP.

## Phase 8: Small polish (only if useful for testing)
- [ ] **X3** Dev hotkeys: R = reset to tee, T = teleport the ball to the clicked point (debug only)
- [ ] **X5** Shot result line (carry and total distance in yards)
- Ticked tasks of this group: see [TASKS_DONE.md](TASKS_DONE.md).

## Merge checklist (every dev PR)
1. QA agent report in `reviews/qa-<branch>.md`, with no High bugs open
2. 🅿️ Alexis playtests for feel
3. PM review against the plan
4. 🅿️ Alexis merges

## Review gates
Reviewers only read code and write reports in `reviews/`. You decide which findings get fixed.

**Gate A: after Phase 0**: done (QA1–QA4, fix passes 1 and 2), see [TASKS_DONE.md](TASKS_DONE.md) "Review gates".

**Gate B: after Phase 7** (full set)
- [ ] **QB1** Security · **QB2** Scalability · **QB3** Maintainability · **QB4** Compatibility · **QB5** Testing
- [ ] **QB6** 🅿️ Owner approval → dev fix pass
- [ ] **QB7** Tech Lead final review ("could this be better?") → PM turns its proposals into new tasks

**Gate B fix pass (GB)** (owner approved "all recommended", 2026-12-01; `dev/gateB-fix-pass`)
- [x] **GB2** Faster tests (test T1, T2): fast default `node --test` (fixed samples, `sampledHole` every 3rd hole), `FULL=1 node --test` for everything *(#196 + #199: fast ~63 s, full ~162 s, was ~182 s)*
- [x] **GB8** Phone-limit check in node --test (scal S1/S2) *(#199: `src/core/triEstimate.js` + `tests/tri-estimate.test.js`, every hole, tee within +0.35 % / flyover +2.5 % of perf-check, never below; scenery placement in `src/core/sceneLayout.js`; also 🔍 / ▦ 14 px apart, QA #197)*
- Ticked: GB1, GB3–GB7, GB9, see [TASKS_DONE.md](TASKS_DONE.md) "Review gates".

**Gate B backlog (L)** (owner approved, `reviews/B-decisions.md` "Later: backlog")
- [x] **L1** Trim DESIGN.md (170 KB) / TASKS.md (100 KB) / AGENTS.md "Current state": a short rules digest + module map, history moved out (saves tokens on every agent start) *(docs: history in `docs/HISTORY.md`, done tasks in `docs/TASKS_DONE.md`)*
- [x] **L2** Split `createHoleSession` (session.js ~510 lines), a ctx object for scene helpers, split `config.js` by concern. *When: before the next big system (rain, golfers)* *(Dev: session.js → session.js + sessionScene / sessionCamera / sessionHud / sessionTimers / sessionDebug; scene ctx; src/core/config/ with config.js as the barrel)*
- [x] **L3** One folder + index per course; one surface registry; `mtn-course.js` → a neutral course kit with bounding-box early-outs (also speeds up the hole build, the rest of the fast test run, #199 Q3). *When: before the Alpine / Island courses* *(Dev: src/holes/{meadows,mountain,prototype,dev}/ + index.js per course; src/holes/kit/ (geom, pieces, terrain, forest, build, intro, lazy; index.js = the stable import point); core/surfaces.js SURFACE_REGISTRY)*
- [ ] **L1b** Move DESIGN §8b's art-engine detail (per-piece triangles, palette slots, shader / animation constants, ~45 KB) to its own reference doc with a short summary per §8b heading (PR #198 note). Cheap docs job.
- [ ] **L3b** L3 leftovers (PR #205, all optional speed / tidy-ups, look again with L4): a shared height-grid cache for bulk sampling (Gate B scal S10), a faster creek-grid build, an early-out in the deep-rough band's rounding loop, per-feature-kind plug-in functions in the kit. *Done in TL4: per-course `scenarios.js` (S8), dropped `features.course`, the "G5:" / "G9:" test titles (now GB5 / GB9).*
- [x] **L4** Run-time quality ladder (far trees, small props, terrain detail, MSAA / DPR step-down). *When: a hole nears the phone limit again* *(rungs 0-3 in `config/quality.js` + `core/quality.js`; Auto per hole from the GB8 estimate, Settings → Graphics, `?quality=auto|0..3`, fps safety net `FPS_NET`)*
- [ ] **L5** CSP with script hashes, rules for online scores (ignore tuned / scenario / biome sessions), iOS < 16.4 import maps. *When: only with online features*

## Rival strength (RV1, owner 2026-12-14)
- [x] **RV1** The AI rivals were too easy (QA Full on Meadows: +6 … +13 at Normal, while the hole-study player averages about par). Retuned `RIVAL_BASE` / `SKILL_MIN` / `SKILL_MAX` / `EASY_SHIFT` / `HARD_SHIFT` (no formula change); expected Meadows totals: Normal Bea −3 … Pip +4, Easy +2 … +10, Hard −7 … 0. New `tools/rival-study.mjs` (expected + simulated totals per rival and difficulty, next to the hole-study player) and a loose target test in `tests/rivals.test.js`. *(Dev: src/core/config/tunables.js, tools/rival-study.mjs)*

## Swing meter (SW1, owner 2026-12-14)
- [x] **SW1** The meter runs on to the end of the bar after the power click (owner: "I'd like it if the cursor continues to the end of the bar before coming back. Other games work that way."). New meter phase `runon` (clicks there do nothing), the power mark stays on the bar, missed-power rules and putts unchanged, S16 real click times kept; `METER_RUN_ON` tunable (1 new, 0 before SW1). *(Dev: src/core/swing.js, core/states.js, game/hud.js, tests/meter-clock.test.js)*

## Gate B tech lead proposals (reviews/B-tech-lead.md, PR #219; PM 2026-12-05, owner picks the order)
- [x] **TL1** (S, PM docs) Sync docs with L3 / L4: DESIGN §8b + §9 (the quality ladder, the Graphics setting, `?quality=`, `core/quality.js`, `config/quality.js`); AGENTS (mdw-01..15, `?quality=`); HOLE_GUIDELINES §5 and the course-designer prompt (course folders, the course's own index). *When: now, before the next course or dev session.* **Why it matters:** every agent starts by reading these docs, so wrong docs lead to wrong holes and wrong code. *(PM: #218)*
- [x] **TL2** (S–M, dev) `tools/hole-study.mjs` + a test: a "good, not perfect" player (timing ±0.06, distance ±4 %, wind on, 24 seeds) per real-course hole. It prints the average vs par, the birdie rate, penalties and pickups, and suggests a `difficulty`. `node --test` fails a real-course hole averaging outside par −0.7…+0.5 or with more than 0.5 penalties a round. Then the course designer adds mtn-04 / mtn-09 `layups`. *When: before the rest of the back nine and Alpine.* **Why it matters:** it checks the "safe line ≈ par, hero line = birdie" promise on every hole automatically, instead of trusting that perfect shots make par.
- [x] **TL3** (M, dev) Presentation hooks: one session event list (meter clicks, swing, ball events, hole end) that the HUD, camera, audio and golfer subscribe to; a contact hold before `play.swing()` (AP9a's launch at the contact frame; tests and Skip bypass it); a `player` object (handedness, golfer, ball skin) replacing `TUNE.BC_LEFTY`. No shot moves (v2 untouched). *When: before AP9a and any sound.* **Why it matters:** the golfer and the sounds can then be added without rewiring the hole code each time, so they arrive faster and break less.
- [x] **TL4** (S–M, dev) Course-local data: each course folder gets its own `scenarios.js` and its par / length / difficulty plan (read by the course tests); `scenarios.js` and the course tests merge them. Drop `features.course` (fix `course-kit.test.js`'s filter) and finish the rest of L3b's tidy-ups. *When: before the first Alpine or Island hole.* **Why it matters:** two course designers can build two courses at the same time without editing the same files.
- [x] **TL5** (S–M, dev, after TL3) Sound v0 (*v0 = the 7 set-A sounds; swing whoosh + biome ambience later*; Settings → Sound Off / Low / Medium / High, `?sound=0`): `src/game/audio.js` on Web Audio. Swing whoosh, club contact (with a "perfect" variant), landing per surface, cup rattle, splash, a soft ambience per biome set, unlocked on the first tap (iOS), a Settings volume / mute, and files listed in `assets/CREDITS.md`. *When: after TL3, alongside Phase A art.* **Why it matters:** sound is the cheapest big jump in how good a shot feels, which is the prototype's first goal (DESIGN §1).
- [x] **SND1** ✅ (dev) Better sounds, owner's picks by ear on `tools/sound-compare/` (2026-12-21): hit-good b, hit-perfect b, putt-tap c, swing b, land-sand c, cup c, splash b in `assets/sounds/` (land-grass, click: set A kept); a putt plays the putt tap, a full swing a quiet whoosh (`SOUND_SWING`); a looping ambience bed per hole (meadow c / alpine c by biome set, + river a on holes with water; `SOUND_AMBIENCE`, `SOUND_AMB_WATER`, fades `SOUND_AMB_FADE_IN/OUT`), silent while paused. DESIGN §9 "Session events".
  - [ ] **SND1b** (open) Lip-out sound: candidates on the compare page, the owner did not pick one yet (`cup` result `lipout` is silent).
- [ ] **TL6** (runner-up) Retire the frozen v1 baseline (`baseline.json`, `baseline-exceptions.js`, the name lookup): v2 covers what it checks. *Owner's call (guarded files: the owner edits them).*
- [ ] **TL7** (runner-up) Compare links for `POWER_GRACE` 0.15 → 0.08 (full power is too easy) and settle S20 `CUP_CAPTURE_SPEED` (3.2 vs 2.8). Feel: the owner decides from links.
- [ ] **TL8** (runner-up) Tell the player when the fps safety net lowers the next hole's graphics (silent for now: PM default A, the owner did not pick, 2026-12-05).

- [x] **SF1** (dev, 2026-12) Four small fixes: HUD "Stroke: N" refreshed while the ball moves (a penalty pick-up showed 9, the card 10; `hud.strokeShown`); mdw-04 down to 3 cows (cows have no collider, look only); 320 px intro card fits (X28); the TL5 click also plays on Enter / Space on a focused button (not SWING).

## Sound
- [x] **SND0** Sound comparison page (owner, 2026-12-14): `tools/sound-compare/` plays 7 sounds as A (recorded file, `assets/sounds/`) vs B (made in code, Web Audio) for the owner's phone, before TL5. A files: 7 CC0 sounds from OpenGameArt (63 KB). Tool only, not part of the game.

## Cozy look (owner 2026-12-18: "more premium and cozy"; artist spec `docs/art/cozy/SPEC.md`, UI-designer spec `docs/ui/cozy/SPEC.md`)
- [x] **CZL1** ✅ (dev) Part 1, warm light and atmosphere, owner preset C as defaults (owner pick C, 2026-12-18; built at B): the finishing pass (grade, vignette, glow; `src/game/finish.js`), haze via the fog, painted soft shadows under scenery trees / props / bunker lips, tunables `COZY, GRADE_WARMTH, VIGNETTE, BLOOM, HAZE, SHADOW_BLOB`, quality ladder (rung 2 no glow, rung 3 grade only). DESIGN §8b "The cozy finishing pass". Artist follow-up: move `HAZE_TINTS` (config/cozy.js) to a `hazeTint` palette key.
- [x] **CZL1b** ✅ (dev) The scenery trees' (and props') extra soft shadows stay off the minimap (QA #262): the minimap's copy of the map is taken before they are painted (no second paint).
- [x] **CZL2** ✅ (dev) Part 2, a world that moves (SPEC §2): one shared wind clock; sway (trees, tufts, reeds, bushes), flag and cloud drift follow the wind; wind you can see (owner on #263: wind lines A + grass gusts; fluff off, kept); life (light-blue butterflies, 0.275 m, on ~1 Meadows hole in 3, birds, Alpine chimney smoke); water shimmer; quality ladder; `WIND_PREVIEW` look-only preview wind. DESIGN §8b "A world that moves". `WIND_FULL` 5 (PM on #263). Open: owner to check strengths on a phone.
- [x] **CZL3** ✅ (dev) Reward moments: soft ribbon trail on every shot (`TRAIL_STYLE`, `TRAIL_WIDTH`, `TRAIL_FADE`), pastel flowing rainbow trail on a "Perfect!" shot (`RAINBOW`, style B), flag wiggle (+ glow lift) when the ball drops (`FLAG_WIGGLE`) (spec §3). DESIGN §8b "Reward moments". Test spot `?scenario=dev-tap-in`.
- [x] **TRL1** ✅ (dev, owner 2026-12-19: "a bit lighter") The soft ribbon is lighter: new tunable `TRAIL_OPACITY` 0.4 (was 0.85, from `TRAIL_LOOK.soft.opacity`, now removed) and `TRAIL_WIDTH` 2 (was 3). The rainbow look is untouched, but it is stricter (owner pick A): only a "Perfect!" shot whose power click was on time (not a late MAX! grace click) and with |accuracy| within `RAINBOW_SWEET` 0.5 of the sweet half-width (the middle half of the zone); `launch` carries `acc`, `sweet`, `grace`. Looks only.
- [x] **CZ1** ✅ (dev, #259) Fonts: Fredoka + Nunito self-hosted (5 WOFF2, ~82 KB, OFL), swap, 2 preloaded.
- [x] **CZ2** ✅ (dev, #259, QA #261) Tokens + restyle of every menu and card (paper cards, pressable buttons, icon chips, switches / segmented controls, grouped Settings); focus ring only for keyboard use.
- [x] **CZP1** ✅ (dev) Polish: ribbon 3 × wide (cap 18 px), rainbow 1.6 ×, bigger warm glow, flag wiggle 0.32 rad / 0.9 s, hole-end card 1 s later after a holed ball, scorecard per-group ± 12 px with a true minus, vs AI hole-end card two-column in short landscape (CZ3 B1, B2).
- [x] **CZ3** ✅ (dev) Paper scorecard + hole-end card: perforated edge, ruled lines, pencil marks, result stamp, round dots, "See scorecard" (UI spec §4). Pure parts in `src/core/scorecard.js`.
- [x] **HUD1** ✅ (dev) Cozy HUD panel tokens (Paper / Glass blocks) + restyle: info panel, pause, wind pill, minimap frame, 🔍 / ▦ / Skip pills, impact ball ring, hint pill, aim label colours (HUD spec `docs/ui/cozy/hud/SPEC.md`).
- [x] **HUD2** ✅ (dev) Meter frame with the labels inside, new fill / sweet zone / marker, round Aim buttons, club pill, SWING pill with the press; 320x568 and short landscape re-checked.
- [x] **HUD3** ✅ (dev) Shot flashes as stamps (sun / forest / clay / paper by kind, `core/hudLook.js`), −3°, pop-in (fade with reduce motion); a stamp moves below a panel it would touch (X18).
- [x] **HUD4** ✅ (dev) Compact top (owner pick): one pill + chips (to pin, lie, slope on the green), no "Aim:" row, long values end with "…".
- [x] **HUD5** ✅ (dev) Settings → Camera & view → HUD style Paper | Glass (default Paper, `hudStyle`, bad value → Paper, applies at once; `?hud=` dev link) + tests.
- [x] **HUD6** ✅ (XS, dev) Remove the `HUD.accFrame` tunable (PM on #272).
- [x] **HUD7** ✅ (S, dev + UI designer) A Settings button in the pause menu (from #272).
- [x] **HUD8** ✅ (XS, dev, Low) 568x320: the impact ball sits over the minimap corner (same before #272, QA-HUD-2). At 320 px a long hole title loses the Par ("Hole 5 · P…", QA-HUD-1, spec allows; owner to say if it matters).
- [ ] **HUD9** (S, UI designer → dev) Power bar look (owner, 2026-12-19: "the HUD is good but some elements of the bar are too thick"). Owner examples (two commercial golf games, screenshots shown in chat, not stored; borrow the ideas only): a long thin bar with small tick marks (25 / 50 / 75 %); the marker a thin bright line instead of the big white pill; the accuracy target drawn as a small strip **under** the bar, with a little triangle / line on the perfect spot, so the marker coming back never hides it; power % labels under the bar are a maybe. UI designer: quick mock-up (Paper + Glass, 320 px and landscape) for the owner first. Looks only, no swing timing change.
  - ✅ Design (ui-designer, `docs/ui/cozy/bar/SPEC.md` §2): owner pick **A slim bar + target strip under it, with 25 / 50 / 75 / 100 numbers**.
  - [x] **HUD9a** ✅ (S, dev) Build bar A per spec §2: 12 px track, 3 px marker line, notches + numbers, mint target strip + sun ▲ under the bar, set-power line; drop the 22 px landscape override. Tests: target / ▲ on the sweet zone at every lie, hidden on a putt; 320×568, 568×320, 390×844, 844×390.
- [ ] **HUD10** (S, UI designer → dev) The impact ball (where you set curve / spin) more stylized (owner, 2026-12-19): today a plain ball with a panel ring; make it a cozy illustrated ball that matches the paper HUD (Paper + Glass). Mock-up for the owner first; can share the mock-up session with HUD9. Looks only, the curve / spin input stays the same.
  - ✅ Design (`docs/ui/cozy/bar/SPEC.md` §3): owner pick **C spin preview** (dimpled ball + curve arrow + high / low chevron).
  - [x] **HUD10a** ✅ (S, dev) Build ball C as inline SVG, Paper + Glass, same input code; at 568×320 drop the arrow (with HUD8).
- [x] **CZ4** ✅ (dev) Transitions (card in / close, scrim fade + 3 px blur on rungs 0–1, menu slides, stamp and dot pops) + Reduce motion (Settings → Feel, or the phone's setting; one shared switch `core/reduceMotion.js`) (UI spec §5).
- [ ] **CZ5** (S, dev) Vibration setting (contact tap, holing-out buzz; not on iPhone) (UI spec §6).
- [ ] **X65** (from #265, pre-existing) The FL1 pin-hit flag wobble (`props.js`) starts and is checked in the same frame at value 0, so it probably never shows; end it on its duration like the CZL3 wiggle.
- Later: UI sounds (with SND1), menu backdrop picture (artist), artist `hazeTint` palette key.

## Juice (owner, 2026-12-19: "small visual effects that make it fun to play")

Looks only: no shot, timing or score changes; every effect respects Reduce motion (CZ4) and the quality rungs. The UI designer / artist sketch a set first, the owner picks, then one dev per small batch. Owner ideas first, PM ideas after.
- [ ] **J1** (owner) A big rainbow "PERFECT" word on a perfect shot (same rule as the rainbow trail, TRL1), pops in and floats away.
  - [x] **J1a** (S, dev) Owner pick **a**: rainbow letters pop in one by one, then float up and fade (spec §4); replaces the "Perfect!" stamp; Reduce motion = fade only.
- [ ] **J2** (owner) A small comic "plonk!" text bubble at the cup when the ball drops.
  - [x] **J2a** (XS, dev) Owner: **subtle, no bubble**: just the word "plonk!" (Fredoka 19, cream, soft shadow) rising from the cup and fading (spec §4); Reduce motion = fade only.
- [x] **J3** ✅ (PM) A puff where the ball lands: grass bits on the fairway, a sand spray in a bunker, snow on Alpine (no snow surface exists yet: the `snow` kind is ready for one).
- [x] **J4** ✅ (PM) A ring splash + ripples when the ball goes in the water.
- [x] **J5** (PM) A little bounce / squash on the hole-end stamp and the scorecard dots (with CZ4 pop-ins).
- [x] **J6** ✅ (PM) A short, soft screen shake on a MAX! drive (off with Reduce motion).
- [ ] **J7** (PM) Confetti pop for a birdie or better (bigger for an eagle / hole in one).
  - [x] **J7a** (XS, dev) Owner picked it: 36 paper confetti bits behind the birdie-or-better stamp (60 on an eagle / hole in one), spec §4; none with Reduce motion or on the lowest quality rung.
- [ ] **J8** (PM) The putting line glows when the aim is on target. (dev, J3 PR: skipped: the game has no putt read that says whether an aim would hole; the line is straight and power is chosen after aiming. Needs an owner call.)
- [ ] **J9** (PM) The power bar gives a small pulse / sparkle at 100 % and on a sweet-zone hit (with HUD9).
  - [x] **J9a** ✅ (XS, dev, with HUD9a) Owner picked it: a sweet-zone hit flashes the target strip (500 ms mint glow) and sends 6 ✦ sparkles up from the perfect spot; at 100 % power a 420 ms sun ring pulse on the frame (spec §4); Reduce motion = the flash only.
- [x] **J10** (PM) Number pops: "+1" in clay on a penalty, the strokes-to-par chip ticking over at hole end.

## Course variety (owner, 2026-12-23; plan and owner rules: `docs/course/variety/PLAN.md`)

Make every hole of Buttercup Meadows and Edelweiss Peaks its own place. **Rules:** one palette, sky colour and time of day per course; man-made props only on the side (beyond OB), natural things may be in play. Hole work = course designer, one hole per PR; props = artist; engine = dev.

**Look (art)**
- [x] **VA1** ✅ (M, dev; `?tune=LOOK:1..3`, DESIGN §8b "Look preview") Preview behind dev links, default look unchanged: mountains and clouds turned per hole (one angle per hole, colours and sun stay), background trees in groves with openings, meadow land beyond OB in three colours (today / light green / soft yellow), oval tee, lighter vignette. The owner picks from links on mdw-01, 10, 13 and alp-02, 04.
- [x] **VA2** ✅ (S, dev; DESIGN §8b "The look") Build the owner's VA1 picks in as the defaults for all 27 holes. Picks: yellow meadow land (palette `land`), turned horizons, groves, oval tee, vignette 0.2; `?tune=LOOK:0` compares with before. Also: the TUNED badge no longer moves the controls.
- [x] **VA3** ✅ (M, artist, #307) Meadow props: haymaking set, field walls, old giants, flowers for the yellow land. Spec `docs/art/meadow-props/SPEC.md`. Owner picks: hay A, walls A, oak and stump A, hollow log C, flowers B; on mdw-11 the right front bunker stays.
- [x] **VP1** ✅ (dev, #310, QA #311) Hay, stone walls and gate for the side of the course. Hay, walls and gate may stand up to the real OB edge (`ob: 'edge'`), never in play; windmill, chalets and cows keep the box rule. A prop that blocks the camera or the ball is hidden for that moment.
- [x] **VP2** ✅ (dev, #315, QA #316; includes VG5) Great oak with its swing, hollow stump and hollow log, solid as drawn (roots and log ends too). They go half see-through where they hide the ball or the aim mark (owner to confirm the strength on a phone). The red warning marker stays small and clear of the ball.
- [x] **X69** ✅ (dev, #312, QA #313) The ball is never hidden behind the Landing and Slopes buttons.
- [x] **VP3** ✅ (course designer) Side props on the holes, looks only: **a** ✅ mdw-01, 03, 18 (#314; the rough left of mdw-01's gate is about 10 m wide there); **b** ✅ mdw-02, 07, 14, 16 (#317). Open: does the owner want the wall on mdw-02 to stand out more?.
- [x] **VP4** ✅ (course designer; is VG4) Natural props in play, one PR per hole and measured the VG0 way: **a** mdw-11 ✅ hollow log for the left front bunker (#319), **b** mdw-13 great oak for the six oaks inside the bend, with the stump ✅ (#320), **c** ✅ (#322, the cows are gone, owner agreed) mdw-10 stump and broken wall (the stump only fits right of the tee, see #315).
- [x] **VA4** ✅ (M, artist, #321) Mountain props: timber cableway with moving cabins, round rocks and a rocky peak, A-frame, log hut, firewood, pointed church. Spec `docs/art/mountain-props/SPEC.md`. No hay on the mountain (owner).
- [x] **MP1** ✅ (dev, #324, QA #325) Man-made pieces and the cableway: beyond the real OB edge, cabins move, a line may end at a station or run on out of sight past its last pylon.
- [x] **MP2** ✅ (dev, #326, QA #328) Rocks in play: boulder, slab, crag and cliff. The ball hits the drawn faces (within 2 mm) and always rolls off the top.
- [x] **MP3** ✅ (course designer) Placement (SPEC §7). Side props first, after MP1: **a** ✅ (#327) alp-01, 06, 09 (cable car and village), **b** ✅ (#331) alp-02's and 07's huts, 08's church, and the chalets off 02 to 08. After MP2, measured the VG0 way, one PR per hole: **c** ✅ (#332, at (-17, -292), QA #333) alp-02 crag, **d** ✅ (#336) alp-04 rock gate, **e** ✅ (#338) alp-05 rock field.
- [ ] **MP4** (SPEC §8) **a** ✅ (dev, #342) The tee camera above a steep edge. **b** ✅ (course designer, #344) alp-06's real cliff, with its own hole study.
- [x] **VA5** ✅ closed: the owner keeps all windmills for now (2026-12-26), so mdw-04, 06, 09 and 12 keep theirs beside the plan's mdw-01, 08, 15, 18. Cows stay on mdw-04 and 07 only.

**Gameplay (course changes)**
- [x] **VG0** ✅ (S, qa; `reviews/vg0-brave-lines.md`) Measure the review's play claims (mdw-07, 08, 12, 14, 18, alp-02, 07) with realistic shots, before changing a hole.
- [x] **VG1a** (S, course designer) mdw-12: the lake moves back and slants, the careful clubs stay dry, the Driver is the gamble.
- [x] **VG1b** ✅ (S, course designer, #306) mdw-18: one suggested drive, left of the oak (trees 48 % → 0 %, fairway 96 %).
- [x] **VG1c** ✅ (S, course designer, #308) mdw-08: the brave cut from 0.30 strokes worse to about even; the target (clearly better) was missed.
- [ ] **VG0b** (S, qa, owner to decide) What is being closer worth? Average strokes to hole out by distance and lie on all 27 holes. On mdw-08, 30 m closer was worth about 0.1 at best, so the "25 to 30 m closer" plans for mdw-14, 07 and alp-02 wait for this.
- [ ] **VG1** (M, course designer) Holes where VG0 confirmed the brave line doesn't pay (suggested fix per hole in the VG0 report): mdw-08, 14, 07, then alp-02, 07. Making the right side of mdw-18's oak pay goes with its finale (VG6).
- [ ] **VG2** (M, course designer) The twin par 3s: alp-06 a real cliff, mdw-06 a long grass slide. Needs VG3 for alp-06.
- [ ] **VG3** (S, dev) Tee camera on alp-06: with a cliff right under the tee it looks at the ground.
- [ ] **VG4** → VP4 (mdw-11 and mdw-13 with the owner's routing).
- [ ] **VG5** → VP2 (the lying collider for the fallen trunk).
- [ ] **VG6** (M, course designer) New green shapes (bowl, thumb, saddle, shelf, amphitheatre) on about ten holes, mdw-03 and mdw-18 first.
- [ ] **VG7** (M, course designer) Ground with more character: mdw-16 rolls and groves as lanes, alp-04 deep gorge, alp-05 boulders at the corner, alp-07 terraces.

**Leftovers from this pass**
- [ ] **X66** (S, dev) `tools/menu-check.mjs` stalls on main (in `teeOff`, waiting for the `intro` state, before any check prints): find out why and fix the tool.
- [ ] **X67** (XS, dev, Low, from #304) A ball on a painted-over corner of the oval tee looks like rough but reads "Tee box".
- [x] **X70** ✅ (dev, #337, QA #339; X71 done for bunkers) The red aim warning only checks the full-power shot: close to a log, stump or tree, a softer shot at the marked power can hit it with no warning.
- [x] **X71** ✅ (dev, #337, bunkers) mdw-13, far left end of the corner bunker: the game suggests a 3 Wood, which hits the lip and barely moves; a 5 Iron or shorter gets out.
- [x] **X72** ✅ (dev, #330) Ball right against a tall rock: no grey veil over the screen (the camera is inside the rock), the red marker leaves the ball visible, and the warning doesn't say "0 yd" or "change your power" when no power helps. (The two caches are refreshed in MP3b.)
- [x] **X73** ✅ (dev, #330) A stone or scenery tree right at the end of a hole's map leaves its painted shadow as a long dark stripe on the ground beyond (found in MP3a).
- [x] **X74** ✅ (dev, #334, QA #335) On a high shot over the rocky peak, the following camera flies through its top and the rock vanishes for about a second (QA #333, B2: alp-02, ball at (-20, -255), full S Wedge at (-17, -292)). Best: the camera rises over or goes round a tall rock.
- [ ] **X75** (S, dev, Low, from #334) A ball that stops under the great oak (mdw-13 from (17.3, -180), full P Wedge at (-26, -155)) is seen from above the crown until the aim view. Rising and falling alone can't fix it; the camera needs a sideways or backward move.
- [x] **X76** ✅ (dev, #341, from QA #339) Aim warning, second step: name the club that really gets over ("use a 7 Iron") instead of "a higher club", also where only "aim around it" shows; and keep it calm while turning past trees: words that don't change back and forth, no buttons jumping when the message grows to two lines.
- [ ] **X77** (S, dev, Low, from #342) On alp-06, mdw-06 and some others, a high shot drops behind the meter panel for up to 1.5 s in flight. The tip-down built for steep edges would fix it, but changes how today's holes are filmed: show the owner a before / after first.
- [x] **X78** ✅ (dev, #343, from #341) While a warning shows, the red label says where the ball hits ("hits at 84 yd") instead of the full-power distance. PM advice: yes.
- [x] **X79** ✅ (dev, #346, from QA #345 B1) A topped tee shot on alp-06 that falls behind the wall leaves seconds of plain green on screen: keep the ball, or where it falls, in view.
- [x] **X80** ✅ (S to M, dev, #347, owner chose the opening flight, from #344) Show the rock wall of alp-06 before or during the tee shot: today only the landing camera does, about 1 tee shot in 4. Options: the flyover turns round for a moment; the first tee shot always uses the landing camera.
- [x] **X81** ✅ (S, dev, #349, High, from #348) A rare crash in the camera code of #346, on main, freezes the game until a reload: a ball that is only hidden after it stops gives `planOver` an empty list. Known case: alp-06 tee, 9 Iron, 20.5%, 4.6° left.
- [x] **X82** ✅ (S, dev, #350, from #349) Safety net: an error while planning the camera or drawing one frame can't freeze the game; a way out if every frame fails.
- [ ] **X83** (M, dev, owner to decide, from #350) Save a round in progress on the device, so closing or reloading the page doesn't lose it: "Continue your round" in the menu.
- [x] **HC1** ✅ (S, dev, #352) Less clutter (owner, 2026-12-29: "There should not be all these notes on the hole introduction. Let the player figure it out by itself"): the intro card shows only hole, par, yards, course and Tee off.
- [x] **HC2** ✅ (S to M, dev, #353) Less clutter on the HUD while playing: which lines go or show only when they matter (the "Tee box · easier timing" line, the "Aim and pick a club" line, the meter's small words).
- [x] **GD1** ✅ (PM, owner asked) A guest game designer with no team context reviewed the whole game: `docs/reviews-game/2026-12-30-guest-game-designer.md`. The PM re-ran the putting and swing numbers: they hold. Suggestions only; **nothing is approved until the owner picks**. Note: the swing edge (its change 3) is the owner's own S17 pick ("harder is much better").
- [x] **MP4c** ✅ (S, course designer, #348, from #346) alp-06: the rock floor in the gaps of the wall slopes about 20%, so a weak ball creeps for up to 8 s. Try about 28% or more (untested); nobody may get stuck, same measurements as #344.
- [ ] **X68** (XS, owner's call) alp-08: one grey mountain face fills much of the sky; turn that hole's horizon if the owner dislikes it (`HORIZON_AT.hornPeaks`).
