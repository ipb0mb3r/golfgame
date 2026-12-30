# Pocket Links: Prototype Design Document

> **For agents:** This is the source of truth for gameplay and architecture: **the rules as they are today**. Each section has **Rules** (must be true), **Tunables** (numbers that live in config, with today's values) and **Acceptance** checks (testable). ✅ / 🟡 / ❌ shows what the code does today. If the code and this document disagree, raise it in your PR. Don't silently change either one.
>
> **How we got here** (who decided what, when, old values, PR numbers, QA notes) lives in [`docs/HISTORY.md`](HISTORY.md), grouped by the same section numbers. Section numbers and headings here are stable: code and other docs point at them ("DESIGN §3", "§8b").

---

## 1. Vision

An original arcade golf game in the spirit of *Hot Shots Golf* and *Mario Golf*: easy to pick up thanks to the 3-click swing, with depth from terrain, slopes and weather. It runs in a browser on desktop and mobile.

**The prototype is about how the game feels, not how much content it has.** Success means a shot that feels good, a ball that behaves believably on hills and greens, rain that changes how you play, and a full round you can play from the menu to the scorecard.

### Design pillars
1. **Readable:** the player can always tell why the ball did what it did (slope readout, wind arrow, surface name after each shot).
2. **Skill-based timing:** the 3-click meter decides most of the outcome.
3. **Terrain matters:** slopes, surfaces and rain change the roll in ways you can predict.
4. **Tunable:** every feel parameter lives in config.
5. **One engine, many holes:** a new hole is a data file, never a copy of the engine.

### Out of scope for the prototype
Characters and stats, multiplayer, online features or accounts, a shop or unlocks, full audio, a career mode, an advanced spin UI, and real-golf accuracy.

---

## 2. Core loop

```
Main Menu → Select Hole Set → [ Hole: Aim → 3-Click Swing → Flight → Bounce/Roll → … → Holed ] × N → Scorecard → Menu
```
✅ All of it exists (menus §8, rounds §8, hole flow §4).

---

## 3. The 3-click swing ✅

### Rules
| Click | Action | Result |
|---|---|---|
| 1 | Start the swing | The meter fills from 0 toward 1 |
| 2 | Set the power | Locks the power (the power mark stays on the bar). ✅ **SW1:** the marker keeps going at the same speed to the top of the bar (the lie's cap), then turns back toward the impact zone. See "Missed clicks" for what happens when the meter reaches 1 with no power click |
| 3 | Set the accuracy | The marker's distance from the impact zone at 0 sets the hook or slice |

**Accuracy and curve**
- Inside `±SWEET`: straight shot. Early (acc > 0) = hook, curving left. Late (acc < 0) = slice, curving right.
- Outside the sweet spot the curve error is `sign(acc) × 0.2 × (|acc| / 0.2) ^ CURVE_SHAPE`. `CURVE_SHAPE = 1` (default) is linear (error = acc, near-misses hurt); `2` makes small misses curve gently. All shapes give the same error at |acc| = 0.2 (`CURVE_SHAPE_REF`).
- If the marker reaches `METER_MIN` without a third click, the shot is a huge slice (see "Missed clicks").

**Putting is 2 clicks** ✅ (S14)
- With the **putter**: click 1 starts, click 2 sets the power and hits the putt. No accuracy phase.
- **A putt is always struck straight** along the aim: no pull, push or curve from timing (`resolveShot` ignores `acc` and a `'shank'` outcome for the putter).
- Every other club (full shots, chips, also from the fringe or the green) keeps 3 clicks. `swingClicks(club)` (core) says which; the game arms the meter as a putt meter (`m.putt`) at click 1.
- **The putt bar** shows only the power side (0 to 1 across the whole bar), its 4 sections and the ⚑. The accuracy side, window, edge lines and "◀ accuracy" label are hidden. The marker stays inside the rounded left end at 0 (`HUD.puttMarkerMinPx`, 8 px).
- Hint: "Putt: click to start, click again to set power". A putt's lie line has no timing part (e.g. "Fringe · max 95%"). Both follow HC2 (§8): the hint stops once putting is learned, the lie line shows only on harder ground.
- **No timing grade on a putt:** no "Nice shot!" / "Perfect!" flash (a mini putt still says "Topped!"; holed, lip-out and result flashes unchanged).
- Space, a click or a tap all work as for a full swing.

**Inputs**
- Swing: Space, a click or tap on the course, or the SWING button. Aim: ◀ ▶ / A D. Club: ▲ ▼ / W S.
- ✅ **Held aim** (X14, `core/aim.js` `aimTurn`): holding an aim key or on-screen aim button turns the aim **every frame by game time** (never the OS key repeat), so the speed is the same at any frame rate.
  - Starts at 0.4× (`AIM_START_K`; a tap is a fine nudge), reaches the aim speed (`AIM_SPEED`, `AIM_SPEED_PUTT` with the putter) after 0.3 s (`AIM_RAMP_S`), and held past 1.2 s speeds up gently to 1.6× (`AIM_FAST_K`) over 0.8 s.
  - **Shift + A / D** turns at 0.25× (`AIM_FINE_K`) for fine aim. **Shift + the arrow keys** move the impact dot (Ball control below); plain arrows aim.
  - All four are `?tune=` tunables, e.g. `?tune=AIM_START_K:0.6,AIM_FINE_K:0.3`.
  - The aiming view's free band (V1, `measureFrame`) is measured only when the state changes, a HUD panel changes size or the window resizes, not on every aim step.
- ✅ **Only a primary press swings** (Gate A C7): a mouse needs its left button (right and middle clicks do nothing; a right click on the course opens no menu). Every finger counts on a touch screen, so two-thumb play works (hold Aim, tap SWING). Ctrl / Cmd / Alt + Space is a browser shortcut, not a swing.
- ✅ **The meter reads the real click time** (S16): each click carries its event `timeStamp`, and core moves the marker to that moment before reading it (`pressMeterAt` / `tickMeterTo` in `swing.js`; each move capped at `MAX_METER_DT`). The same click times give the same swing at 30, 60 or 144 fps (tests/meter-clock.test.js).
- The meter runs in real time (`meterDt` capped at 0.1 s) so slow devices don't make it easier.
- ✅ **The run-on** (SW1, owner 2026-12-14, genre standard): after the power click the marker runs on to the top (meter phase `runon`), turns there (keeping any overshoot) and comes back through the accuracy zone. The accuracy window, its size and its timing relative to the marker are unchanged; the marker is back at 0 `2 × cap / METER_SPEED` s after click 1 whatever the power (≈ 1.74 s), so a low-power shot waits a little longer for its accuracy click. **A click during the run-on does nothing** (no accuracy taken, no cancel); the hint says "Power set! Wait for the marker to come back for ACCURACY". It follows S16 (the same click times give the same swing at any frame rate). Putts (2 clicks) never run on. `METER_RUN_ON` (`?tune=`, 1 = on, the default; 0 = the marker turns back at the power click, as before SW1).

**Default aim** ✅ (S18). Each shot starts aimed at a sensible point, not at the pin, so the player adjusts to the flag and reads the wind:
- **On the green or the fringe** (a putt, or a chip from the fringe with a club): the cup.
- ✅ **Within `CHIP_AIM_RANGE` (30 m, tunable) of the cup, on any surface:** the cup. `play.targetKind` is `'chip'`; the scorecard says "Aim: the cup (within 33 yd)". `?tune=CHIP_AIM_RANGE:0` turns it off.
- ✅ **Every tee shot (par 3, 4 and 5): straight ahead along the tee's facing** (S21).
  - **The facing** (`play.teeFacing()`) is straight down the hole's −z axis (every tee box is drawn square to it), unless the hole's optional `teeFacing: { x, z }` names the point a turned tee box faces (set by the course designer).
  - The aim point is on that line at the selected club's **carry** × `TEE_AIM_CARRY` (1, `?tune=TEE_AIM_CARRY:0.9`), not a solved spot, so it may end in the rough, a bunker or under trees and the player adjusts. It moves with the club (the direction stays).
  - `play.targetKind` is `'tee'`, scorecard "Aim: straight ahead (tee)".
  - **The tee auto-pick** is the shortest club that reaches the landing area: a par 4/5's optional `aimTarget`, a par 3's green centre, else the cup (rule 3 of "Club auto-pick"). `aimTarget` does not steer the aim.
- **Everything else** (approaches, bunker shots): the **centre of the green** (`features.green`).
- ✅ **Lay-up points** (X63): a hole may list `layups: [{ x, z }]`. When the straight line from the ball to the green centre crosses a penalty surface (water, OB), a full shot's default aim is the nearest lay-up point ahead of the ball (closer to the cup, at least `LAYUP_AIM.minAhead` 30 m away), and the auto-pick reaches it. No wet line or no such point: the green centre. mdw-09 has one.
- The ⚑ mark and the auto-pick use the distance to this point (`play.targetDist()`), also after the player turns the aim. The HUD "To pin" is unchanged; the aim line ends in the aim marker (S22).
- `play.target` / `play.targetKind` say where it aims. The scorecard shows it under the lie ("Aim: green centre / straight ahead (tee) / the cup / the cup (within 33 yd)"), and so does the debug overlay.

**The aim marker; the ⚑ is for putts only** ✅ (S22)
- Full shots and chips show no ⚑. The player reads distance from the **power bar's 4 equal sections** (25/50/75/100%, `POWER_SECTIONS`) and the **aim marker**.
- The aim line (3D and minimap) ends where a straight, no-wind shot at 100% **lands** (carry, hills included; the same point as "max N yd"), with a short bar across the line where 25%, 50% and 75% land.
- The label at the marker: carry in yards and the ground there, e.g. "164 yd · Flat", "152 yd · ▲ 5 yd" (landing spot above the ball), "▼ 3 yd". "Flat" within `AIM_FLAT_RISE` (0.5 m, tunable).
- Carry is exactly linear in power (`launchVelocity`: carry = power × club carry; within 0.003 of 25/50/75% on flat ground and ±5% slopes), so a section of the bar is a quarter of the carry along the line.
- **On a capped lie** (rough 85%, sand 50%) the marker sits at the cap, greyed; no "max N%" in the label (the bar and the lie line show it). Only the ticks below the cap are drawn, so a tick means the same power everywhere.
- Wind stays the player's read. A putt keeps the small ring and the ⚑.
- **Minimap:** its aim line shows only the 50% tick (`MINIMAP_TICKS`) and the end triangle (the 3D line keeps all three ticks). The minimap is 1.2× bigger (`MINIMAP_SCALE`, `?tune=`); `hud.js` `fitMinimap()` shrinks it (same shape) only as far as needed to end above the bottom panel, or lets a narrow one run down beside the panel on a wide landscape screen. ⏩ Skip may sit over its corner while the ball moves.
- The "◀ accuracy / power ▶" labels sit below the accuracy frame.
- **The accuracy window** has two thin, semi-transparent edge lines 6 px above and below the bar, behind it, so the window is easy to find and the moving marker stays the highest-contrast thing.
- `play.aimMarks()` / `aimMarkLabel()` (core) give the marker, ticks and label.
- **The 3D marker** is a small cone pointing down at the landing spot, hovering just above it, with a small dot on the ground under it and the label just above. Size = `HUD.aimPin.screenK` × camera distance, clamped to 0.6–4.5 m, × `AIM_PIN_SIZE` (1, `?tune=`). Colours: yellow, grey capped, red tree, blue water / OB. The putt ring is never drawn round a full-shot marker.

**Hazard warning: blue** ✅ (S23)
- When the marker's landing spot (full power, or the cap on a capped lie) is on a penalty surface (water, OB, or a surface a hole makes a penalty), `play.aimMarks().hazard` is `{ id, name }`; the marker, its label and the minimap's aim line turn **blue** (`#46b4ff`), and the label names the penalty: "215 yd · Water", "293 yd · OB" (`aimMarkLabel`).
- Blue wins over capped grey (the label stays the capped carry). The obstacle warning (K4, red) wins over blue: the ball would hit the tree first.
- It is where the ball **lands**: a ball that lands on a creek's lip and runs in is not flagged. A putt never warns. No hint line.
- Examples: `?scenario=mtn6-feeder-bank` with the 3 Wood, `?hole=mtn-03` with the Driver (OB), `?scenario=mtn5-carry-pond` with the 5 or 7 Iron. tests/aim-hazard.test.js.

**The ⚑ mark** (putts only; the core value `play.pinPower()` is kept for every shot: validateHole and tests use it)
- Shows the power needed to reach the default aim point (the pin for a putt), adjusted for elevation (S12).
- ✅ It is the power at which the ball **comes to rest** there (S15): core plays the whole shot (flight, bounces, roll, slopes, cup) on a second, invisible ball with no wind and a straight hit (`play.restPoint()`), so a long club's run-out is included. With no wind and a straight shot, every club at 100–180 m finishes within 2 m of the target on flat ground and on ±8% slopes (tests/pin-mark.test.js).
- Where no power finishes there (a short ball rolls back off a bank while a longer one carries onto the top), the ⚑ takes the power with the closest finish. Reading a ridge stays the player's job.
- ✅ **Chips stop short:** within `CHIP_AIM_RANGE` of the cup, with a club (not the putter), the ⚑ marks a finish `CHIP_FLAG_SHORT` (1.5 m, tunable) **short** of the cup, so a perfect ⚑ chip leaves a short putt. Compare `?tune=CHIP_FLAG_SHORT:0` or `:3`.
- Above the lie's cap it sits in the greyed part (out of reach with this club). Near the right end of the meter the flag is drawn on the left of its line so it isn't cut off (H1).
- The club is picked automatically each shot (see "Club auto-pick"); the player can change to any club in the bag.

### Club auto-pick ✅ (task S13, decided 2026-11-16 by the game designer)
In this order (`clubs.pickClub`):
1. **Green**, or the fringe closer than `FRINGE_PUTT_DIST` (18 m): the putter.
2. **Bunker:** the sand wedge (if the hole's bag has one) when it reaches the default aim point within its own bunker cap (75%): it is the bunker club near the green. From a far bunker, rule 3 applies inside the 50% bunker cap (never the Driver), so a fairway bunker is a real recovery choice. ✅ **Over the lip (X71):** if that club's full shot would fly into the ground within `LIP_NEAR` (30 m) while still climbing (the bunker's own lip), the pick moves up to the first higher club that gets out.
3. **Everywhere else:** the shortest club that reaches the target within the lie's cap (its capped reach, hills included, is at least `AUTO_CLUB_REACH` × the distance). **The Driver only counts on the tee**, so it is picked only from the tee and only when the 3 Wood doesn't get there. When nothing reaches: the longest club that counts (the 3 Wood off the fairway).

"Reaches" means the distance to the default aim point (the green centre); on the tee, to the point the tee faces (`teeFacing`, `aimTarget` or the green centre). Rule 1 uses the distance to the cup. The player can still pick any club with ▲ ▼ / W S, including the Driver from the fairway.

### Missed clicks ✅ (task S8, decided 2026-11-16 by the game designer)
**Principle:** every click has one clear meaning, and doing all 3 clicks is always the best outcome. The player must always be able to see what the next click will do.

| What the player does | Result | Stroke? | Feedback |
|---|---|---|---|
| All 3 clicks | Normal shot | Yes | |
| Power click within `POWER_GRACE` (≈0.15 s) after the meter reaches 1 | Counts as power = 1, then a normal accuracy click | Yes | "MAX!" flash when the meter reaches 1 |
| Start + power, **no 3rd click** (marker reaches `METER_MIN`) | **Huge slice**, curve error `NO_ACC_ERR` | Yes | "Shanked!" |
| Start, **no power click** (grace window passed), then a click on the way back | **Mini shot**: power = `MISSED_POWER_FRACTION`, accuracy from where the click lands | Yes | Meter turns red with "No power" after the grace window, then "Topped!" |
| **Start only**: no click after the first one, marker reaches `METER_MIN` | **Swing cancelled**, back to aim | **No** | "Swing cancelled" |

Tunables (config.js): `POWER_GRACE = 0.15` s, `NO_ACC_ERR = 0.6`, `MISSED_POWER_FRACTION = 0.15`. The overpower zone (S9) is a separate, later idea.

✅ **On a putt** (2 clicks) the same rules apply at the power click; the 3rd-click rows go away:
| What the player does on a putt | Result | Stroke? |
|---|---|---|
| Both clicks | Normal putt, straight along the aim | Yes |
| Power click within `POWER_GRACE` after the meter reaches the top | Power = 1 ("MAX!"), the putt goes right away | Yes |
| Start, no power click (grace passed), then a click on the way back | **Mini putt**: power = `MISSED_POWER_FRACTION`, straight ("Topped!") | Yes |
| Start only, the marker comes back to **0** | **Putt cancelled**, back to aim | **No** |

A putt can't be shanked. The putt meter's bottom is 0 instead of `METER_MIN`, so a start-only putt cancels when the marker is back at 0 (≈ 1.74 s after the start click at `METER_SPEED` 1.15; ≈ 1.91 s for a full swing).

How it's built (`core/swing.js`):
- Meter phases: `power → grace → nopower` and `power → runon → accuracy` (SW1; `power → accuracy` with `METER_RUN_ON` 0). A grace click ("MAX!") goes straight to `accuracy`: the marker is already coming back.
- At 1 the marker turns back right away (no pause at the top). For `POWER_GRACE` s a click is still the power click (power = 1, the marker keeps going, so the accuracy timing is unchanged). After that the meter turns red with "NO POWER" and the next click is the mini shot.
- A swing ends with an `outcome`: `normal`, `shank` (no 3rd click), `topped` (mini shot) or `cancel` (no shot, no stroke; `play.swing()` ignores it). The HUD hint says what the next click does until the player has learned it (HC2, §8).

### Lie: power cap and accuracy window ✅ (task S11, decided 2026-11-16 by the game designer)
**Principle:** the lie changes the swing itself, and the player can **see** it on the meter before swinging. What you see on the meter is what you get.

- Each surface has `maxPower` (power cap, 0–1) and `sweetScale` (multiplies `SWEET`).
- **The cap is the top of the meter.** The part above the cap is **greyed out**. The marker turns around at the cap, and the missed-click rules (grace, "MAX!", missed clicks) apply at the cap instead of at 1.
- There is **no hidden lie power multiplier**: power % maps directly to the club's distance, so the ⚑ stays honest.
- **The accuracy zone is drawn at its real width** (`SWEET × sweetScale`).
- HUD lie line: e.g. "Rough · max 85% · harder timing", shown only when the ground makes the shot harder (HC2, §8).
- Clubs can override per surface (the sand wedge in a bunker, the putter on the fringe and green).

| Surface | `maxPower` | `sweetScale` |
|---|---|---|
| Tee | 1.00 | 1.2 |
| Fairway | 1.00 | 1.0 |
| Fringe | 0.95 | 1.0 |
| Rough | 0.85 | 0.7 |
| Bunker | 0.50 | 0.4 |
| Bunker + sand wedge | 0.75 | 0.6 |
| Green (putter) | 1.00 | 1.5 |
| Rock (K1) | 0.90 | 0.8 |
| Deep rough ✅ (S24) | 0.30 | 0.25 |

- **Putter:** ignores `maxPower` on the fringe and the green (a club override, like the sand wedge), so a full putt always uses the whole putt range. It keeps the surface's `sweetScale` (green ×1.5, fringe ×1.0).
- **Deep rough (S24):** a punch-out lie ("the player should not land in deep rough"): from it a player only gets back to the fairway. Lie line "Deep rough · max 30% · harder timing"; `shape` 0.1 (barely curves). Tune with `?tune=deepRough.maxPower:0.25 | 0.30 | 0.35`. No club override (the sand wedge's stays bunker only, the putter's fringe / green). The aim marker, auto-pick (rule 3 inside the 30% cap), BC4 shaped preview and ⚑ read it from the surface table like any lie.
- Tune with `?tune=` (X8), e.g. `?tune=rough.maxPower:0.8,sand.sweetScale:0.6,sw.sand.maxPower:0.9` (clamped: `maxPower` 0.1–1, `sweetScale` 0.2–3). Later hooks: rain (W2) and slope lie (T6) may reduce `sweetScale` through the same function.

How it's built:
- `maxPower` / `sweetScale` live on each surface in `surfaces.js` (a hole can override them in `surfaceOverrides`); a club overrides them per surface with `lieOverrides` in `clubs.js` (the sand wedge; the putter for fringe and green).
- `clubs.lieFor(club, surface, surfaces)` is the one function that decides the lie (`play.lieOf()` for the ball's lie and current club).
- The meter's top is `meter.cap`; `resolveShot` also clamps power to the cap. The aim marker and club reach show the capped full shot.
- `play.pinPower()` places the ⚑ on the full 0–1 scale (above the cap = out of reach, in the grey part). It bisects on where `play.restPoint()` finishes (`LANDING_SIM.restIters` halvings, after a cheap bracket with the carry), keeps the answer until the club, aim, ball or target changes, and falls back to the closest finish (`LANDING_SIM.restTol`, 1 m).
- `restPoint()` uses its own ball and random numbers (restarted each time), so it never changes the real shot, the wind or the lip-outs.
- `landingPoint()` integrates the arc exactly and stops where it crosses the ground, so the aim marker and club reach agree with the real flight to a few cm.

### Ball control: the impact point ✅ (Phase BC, owner 2026-11-19; BC1, BC2, BC4, BC5)
Design in TASKS.md Phase BC (BC0). Core: `core/shape.js` `shapeOf`, `resolveShot({ impact, lieShape, handed })`, `play.setImpact()`.
- The impact point is `{ x, y }` in the unit disc as the player sees the ball (x < 0 left, y < 0 bottom). `play.impact` goes back to the centre in every `prepare()`. **A centre hit is exactly the shot without ball control** (same code path; baselines v1 and v2 unchanged). Putts ignore it.
- **Curve (BC1):** the ball launches `x × start°` to that side (right-handed: left impact = starts left). A constant push across the aim line brings it back by `BC_BACK` of the way at landing on flat ground with no wind (1 = lands on the aim line at any power; `push = −BC_BACK·G·sin(start)/tan(loft)`). It then rolls on toward the curve's side. Its carry is the club's along its own start line, so it comes down × cos(start) as far down the aim line (Driver full left ≈ 1.5% shorter). Handedness is the player's (TL3, `core/player.js`: `createHolePlay(hole, { player })`, `player.handed` 'right' | 'left'); `?tune=BC_LEFTY:1` maps into the player and mirrors x.
- **Height (BC2):** loft − `y × height°` (bottom = higher), clamped to `BC.loftMin..loftMax`. Carry stays power × club carry on flat ground (top and bottom keep the same carry), so the bar's sections and the ticks keep their meaning. The higher ball comes down steeper (the first-bounce `spinFactor` uses the new loft); the first bounce also keeps × (1 + y × `roll`) and the wind pushes it × (1 − y × `wind`).
- **Lie:** every effect × the surface's `shape` (tee, fairway, fringe 1; rock 0.7; rough 0.5; sand 0.3; deep rough 0.1; `?tune=rough.shape:0.6`).
- **Per club** (`clubs.js` `shape`, `?tune=driver.start:8` etc.): start° Driver 11.5, 3W 10.35, 5i 9.2, 7i 8.05, 9i 6.9, PW 5.75, SW 4.6; height° 2, 3.5, 4, 5, 6, 7, 8; roll 0.25 (Driver), 0.3 (others); wind 0.2.
  - Resulting feel on flat ground at full power: a full left impact bulges the Driver 10.7 m off the line (SW 1.5 m); bottom / top roll ≈ 0.53–0.72× / 1.3–1.9× of a centre hit (Driver 21 / 32 / 46 m); a 5 m/s crosswind drifts a bottom hit ≈ 1.4–1.6× and a top hit ≈ 0.6–0.65× as far.
- **Readability (BC4, "no surprises"):** with the dot off the centre, `play.aimMarks()` is the **shaped** shot (the real ball's flight steps, no wind, perfect timing).
  - The marker and the 25/50/75% ticks sit where it lands; `marks.shape` = `{ path, roll, rest }`, the ground track of the full-power shot.
  - Yellow aim dots follow `path` (out, then back); smaller white dots follow the roll to `rest`, where a small white ring shows where it stops. The minimap draws the same curve and a white run-out line. The 🔍 Landing view and the label use the shaped marker.
  - The K4 warning (red) flies the same shaped flight against the obstacles near it (the near-line band widened by how far the curve strays); the S23 hazard (blue) is checked where the shaped shot lands.
  - A centre hit gives exactly the unshaped value (no `shape`). The roll is played on the second ball (no obstacles, its own random numbers), like the ⚑.
  - tests/shape-preview.test.js: on every hole tee and scenario, every full club and six impact points, the real windless shot either lands exactly on the marker and stops at the shown end, or was warned; the landing view shows the shaped marker.
- **The control (BC5):** a ~64 px ball icon at the bottom right, in ⏩ Skip's row above the meter (Skip only shows while the ball moves; the icon only while aiming a full shot before click 1; hidden on putts, in the flyover and after the hole). A red dot shows the impact point, with faint cross lines and a small inner ring (the centre snap zone).
  - **Phone:** tap or drag anywhere on the ball (a press on it never swings). Within `IMPACT_UI.snap` (12% of the radius) of the centre = the centre. A **double tap** (two presses within `IMPACT_UI.doubleTapMs`, 320 ms) resets to the centre.
  - **PC:** **Shift + ◀ ▶ ▲ ▼** move the dot by `IMPACT_UI.keyStep` (0.25) on a grid (▲ = the top of the ball), so presses always come back to the exact centre.
  - A caption pill above the icon says what the dot does ("High · starts ◀ curves ▶"; hidden at the centre). The dot goes back to the centre every shot.
  - Rules in `core/shape.js` (`impactFromOffset`, `stepImpact`, `isDoubleTap`, `impactCaption`). On a 320 px phone the icon and caption clear the 🔍 button, the meter and the minimap.

### Tunables (today)
- `METER_SPEED = 1.15`, `METER_MIN = -0.2`, `SWEET = 0.045`, `CURVE_SHAPE = 1`, `CURVE_K = 28`, `WIND_K = 0.3`. At 1.15 the perfect window is ≈ 78 ms (±0.045 / 1.15 per second); on the tee (×1.2) ≈ 94 ms.
- Tap delay on phones makes tight windows feel harder; a later task can add an input offset that behaves the same at every frame rate (the meter reads event times, S16).
- Clubs (carry m / loft °): Driver 215 / 12, 3W 195 / 17, 5i 170 / 21, 7i 150 / 26, 9i 125 / 32, PW 105 / 38, SW 75 / 46 (sand), Putter. Each hole can limit the bag (hole 1 has no driver).

### Acceptance
- [x] The same (power, acc, club, lie) always gives the same launch parameters (unit test). *(tests)*
- [x] Early and late timings give opposite curve signs (unit test). *(tests)*
- [x] Power 0 and power 1 are both handled without errors. *(tests)*
- [x] Each row of the "Missed clicks" table gives its result (unit tests on the meter state machine with scripted click times), and a cancelled swing doesn't change the stroke count. *(tests/missed-clicks.test.js)*

---

## 4. Ball physics ✅ (one engine for both holes since Phase 0)

### Ball states
`aim → power → (grace | nopower) → accuracy → flight → roll → wait → (aim | holed → result)` plus `intro` and `flyover`. `grace` and `nopower` are the missed-click phases (§3). A putt skips `accuracy`: `aim → power → (grace | nopower) → roll → …`. Penalties go through `wait`.
- ✅ The lists and the predicates (`isSwinging`, `isAimingState`, `isAimView`, `isBallMoving`) live in one place, `src/core/states.js`; core, HUD, camera and input use them, and a test checks every meter phase is covered.

**Hole flow** ✅ (decided in core, `play.js`)
- `play.swing(result)` is the only way to hit the ball (null for a cancelled swing, while the ball moves, or after the hole is over).
- When a shot ends, core sets `play.next`: `aim` (stopped), `returnToLast` (penalty), `holed`, or `pickedUp` (strokes incl. penalties reached `maxStrokes`; holed on the last allowed stroke still counts as holed).
- The game waits (`TIMING`), shows it, and calls `play.proceed()`. A finished hole sets `play.finished = { holed, pickedUp, strokes, par }` for rounds.

**The ball's look** ✅ (X53; looks only, no physics, nothing in `src/core` but tunables)
- The drawn ball turns with its travel (`src/game/ballRoll.js`): on the ground by distance / `BALL_R` around up × direction (rolls without slipping); in the air it keeps its last spin and fades it (`BALL_SPIN_DECAY`, 1/s). No spin on a new shot, hole, drop or skip.
- Mostly white with a small generated texture picked by `BALL_LOOK` (`?tune=BALL_LOOK:n`): 0 plain, 1 dimple dots (default: many small soft dimples, evenly spread on a Fibonacci sphere), 2 seam stripe in the set's `accent`, 3 ring mark + dots. Dimples: `BALL_DOT_COUNT` (280), `BALL_DOT_SIZE` (texture px, 4), `BALL_DOT_TINT` (0.55).
- **Backspin (X53c):** a full swing (not a putt) launches the drawn ball with backspin: it turns about up × shot direction opposite to a forward roll, at `BALL_AIR_SPIN` rev/s (default 2; 0 = off) × club loft / 46 (S Wedge) × (0.5 at power 0 .. 1 at full power), faded with `BALL_SPIN_DECAY` (`backspinRate`). On landing it blends into the ground roll over `BALL_FX.blend` (0.15 s): no snap, a small "check".
- Idea, not done: sidespin tilt from the shot's curve.

### Rules
- **Flight:** gravity `G`, wind (`wind × WIND_K`), and a sideways curve from accuracy. No air drag (the carry is solved analytically from the club's carry and loft).
- **Bounce:** when the ball touches the ground (`ball.y <= heightAt(x,z)`), the velocity is reflected around the **terrain normal**. Vertical bounce × `rest`, horizontal speed × `keep`. The first bounce is also scaled by the club's `spinFactor` (high lofts stop faster). Under 1.2 m/s bounce speed, the ball switches to roll.
- **Roll:** friction `decel` (m/s²) from the surface, plus slope gravity `ROLL_G = G·5/7` along the gradient.
- **Rest:** on a slope, a stopped ball stays put if the slope force is below `decel × STATIC`. Otherwise it creeps (below `CREEP` m/s friction blends down so the ball trickles instead of stopping dead).
- ✅ **Rolls always end** (P10). Two more rest rules, so no roll on a real hole reaches the 40 s `ROLL_TIMEOUT` safety net:
  - a ball slower than `STOP_SPEED` (0.06 m/s) for `STOP_TIME` (0.5 s) in a row is at rest, even if the slope still pulls a little;
  - a ball that has crawled (slower than `CREEP`) for `CRAWL_TIME` (8 s) gets full friction again: where the grass can hold it, it stops within a fraction of a second, then the rule above rests it. On a slope steeper than the grass can hold (pull > `decel`) it keeps rolling.
  - The `stopped` event says why: `reason: 'still'` (the normal rule), `'settled'` (one of the two rules above) or `'timeout'` (the safety net). tests/rest.test.js plays a grid of putts and full shots on both holes and expects 0 timeouts.
- **Cup:**
  - The ball drops if it's within `CUP_R` (strictly: a ball exactly on the edge stays out) and slower than `CUP_CAPTURE_SPEED` (3.2 m/s).
  - A faster ball **lips out** (deflected and slowed) and can't drop until it has left the cup (G8): it can drop again once it has rolled more than `CUP_R × 1.5` away and comes back.
  - A ball that comes to rest over the cup drops. A ball landing on the fly within `CUP_R × 1.4` goes straight in.
- ✅ **Flagstick (FL1):**
  - The pole in the cup is an obstacle for every shot except putts (putts keep the cup rules above: the stick counts as out). A thin vertical cylinder at the cup, `FLAG_R` (0.025 m) wide and `FLAG_H` (2.6 m) tall; `?tune=FLAG_H:0` takes it out.
  - A ball that touches it in the air or on the roll (swept, like a trunk) drops dead: the speed into the pole comes back × `FLAG_REST` (0.15), the speed along it × `FLAG_KEEP` (0.2), and a falling ball keeps falling. Then the normal cup rules decide: a ball that lands within `CUP_R × 1.4` is in, otherwise it stops by the pole. No auto-hole. Event `hitFlag` { rolling }. On the roll it can only happen after a lip-out.
  - The pole is **not a tree**: the aim line, the marker, the K4 warning (never red), the shaped preview (BC4) and the ⚑ ignore it.
  - Rough rate (flat test green, ⚑ power ±12% / ±3°): 1–5% of 15–25 m chips hit the pole, about half of those drop in; approaches hit it on the hop. tests/flagpole.test.js.
  - **What the player sees** (src/game): the pole and cloth are drawn from the same `FLAG_R` / `FLAG_H` (`FLAG_H:0` removes both). A hit flashes **"Off the pin!"** (once per shot; "In the hole!" replaces it when it drops) and the stick rocks a little away from the ball and settles (≈ 1.5 s; `FLAG_FX` in config.js).
  - **On putts the stick stays drawn**, hidden only while the ball is within `FLAG_PUTT_HIDE` (3 m, `?tune=`; 0 = never hide) of the cup with the putter selected or a putt rolling (`obstacles.pinShown`; looks only). Full shots and chips: always drawn.
  - Practice spots: `h1-pin-chip` (20 m chip) and `h1-pin-approach` (90 m P Wedge at the pin).
- **Penalties:** water or out of bounds gives +1 stroke and the ball goes back to the last position.
- **Lie:** the surface the ball rests on caps the next shot's power and scales its accuracy window (§3 "Lie"). Power % is always the same share of the club's distance.
- ✅ **Skip (X9):** about 1 s after the hit (`TIMING.skipAfter`) a **⏩ Skip** button shows above the meter while the ball flies or rolls; **Space** or **Enter** do the same.
  - `play.skip()` runs the remaining fixed steps at once with nothing drawn, so the end is identical to watching it (same spot, strokes, lip-outs, `play.next`; tests/skip.test.js at 30/60/144 fps and different skip moments). Events go through the usual flow (flash text, penalties, holed, picked up).
  - A tap on the course or SWING never skips, so an extra swing tap can't skip a shot by accident.
- **Timestep:** a fixed-step accumulator: only whole 1/240 s steps, the remainder waits for the next frame, so a shot ends in the same place at any frame rate. The flight is sped up ×1.35 for game feel (`FLIGHT_SPEEDUP`).

### Known problems fixed in Phase 0
- ✅ Frame-rate dependent results → fixed-step accumulator (F3).
- ✅ `Math.random()` in lip-outs and wind → seeded RNG (F5). The game seeds it from `?seed=<n>` or, without it, from the clock.
- ✅ Physics constants and surface values duplicated → `src/core/config.js` and `surfaces.js` + `surfaceOverrides` (F6/F7).
- Details in HISTORY.md §4.

### Camera ✅ (Phase V, owner 2026-11-18)
Where the camera stands is pure math in core (`src/core/views.js`, tests/views.test.js); `src/game/camera.js` only eases toward it. **Never a blind shot**, in phone portrait and landscape.

**V1 aiming view**
- Full shots: 7 m behind the ball on the aim line, looking at the ground 30 m ahead (`CAM.aim`), height 2.6 m × `CAM_AIM_HEIGHT` (default 1, `?tune=`). Putts: 3.5 m back, 1.6 m up, looking 5 m ahead (`CAM.putt`).
- One correction: when the ball would show below the **free band** (from the lowest top panel over the screen's centre down to the top of the meter panel, `sessionHud.js measureFrame`), the camera tilts down (same spot) so the ball sits at `CAM.ballMax` (97%) of the band.
- ✅ **The ball is never behind a button (X69).** A button above the meter that covers the screen's centre column (within `CAM.ballProbe` 16 px; ▦ Slopes on a phone in portrait) lowers that limit: the whole drawn ball stays `CAM.ballGap` (4 px) above it (measured while aiming, `sessionHud.js`; kept during the swing, so pressing SWING doesn't move the camera). 👁 Read from above keeps the ball above the buttons and the meter too. Looks only.
- ✅ **Above a steep edge the camera looks out, not down (MP4, `edgeTilt`, `CAM.edge`).** When the ground 30 m round the ball lies far below it somewhere (from 11 m, full at 14 m), a full shot's view tilts down at most 0.16 m per m (about 9°, a normal tee's look): the ball, the aim mark, the green below and the peaks with sky. The limit depends on where the ball lies, not on the aim, so turning never makes the view jump. On today's holes the most is 10.1 m, so none of their aim views changed (tested). Putts are not touched. Look: `?hole=dev-steep-tee` (19 m) and `dev-steep-tee-25`; spots `?scenario=st-tee`, `st-edge`, `st-foot-up`, `st-foot-green` (and `st25-…`); tests/steep-tee.test.js.
- The marker may be off screen (the 🔍 Landing button shows it). Test: on every hole, scenario and club, portrait and landscape, the ball is in the band.

**V2 view button** (small, above the meter on the left, only while aiming before click 1; ⏩ Skip uses the right side of that row while the ball moves). Optional: nothing needs it.
- A **tap** opens a view until tapped again; **holding** it (> `CAM.holdMs`, 300 ms) shows the view until released; **V** on a keyboard is a tap.
- Full shots: **🔍 Landing**, from behind and above the marker looking at it (the marker in the free band).
- Putts: **👁 Read** steps through **from above** (ball and cup both in the band, the putt up the screen, the grid if the green has one), then **low** (crouched 3 m behind the ball at 0.45 m, looking at the cup), then back. The label says what the next tap does (↩ Back on the last view).
- Aiming and changing club still work in a view; click 1 or a new shot returns to the aiming view.

**V3 flight camera variety** (`pickFlightView`)
- Views: **behind** (the chase camera), **side** (a spot 40% down the line and 17% of the carry to one side, at least 15 m up, above the canopy; hands over to behind at the first bounce), **landing** (25 m past the predicted landing, 9 m to one side, 7 m up, watching the ball come in and roll; behind once the ball runs 40 m past it).
- **The pause after the hit:** after a full shot the camera stays at address for `CAM_FLIGHT_HOLD` (1.2 s) and only turns to watch the ball leave (`flightHolds`); then the chosen view starts (a standing camera is a cut and turns to keep the ball in view). `CAM_BEHIND_STAY` 1 keeps a behind shot at address until the ball first lands. Putts don't hold.
- Choice: putts and shots carrying under `CAM_VARIETY_MIN` (60 m) are behind; otherwise a weighted draw `CAM_W_BEHIND` / `CAM_W_SIDE` / `CAM_W_LANDING` (0.5 / 0.25 / 0.25). No view more than `CAM_MAX_RUN` (2) shots in a row, landing never twice, counted **across the round** (starts over with a new game or Play again).
- **Never blind:** a side or landing spot is used only if it is in bounds and sees the landing spot, the top of the flight and the start past the hills and the in-play trees and rocks. A side camera that can't first tries higher and further out (`CAM.side.tries`: +12 m; +12 m and 8% further; +25 m and 12%; +40 m and 18%), then the same on the other side; a landing camera tries the other side; else behind. Side is possible from every Mountain 9 tee and landing area (test).
- **Seeded:** its own RNG stream (`createRng(hole seed ^ CAM.viewSalt)`, 2 numbers per shot), so the physics, lip-outs and leaves never change.
- **Settings → Flight camera: Varied / Classic** (Classic = always behind; also `?tune=CAM_VARIETY:0`).

**A ball that falls from a steep edge stays in the picture (MP4, `ballTip`, `tipLook`).** Only for a shot from above a steep edge (the rule of V1 above): the following camera's look trails the ball, and on the long way down the ball fell out of the picture for about a second. There the look tips down after it, at most 1.6 rad/s, so the ball stays above the meter panel. All other shots are filmed as before.

**A weak shot over a steep edge stays in sight (X79, `core/edgeCamera.js`, `CAM.over`).**
- Only for a full shot from above a steep edge (the rule of V1 above; of the real holes only alp-06). The ball's whole way is known at the hit (`play.flightTrack`), so the game checks whether the ground, a rock or a tree would hide the ball from the usual camera for more than **0.8 s** in a row (the 1.3 s it lies still before the next aim count too).
- If so, the camera **cuts once**, when the ball would go out of sight, to a **standing spot** that sees it the rest of the way, and turns with it. Usually that is 4 m above the tee's height, out over the edge, looking down. It takes the nicest spot that never loses the ball for more than 0.1 s: behind the ball rather than beside it, about 14 m from its way, not higher than needed, at least 3 m over the ground, not in or against a rock, in bounds. So that the picture never whips round, it keeps 8 m from the ball, looks down 76° at most and turns 2.6 rad/s at most (dropped only when no such spot sees the ball). If no spot is better than the usual camera, nothing changes.
- A ball that is hidden only once it has stopped (X81) is still seen where it lies: the cut comes 0.3 s before it stops at the latest.
- **Then the next aiming view:** the camera glides back to it, or cuts there when a rock or the ground is in the way.
- A shot whose ball stays in sight is filmed exactly as before. A ball that ends out of bounds or in the water doesn't count its lying still. ⏩ Skip before the cut: no cut; after it: the camera turns to where the ball stopped. Looks only. tests/edge-camera.test.js. Try `?scenario=alp6-cliff-tee`, 5 Iron, about 12 %.

**The camera goes over tall rocks (X74, `core/flightAvoid.js`, `CAM.avoid`)**
- While it follows the ball (the behind view, also after a side or landing camera hands over) the camera never flies through the boulder, the rocky peak, the cliff or the great oak's crown: it **rises over** them and comes down again, 2 m above the top. It only ever goes up; where it stands over the ground and how it follows are as before.
- Planned once per shot: the ball's way is known at the hit (`play.flightTrack`, the same physics on a second ball, 24 frames of it per drawn frame), so the camera starts rising in good time and the hit has no hitch. A shot that can't get near a piece (`canMeet`) isn't planned at all. It rises at most 12 m/s and comes down at most 16 m/s, corners rounded.
- **It comes down again** as soon as it is past the piece, also after the ball has stopped. Where it is still over the piece then (the ball stops under the great oak), it stays just above it until the aim view.
- **The lifted look** turns to the ball, but looks down no more steeply than about 17° while the ball still fits low in the picture, so some horizon stays (`liftLook`). Right over a piece it has to look down more.
- **Back to the aim view** it comes down only as far as what is under it allows; if the aim view itself stands against a piece, it cuts there.
- A shot whose camera comes near no piece, and every hole without one, is filmed exactly as before. The oak's crown counts only when the camera would fly into the leaves (a shot under them stays under).
- A standing side / landing camera is never set inside one of them.
- **Fallback: the cut-away / see-through of X72**, where rising can't help: the camera already stands in the rock at address (ball right behind it), or there is no room to rise in time. After ⏩ Skip the camera stays as high as it was.

**V4 hole flyover** (`flyoverRoute`, `flyoverPath`)
- Route: tee → `aimTarget` (else the default tee aim point) → green, never the `playLine` corner; par 3: tee → green. Slow, a high start behind the tee, no dive, smooth.
- Start 14 m behind the tee box and 20 m above it (from the higher of the tee and the ground behind it; higher still if a bank hides the tee), looking down at the tee and ball; turns ahead over the first 100 m and eases to 20 m over the smoothed ground (never under 8 m).
- Path: a centripetal Catmull-Rom spline, smoothed and resampled every 2 m; height follows the ground smoothed over ±40 m; the look target leads 110 m along the path, damped, and slides onto the flag over the last 120 m (the tee part is blended as a direction, so the view never swings under the camera).
- It **stops 35 m short of the cup at 18 m**, above the green, looking at the flag. Travel = `length / CAM_FLYOVER_SPEED` (45 m/s), 5–16 s, speeding up over the first 25% and slowing over the last 30%, on the real clock.
- Then no still pause (`CAM_FLYOVER_PAUSE` 0), a slow 50° orbit round the cup in `CAM_FLYOVER_ORBIT` (1.4 s), and a 1.0 s ease (rising over the trees) into the tee's aiming view.
- ✅ **Over a steep edge (MP4)** the smoothed ground would take the camera down faster than its limit (`CAM.flyover.vertical`, 9 m/s; 12.9 for a 19 m drop, 16.3 for 25 m). Then it stays higher and comes down over a longer way, and flies a little slower (5.3 and 5.4 s in place of 5). It keeps the limit for drops up to about 30 m. A flyover inside the limit is not touched: all of today's are the same.
- ✅ **A look back at the wall (X80, `core/lookBack.js`, `CAM.lookBack`)**, only for a hole that asks for it with `flyoverFrom: { x, z }` (today alp-06). It replaces the regular flyover:
  - It starts 10 m above that spot in the valley, looking back up at the wall with the tee on top, and drifts closer for 1.2 s. Then it flies up over the wall and the tee while it turns round once in 4.8 s (at most 52°/s; the shorter way round), and ends 12 m behind and 10 m above the tee, looking at the green (par 4/5: the landing area). 6.4 s, then the 1.0 s ease into the aiming view, which is close by, so it doesn't rise.
  - `validateHole` refuses a spot from which the flight can't work: 90–220 m from the tee, the tee at least 12 m higher and in sight, no climb over 9 m/s, 3 m clear of ground, rocks and trees in play. Skipping, the setting and when it plays are the same.
  - On a phone in portrait the picture is too narrow for a 100 m wide wall: it shows the middle piece, both gaps and the inner edges of the side pieces. Wide screens show all of it.
- Smoothness is tested on every hole (look ≤ 60°/s, look jerk ≤ 300°/s², heading ≤ 90°/s, climb ≤ 9 m/s at 30 Hz).
- A `flyover` game state (`states.js`) after the intro or hole card; meanwhile the bottom panel shows only the "Tap to skip the flyover" hint. **A tap, Space, Enter or ⏩ skips it**; it never swings.
- It plays the first time a hole starts from its tee in a game (each hole of a round, `?hole=` links, practice holes), not on `?scenario=` spots, a restart or Play again on one hole; a new round plays them again. **Settings → Hole flyover: On / Off** (default On). The tools (session-check, menu-check, baseline) skip it where they wait for aiming.

### Surface table (today's values: `rest` / `keep` / `decel`)
The power cap and accuracy window per surface (`maxPower`, `sweetScale`) are in §3 "Lie".

| Surface | rest | keep | decel | Notes |
|---|---|---|---|---|
| Tee | .30 | .40 | 2.4 | |
| Fairway | .30 | .42 (h1) / .45 (h2) | 2.4 / 2.2 | |
| Fringe | .25 | .36 | 3.2 / 3.0 | |
| Green | .22 | .32 / .34 | **0.7 / 0.6** | the green speed differs on purpose |
| Rough | .15 | .22 | 5.5 | |
| Bunker | .02 | .06 | 18 | |
| Rock / path ✅ (K1) | .55 | .75 | 1.8 | hard: big bounce, long roll. Lie cap 0.90, window ×0.8. Grey on the course texture and minimap, "Rock" on the lie line. Tunable (`rock.rest`, `.keep`, `.decel`, `.maxPower`, `.sweetScale`) |
| Deep rough ✅ (S24) | .08 | .12 | 9 | thick, long grass: almost no bounce, stops quickly (a landing runs out less than half as far as in the rough). Lie cap 0.30, window ×0.25, shape 0.1. Drawn darker and denser than the rough (palette `roughDeep`, §8b); "Deep rough" on the lie line. Tunable (`deepRough.rest`, `.keep`, `.decel`, `.maxPower`, `.sweetScale`, `.shape`), per hole in `surfaceOverrides.deepRough` |
| Water / OB | | | | penalty |

**Painting deep rough in hole data (S24).** Holes built with the course kit (`makeCourseHole`, `src/holes/kit/`; wrapped as `makeMtnHole` / `makeMdwHole`: every Mountain 9 and Buttercup Meadows hole) take an optional `deepRoughs` list. Each entry is either:
- a **blob** (the same shape as `bunkers` / `roughs`: `{ cx, cz, rx, rz, rot?, wob?, seed?, blend?, lobes? }`), or
- a **strip** along a line (`{ pts: [{ x, z }, ...], w }`, `w` = half-width in m, default 4, like `paths`).

Deep rough is painted over fairway and rough (and over `roughs` patches); it never covers the tee box, water, a pond's or creek's lip, sand, the green, the fringe, rock outcrops or paths. It does not change the ground's height. A bad entry throws when the hole is built, naming the hole and the index.
```js
deepRoughs: [
  { pts: [{ x: 18, z: -150 }, { x: 22, z: -260 }], w: 6 },          // a strip along the right edge of the landing zone
  { cx: -24, cz: -330, rx: 7, rz: 10, rot: 0.3, wob: 0.12, seed: 5 }, // a greenside pocket (blob)
],
```
Trees planted by `forest` may stand in deep rough (like rough); small props stand on it when a set's pick lists `'deepRough'` in `on`. Dev spot `?hole=dev-deep-rough` (in no set or menu): fairway, rough (left) and deep rough (right) side by side, with `?scenario=dr-fairway | dr-rough | dr-deep`.

**Rock outcrops in hole data.** Course-kit holes take an optional `rocks` list: `{ cx, cz, rx, rz, rot?, h }`, an ellipse of rock surface (hard bounce, long roll, a thin lie: `surfaces.js` `rock`) whose ground rises by `h` m toward the middle (the rise fades out by 1.25 radii). `rot` (radians) turns the ellipse the same way it turns a bunker (`rx` runs along (cos rot, sin rot)); without it, or 0, it lies along x / z. `h: 0` is a flat patch of rock. The sketch tool shows, moves and draws them (`docs/course/SKETCH_FORMAT.md`).

- **Decision:** one shared base surface table in `surfaces.js`. A hole may override values in `surfaceOverrides` (e.g. a faster green). Holes 1 and 2 keep their own feel through those overrides.
- **Tunable:** `?tune=<surface>.decel|keep|rest:<value>` (e.g. `green.decel:0.5`; ranges decel 0.2–30, keep and rest 0–1). A tuned value wins over a hole's `surfaceOverrides`. Putt power stays calibrated to the tuned green (`v0 = √(2·decel·D)`).
- On these greens a full putt can only lip out from about 15 m on hole 1; `CUP_CAPTURE_SPEED` is an open owner pick (TASKS S20).

---

### Obstacles ✅ (Phase K, decided 2026-11-17 by the game designer)
**Principle:** trees and rocks are real hazards, but never a surprise.
- **Trunks** (vertical cylinders) and **boulders** (spheres) are solid. The ball bounces off them, in the air and when rolling.
- **Leaves** (a canopy ellipsoid on each tree): a ball flying through **massively slows down** and is **deflected a little** (seeded, so replays match), then drops. One canopy hit per tree per shot.
- **Flying over is allowed:** a high enough shot clears the canopy. That makes "cutting the corner" a real risk/reward choice.
- **No blind shots:** the aim preview is height-aware and turns a warning colour where the predicted flight would hit a trunk or the leaves.
- Obstacles come from hole data (`obstacles: [{ type: 'tree', x, z, trunkR, trunkH, canopyR, canopyH }, { type: 'boulder', x, z, r }]`). The renderer draws exactly what the physics uses.

**How it's built (K1–K13):**
- **Shapes:** `core/obstacles.js` `makeColliders(hole, heightAt)` turns the data into the shapes used by the ball, the aim warning, the 3D scene and the minimap.
  - **Trunk:** a vertical cylinder of radius `trunkR` from the ground up to `trunkH`, with a flat **top cap** (K10).
  - **Leaves:** an ellipsoid **centred on the top of the trunk**, `canopyR` across and `canopyH` tall (so they start `canopyH / 2` below the top of the trunk).
  - **Boulder:** a sphere of radius `r`, sunk into the ground by `sink × r` (default `BOULDER_SINK` 0.35, optional `sink` per boulder).
  - `validateHole` checks the fields, that each obstacle is on the map, and that none stands on the tee or the green.
- **Contact:** the ball is a sphere of `BALL_R` (its lowest point is `ball.pos`): solid shapes are grown by `BALL_R`, the leaves count when the ball's centre is inside. Contacts are found **along the whole step** (swept), so a 70 m/s drive can't pass through a 0.35 m trunk between two steps.
- **Bounce (K2):** off the obstacle's surface: the speed into it comes back × `OBSTACLE_REST` (0.4), the speed along it × `OBSTACLE_KEEP` (0.7).
  - A rolling ball bounces off trunks and boulders flat (it never climbs a boulder) and never touches the leaves.
  - A ball that stops bouncing on top of a boulder or a trunk's cap is nudged off (`OBSTACLE_SLIDE`); it can't balance there. The trunk's side counts while the ball's lowest point is below the top, so no ball passes through a trunk from any direction.
  - Event `hitObstacle` { kind: 'trunk' | 'boulder', index }, only when faster than `OBSTACLE_EVENT_SPEED` (a ball resting against a trunk doesn't spam events).
- **Leaves (K3):** the ball keeps `CANOPY_SLOW` (0.3) of its speed and turns left or right by up to `CANOPY_DEFLECT` (15°), from the hole's seeded RNG, then drops. Once per tree per shot. Event `hitLeaves` { index }, flash **"Into the trees!"** (a trunk says "Off the tree!", a boulder "Off the rock!"; one flash per shot).
- `OBSTACLE_REST`, `OBSTACLE_KEEP`, `CANOPY_SLOW`, `CANOPY_DEFLECT` are `?tune=` names.
- **Aim warning (K4, X70):** `play.aimWarning(club, aim, power)` flies one shot (no wind, a straight swing, the impact point's shaping included) against the same colliders. The player's warning, `play.shotWarning()`, flies **two** along the aim line: **full power** (the lie's cap, the aim marker's shot) and **the shot to the target** (the power that takes this club to the default aim point: green, flag, lay-up spot; from the tee a normal drive). One message, whichever hits:
  - **Only the shot to the target hits** (`at: 'pin'`): "⚠ Played to the green, this shot hits the big boulder (47 yd): aim around it or use the 5 Iron". ("Played to the flag / the lay-up spot / the target"; from the tee "Just under full power, this shot hits…".) It names the target, never a power: a full shot shows no ⚑ (S22).
  - **Only full power hits** (`'full'`): "⚠ At full power this shot hits … (N yd): aim around it or change your power".
  - **Both hit** (`'both'`): "⚠ This shot hits … (N yd): aim around it or use the 7 Iron", with the place where the shot to the target hits.
  - **Which club (X76, `play.clubOverSearch`).** "or use the 7 Iron" names the first club, going up in loft from the current one, with which **nothing is warned** on this aim (full power and the shot to the target), that carries past the hit and at least `WARN_WORDS.minReachK` (half) of the way to the target. A shorter one is a punch-out: then, and when no club clears, only "aim around it". Not for a hit right in front, nor when only full power hits. It is looked for only while a warning shows, at most one played-out shot a frame. The suggested club doesn't change.
  - **Calm while turning (X76, `core/warnWords.js`).** The marker, dots, × and red colour follow what is really hit, every frame. The words stay as they were while the aim turns and the same thing is hit (all trees count as one thing, one obstacle otherwise), in either shot; `WARN_WORDS.settle` (0.35 s) after it stops they are exact again, with the club. A new thing hit while turning is worded at once (without a club); nothing hit = no words at once.
  - **Nothing jumps (X76).** The message's row in the panel is one line high; a longer message grows upward, and Landing / Slopes, the impact ball and ⏩ Skip stand one line higher all the time (`index.html` `--hint-line`; two lines on 320 px phones). Up to 400 px wide the warning's type is 12 px.
  - The red marker, dots and the minimap × show what is really hit this frame (`st.warn`); the message and the red label at the aim mark share one value, `st.words`.
  - **The red label (X78).** While the warning shows, the label at the aim mark says where the ball hits, "⚠ hits at 84 yd", not the full-power carry and ground (that stays on the club button, "max 171 yd"). It takes its distance from the message, so while the aim turns it stays put with the message while the marker follows the real hit, and both are exact 0.35 s after it stops. A hit right in front (within `WARN_MARK.near`): "⚠ blocked". The same words when only full power hits, while the meter runs, and in the Landing and Slopes views (in Landing the label stands where the full shot would have landed and says the ball stops short of it). Without a warning the label is unchanged.
  - **The power to the target** (`play.flagPower()`) is the ⚑'s own value found the quick way (within `FLAG_POWER.tol` 1 m, a handful of played-out shots) **once per club and shot**, never per aim step; the game plays out one of them per frame, so a club change stays smooth and this part of the warning may come up to 8 frames later. It doesn't move when the player turns the aim (the same swing, pointed elsewhere), so the warning doesn't flicker with it. Out of reach with this club: only full power is checked. Windless, like the aim marker; chips count, putts never warn.
  - **No safety margin:** a shot that only just clears is not warned. Measured with a normal, slightly-off swing: a warned shot to the target hits about 19 times in 20, one that a ±4 % power or ±1° aim margin would add only 1 to 2 times in 10.
  - It flies the real ball's own steps (`PHYSICS_DT`, the same update as `ball.js`), so a straight shot with no wind hits exactly what the warning says, grazes included (K11). It only tests the obstacles near its line seen from above (same answer, tests/aim.test.js), stops behind the last of them (X70), and is worked out again only when the club, aim or ball changes.
  - On a hit (trunk, leaves or boulder): the aim dots past that point and the marker turn red, a red marker hangs where it hits (with a red ring on the ground under it), the minimap shows a red ×, and the hint says "⚠ At full power this shot hits the trees (N yd): aim around it or change your power" (K12).
  - **Right in front (X72):** a hit within `WARN_MARK.near` (3 m) can't be played over or under, so the hint says only "⚠ The big boulder is right in front of you: aim around it" (the same for trees, logs, stumps and boulders), and the red marker is smaller, higher over the ball and has no pole.
  - **Close up (VP2, `core/warnMarker.js`, `WARN_MARK`):** the red marker is at most 3.5 % of its distance from the camera in radius (about 25 px on a phone), and moves up its pole until it is clear of the ball; the ring goes round the ball or stays short of it. Both only change something when the hit is nearer than about 10 m.
  - Putts never warn. The **⚑ and the auto-pick ignore obstacles** (the warning is the information). A swing at some other power, off the line or bent by the wind can still be caught on a "clear" line: that is the cut-the-corner risk.
  - `play.treeCheck()` ("pin" / "full" / "both") stays in core for the mountain course's tree thinning and the K8 "default tee shot is never blocked" test.
- **Drawing (K5):** `scene.js` draws each trunk, leaf ellipsoid and boulder from the colliders. With the debug overlay open, wireframe outlines of the colliders show on top (trunks red, leaves yellow, boulders cyan). The minimap draws the leaves and boulders in the biome set's colours (§8b "The minimap").
- **K8: every tree inside the OB line is a real tree.** Holes 1–2's in-bounds trees are obstacles with fixed positions in the hole data (`src/holes/prototype/trees.js` `inPlayTree`). `scene.js` draws decoration trees only out of bounds.
  - **Fairness guards** in `validateHole`: an obstacle must be in bounds; never on the tee, fringe or green; never on the fairway unless the data says `onFairway: true` (hole 3's lone tree).
  - ✅ **The default tee shot** (straight along the tee's facing, default club, no wind, straight hit, at the power that finishes at the default aim point) may finish in the rough, a bunker or under trees, or run into a tree (the K4 warning shows it), but **never in a penalty** (water, OB): `validateHole` refuses the hole and names the power and the surface. (A full swing may still run long into trouble, e.g. mtn-06 where long is wet.)
- **K9:** a scenario may set `aimAt: { x, z }`: the first shot aims there (target kind `'spot'`, "test spot target" on the HUD) and the ⚑ and auto-pick use it. `h3-rock-bounce` uses it to land a normal shot on the rock.

#### The great oak, the stump and the log ✅ (VP2 / VG5; the artist's owner-approved spec `docs/art/meadow-props/SPEC.md`, PR #307)
The meadow's three **natural** pieces. Unlike the side props (§8b) they may stand **in play**, and the ball hits them. Core `src/core/naturals.js` + `obstacles.js`, drawing `src/game/naturals.js`, sizes `NATURALS`, tests/naturals.test.js. Look and try: `?hole=dev-naturals`, spots `?scenario=np-under` … `np-trunk`.

| Piece | A hole writes (kit) | In the data | Solid at `scale` 1 |
|---|---|---|---|
| `greatOak` | `greatOak(x, z, { turn, scale })` | a `tree` with `look: 'greatOak'` and its sizes | trunk 1.9 m round, 15.6 m high; six roots, out to 4.5 m; leaves 16 m round, 10.5–20.7 m up (limbs and swing are not solid) |
| `hollowStump` | `hollowStump(x, z, { turn, scale })` | `{ type: 'stump', x, z, turn, scale }` | an upright cylinder, 1.5 m round, 2.1 m high, flat top; five roots, out to 3 m |
| `hollowLog` | `hollowLog(x, z, { turn, scale })` | `{ type: 'log', x, z, turn, scale }` | a **lying cylinder with flat ends**: 1.8 m round, middle line 1.65 m up from −7.6 to +7.6 m along it (15.2 m long, top 3.45 m) |

- `turn` = radians about y (the log lies along (cos turn, −sin turn) in (x, z)), `scale` 0.9–1.15. `onFairway: true` as for every obstacle. The sizes come from `NATURALS` × scale, so the ball always hits what is drawn: `validateHole` refuses other sizes on the oak and unknown keys on all three.
- **The log on the ground:** it lies as steep as the ground from end to end and sinks to the lowest place under it, so there is no gap under its middle line. `validateHole` refuses more than 30 % slope along it (`maxSlope`), ground that is more than 0.6 m uneven under it (`maxUneven`), and any part of it, end to end, out of bounds, on the tee, the green or the fringe (or on the fairway without `onFairway`).
- **The ball and the log:** solid all through (the hollow does not count). Same bounce and speed loss as a trunk (`OBSTACLE_REST`, `OBSTACLE_KEEP`), in the air, on the bounce and rolling. A rolling ball bounces off flat; it comes to rest beside the belly, never under it (`freeOf` moves it out sideways, never down into the ground). A ball that stops bouncing on top is nudged off, as on a boulder.
- **What you see is what the ball hits** (PM on PR #315). The roots of the oak and the stump are solid bars, the ones that are drawn (`NATURALS.roots`), and each follows the ground. At the ground the ball is at most 0.12 m inside the drawn wood or 0.15 m short of it, all round, on slopes and at any scale (`tests/drawnFit.js`). A root counts as the trunk or the stump it belongs to. The moss is soft.
- Event `hitObstacle` kind `'stump'` / `'log'` (session event `hit` the same), flashes "Off the stump!" / "Off the log!". The warning says "hits the stump" / "hits the fallen log"; the oak is "a tree" / "the trees". The K4 near-line test uses the log's full reach.
- Minimap: the oak a round crown, the stump a dot, the log a bar with its real length and turn, both in the set's `wood` colour. Painted shadow: round, round, and a long narrow line. Small props, flowers and planted trees keep clear of all three. Collider outlines: red, like the trunks.
- **They are drawn in any set's colours** but are not a set's pick (library group `naturals`): other trees never get the look, and their own looks and turns do not change when one is added.
- **Half see-through, never gone** (`core/seeThrough.js`, `SEE_THROUGH`): a side prop that blocks the view is left undrawn, but these also stop the ball, so the player must know they are there. The piece is drawn at 50 % when it covers the ball, or when the ball is within 6 m of it and it covers the aim mark; at 22 % when the camera is in or against it. It fades in 0.2 s (at once with Reduce motion) and comes back at wider limits, so nothing flickers. A log or stump farther ahead stays solid. The red K4 marker shows where the shot would hit it.
- **The swing** hangs from the oak's limb and moves 0.05 rad (calm) to 0.16 rad (strong wind), 3.6 s a swing; still off screen and with Reduce motion. The treetop sway does not touch the oak.
- Cost: oak 616 triangles and 2 draw calls, stump 190 and 1, log 256 and 1; one more draw call per part while see-through. Counted in the estimate's `treesInPlay`.

#### The mountain's rocks ✅ (MP2; the artist's owner-approved spec `docs/art/mountain-props/SPEC.md` §5)
Four natural pieces for Edelweiss Peaks that may stand **in play**. They exist beside today's plain boulder (`{ type: 'boulder', x, z, r }`), which is unchanged. Core `src/core/rocks.js`, shapes `mountainPropShapes.js` `ROCK_SHAPES`, limits `ROCKS`, tests/rocks.test.js. Look and try: `?hole=dev-rocks`, spots `?scenario=rk-over-crag` (X74), `rk-boulder`, `rk-slab`, `rk-crag`, `rk-cliff`, `rk-behind-…`.

| Rock | A hole writes (kit) | Stones | Size at `scale` 1 (m) | Triangles |
|---|---|---|---|---|
| `boulder` | `bigBoulder(x, z, { turn, scale })` | one big ball, two small | 18.0 × 12.8, 10.5 high | 240 |
| `slab` | `slab(…)` | one flat table | 14.2 × 14.1, 2.5 high | 70 |
| `crag` | `crag(…)` | a peak in four steps, two low stones | 15.2 × 10.4, 14.6 high | 459 |
| `cliff` | `cliff(…)` | six columns | 26.7 × 13.1, 16.5 high | 486 |

- In the data: `{ type: 'rock', look, x, z, turn, scale, onFairway }`; `turn` = radians about y, `scale` 0.6–1.15. `validateHole` refuses other keys and sizes, any part out of bounds or on the tee, green or fringe (on the fairway without `onFairway`), and ground steeper than 35 % under a stone. The hole's biome set must offer the rock (`bigRocks`; alpine-day offers all four).
- **What you see is what the ball hits, exactly.** Each stone is convex, and its solid is the space behind its own drawn faces (not a ball or a post near it): sides, rounded rims and tops, at any turn, scale and slope. So a stone's shape may change, but it must stay convex.
- **On a slope** each stone stands upright on the ground under its own middle (the crag's four steps as one). The slab leans with the ground.
- **No ball ever rests on a rock**, the same rule as for boulders, trunks and logs. A hard hit bounces like off a trunk (`OBSTACLE_REST`, `OBSTACLE_KEEP`). A ball that has stopped bouncing runs down the stone by its own weight. Every top slopes a little, and a ledge slopes away from the taller stones behind it, so there is no corner to lie in. Usually it is off in under a second, in 2–4 s from the middle of the slab, 7.6 s at worst. `ROCKS.stuck` (20 s) is a safety net no shot has needed.
- Event `hitObstacle` kind `'rock'` (session event `hit`, `rock`, the same sound as a plain boulder), flash "Off the rock!". The warning says "hits the big boulder", "the flat rock", "the rocky peak" or "the cliff".
- Minimap: every stone in its real size and place, in the set's rock colour. Painted shadow: round, as wide as the big stone; the cliff's is long and narrow. Small props and planted trees keep clear. See-through like the meadow's pieces, except where that would veil the screen (next point). Collider outlines: cyan, the solid's own edges.
- **Beside a tall rock, no veil (X72).** A rock is never faded when the camera is in it or it covers the ball: the part of it nearer than just past the ball is **cut away** instead and a thin dark outline of the whole rock stays (`cutsAway`, `cutDepth`; the cut sweeps in over 0.2 s). A rock more than `SEE_THROUGH.tall` (4 m) above the ball that stands behind it stays **solid**, also where it covers the aim mark: the face in front of the player is what says it is in the way. The slab keeps the see-through for the aim mark.
- Cost: one draw call each (one more while see-through or cut); triangles count in the estimate's `treesInPlay`. Six rocks (24 stones) in the line of play add about 0.1 ms to an aim step and 0.002 ms a frame to the flight in Node.

**Shadows stop short of the map's edge (X73).** The drawn ground goes on past the painted course map with the map's edge pixels stretched outward, so a shadow reaching the edge drew a long dark stripe there. Every painted shadow now fades out over the last `GROUND_LOOK.shadow.edge` (4 m) of the map (`core/ground.js` `restoreEdge`), all out of bounds.

## 5. Terrain and slopes ✅ (hole 2)

### Rules
- Each hole provides `heightAt(x, z)` (a smooth function in metres) and `surfaceAt(x, z)`.
- The engine derives `gradAt` / `normalAt` from `heightAt` by central differences (ε = 0.05 m). Holes never compute normals themselves.
- The rendered terrain mesh, the ball, the cup, the aim marker and the minimap all use the same `heightAt`.
- The HUD **Slope readout** shows things like "Uphill 4% · breaks left".
- Shared terrain helpers go in `core/terrain.js`: `ss` (smoothstep), `ell` (ellipse distance), `bump(x,z,{x,z,r,h})` (Gaussian hill or dip).
- **Terrain mesh (AP1b, `core/terrainMesh.js`):** looks only; the ball always uses `heightAt`.
  - The hole's `scenery.mesh` says where the mesh ends, its far cell size, and where the fine area (about the map) and the green's 0.5 m band are.
  - The fine area is cut into 8 m tiles (`TERRAIN_LOD` in config.js), each with one cell size: **1 m** on the play area (fairway, green, fringe, tee, sand) and one tile around it; **0.5 m** on the green band and where 1 m cells would miss `heightAt` by more than 5 cm (12 cm away from the play area: creek banks, bunker faces, rock edges); otherwise the coarsest of 8 / 4 / 2 m that stays within **1 cm** of `heightAt` on every 1 m point. The far ring has 10 m points.
  - Where a fine tile meets a coarser one, its edge points are put on the coarse edge (no cracks). Normals come from `heightAt` (central differences), so shading is continuous.
  - `tests/terrain-mesh.test.js` checks the triangle budget, that the ball sits on the drawn ground, no cracks, and the ground plane (K13).
- **Mountain `heightAt` speed (X20):** the course kit (`src/holes/kit/terrain.js`; since L3 every feature has a precomputed bounding box) skips only terms that add exactly nothing, so heights are bit-identical; `tests/terrain-exact.test.js` compares them with recorded heights. A course designer who changes a hole's terrain on purpose re-records them (`RECORD_TERRAIN=1`, see the test).

### Acceptance
- [x] From the same landing speed, an uphill roll is shorter than a downhill roll. *(tests)*
- [x] A ball at rest on the step between hole 2's green levels trickles down. A ball on the flat upper level stays put. *(tests)*
- [x] No roll on a real hole ends through the 40 s safety net (P10). *(tests/rest.test.js)*
- [x] Hole 1 (flat) stays within the baseline tolerance of its pre-refactor behaviour.

---

## 6. Putting ✅ / 🟡

### Rules
- On the green, the club switches to the putter: lower aim speed, short aim line, putt range `puttMax`.
- ✅ A putt is **2 clicks** (start, power) and is always struck straight along the aim (§3). The line is the player's read: aim and slope break, not timing.
- The putt power maps to distance using `v0 = √(2·decel·D)` on flat ground. The ⚑ mark adjusts for uphill or downhill.
- Putts break toward the low side (slope gravity).
- 🟡 A slope grid is **painted** on hole 2's green (Settings "Putt grid"); the toggleable slope grid is SG1 below.

### Acceptance
- [x] On a flat green, a putt with power p stops within ±5% of `p × puttMax`. *(tests)*
- [x] A putt is 2 clicks and always goes exactly along the aim, whatever the click timing or the meter value (no pull, push or curve); full shots keep 3 clicks. *(tests/two-click-putt.test.js, tests/putt-cup.test.js T5)*
- [x] A ball faster than the capture speed over the cup doesn't drop (tested at 3.5–5 m/s, G8). A slower one does.

### Slope grid (SG1) ✅ (owner, 2026-11-30)
A **viewing aid only** (no physics change): see-through grid lines draped on the ground so the slopes read.
- **Toggle:** the **▦ Slopes** button next to 🔍 Landing / 👁 Read (same style, shown "on" while pressed), or the **H** key, while aiming. **Off** by default; the choice stays for the rest of the round and the visit (not saved in Settings). Shown in every aiming state (also while the meter runs), hidden while the ball flies or rolls, back at the next aim.
- **Where:**
  - Full shot: a `SLOPE_GRID_SIZE` (20 m) square round the **landing marker**, following the aim.
  - Putt: a box covering the **ball and the cup** plus `SLOPE_GRID_MARGIN` (3 m), at most `SLOPE_GRID.maxCells` (64) cells a side.
  - Lines every `SLOPE_GRID_STEP` (1 m), on whole multiples of the step. The grid moves with the aim in jumps (the centre snaps to the step, a rebuild at most every `SLOPE_GRID.rebuildMs`), never every frame. Far away (lines closer than a few px on screen) the lines fade out; from the tee, 🔍 Landing shows the landing grid.
- **Colour mode** (`?tune=SLOPE_GRID_COLOR_MODE:0|1|2`):
  - **0 = steepness** of each line segment (the mean grade of its two nodes, core `slopeGrid.js`): **flat** below `SLOPE_GRID_FLAT` (1%), **gentle** to `SLOPE_GRID_GENTLE` (2.5%), **moderate** to `SLOPE_GRID_STEEP` (5%), **steep** above; the last part of each band blends into the next. Palettes `SLOPE_GRID_COLORS` (default "cool → warm": ice, sky blue, orange, raspberry; also "heat" and "mono"), `?tune=SLOPE_GRID_PALETTE:0|1|2`. Each steps in lightness too, for colour-blind players and every grass.
  - **1 = height vs the target (default):** the reference is the ground under the **ball** on a putt and under the **landing marker** on a full shot. Diverging ramp `SLOPE_GRID_HEIGHT_COLORS`: below = dark blue, same height = light grey, above = orange (the ends differ in lightness too). Full colour at `SLOPE_GRID_HEIGHT_RANGE` m off (0.25 m, putt) or `SLOPE_GRID_HEIGHT_RANGE_FULL` (3 m, full shot), clamped beyond.
  - **2 = height across the grid:** the lowest node of the current grid is dark blue, the highest orange, light grey half way (all the middle colour on perfectly flat ground).
  - In modes 1 and 2 the colour runs smoothly along each line between its two nodes (core `heightValues`, one byte per node in a second small texture).
- **Flow:** small white pulses travel **downhill** along each line, faster on steeper lines (`SLOPE_GRID_FLOW` m/s at 10% along the line, capped), none where the grade along the line is under the flat threshold. The same in every colour mode. Drawn in the shader with a time uniform (no geometry change per frame).
- **Drawing:** one mesh, one draw call (≈ 800 triangles at the default size, at most ≈ 8 200 on the longest putt), lifted `SLOPE_GRID.lift` m, see-through, no depth write, drawn before the aim marks and the ball and cleared round the ball and the cup, so it never hides them. Freed with the hole. The painted putt grid (Settings "Putt grid", coursePainter) is independent.

---

## 7. Weather ❌ (wind ✅)

### Wind ✅
Random per hole, 0–5.5 m/s, shown with an arrow; it only affects the ball in the air, as `wind × WIND_K` (0.3). It comes from the seeded RNG; a hole can set `windMax` or a fixed wind (`wind: { x, z }`).

### Rain ❌ (Phase 5, rules decided by the game designer 2026-11-16, Gate A finding A4)
- Each hole has `weather: { type: 'clear' | 'rain', wetness: 0..1 }`. A hole set (or a scenario) can override it: `createHolePlay(hole, { seed, weather })`, where `weather` defaults to `hole.weather`. Never mutate the shared hole object.
- **All** weather effects go through **one place**: `getEffectiveSurface(surfaceId, hole, weather)` for the physics values, and the lie lookup (`lieFor`) receives the same weather so the cap and window use the weathered values. No weather `if`s anywhere else.
- **Physics** (all surfaces):
  - restitution `rest × (1 − WET_BOUNCE × wetness)`
  - bounce speed kept `keep × (1 − WET_KEEP × wetness)`
  - roll friction `decel × (1 + WET_DECEL × wetness)`
  - green: `decel × (1 + WET_GREEN × wetness)` (slower greens)
  - optional: carry × (1 − `RAIN_CARRY` × wetness)
- **Lie** (§3), applied **after** club overrides, so the sand wedge gets it too:
  - **wet bunker:** firmer sand → `maxPower + WET_SAND_CAP × wetness` (all clubs, incl. the sand wedge), capped at 1
  - **wet rough:** heavier grass → `sweetScale × (1 − WET_ROUGH_WINDOW × wetness)`
  - **wet fairway, tee, fringe, green:** cap and window unchanged
  - the meter shows the weathered cap and window, as always ("what you see is what you get")
- **Weather is set per playlist** (the course designer chooses it), not by the biome set (§8b).
- Visuals: rain particles, a darker and greyer sky and light, a darker ground tint, and a weather icon in the HUD.
- Starting tunables (all in `?tune=`): `WET_BOUNCE 0.5, WET_KEEP 0.3, WET_DECEL 0.6, WET_GREEN 0.35, RAIN_CARRY 0.05, WET_SAND_CAP 0.10, WET_ROUGH_WINDOW 0.15`.

### Acceptance
- [ ] The same shot on the fairway rolls 30–50% less with wetness = 1 than with 0.
- [ ] Wetness = 0 gives exactly today's behaviour (baseline v1 and v2 pass untouched).
- [ ] Wet bunker: the cap is +0.10 for a 9 Iron **and** for the sand wedge. Wet rough: the window is ×0.85. Wet fairway: cap and window unchanged.
- [ ] A hole set can make a hole rainy without changing the hole file.

---

## 8. Rounds, scoring, menus and rivals ✅ (re-planned 2026-11-17 by the owner; rounds ✅ Phase 6, menus ✅ Phase 7, rivals ✅ Phase T)

### Modes
- ✅ **Solo:** pick a course (any length), play it as a round with a scorecard, total vs par, and a personal best per course.
- ✅ **vs AI:** the same round against **5 AI rivals**, with a leaderboard after each hole and final standings. Play → vs AI → course → difficulty → round.
- ✅ **Practice:** one hole or a test spot (`scenarios.js`), no scorecard.

### Rules
- A **hole set** (a course) is an ordered list of hole ids plus a name ("Mountain 9", "Prototype holes", "Rainy Day"…).
- ✅ **A course is a playlist of hole ids of ANY length** (1, 9, 18, 99…); the same hole can appear in several courses (or several times in one). Nothing may assume 9 holes: `round.js`, the summary card and the final scorecard work for any length. In a round a hole is numbered by its place in the round ("Hole 4 of 9"), not by its own `number`.
- ✅ **One seed per round.** Each hole's seed comes from the round seed and the hole's place in the round (`holeSeed`), so its wind and the rivals' scores can be replayed, and the same hole played twice gets two winds. `?seed=` fixes it; the debug overlay shows the round seed and each hole's seed.
- ✅ A round plays its holes in order and keeps a scorecard: strokes (penalties included), par, result per hole (eagle, birdie, par, bogey…), total vs par.
- ✅ **Stroke cap:** `maxStrokes` means "picked up": the hole counts the strokes taken (the cap), is flagged on the card, and the round continues. The cap is a flat **10 strokes incl. penalties on every hole whatever the par** (`MAX_STROKES` in `config.js`; no real hole overrides it).
- ✅ **Cards:**
  - **No notes on a hole card (HC1, owner):** the player finds the hole out by playing it. The hole file's `intro` steps, blurb, subtitle, tagline and grid sentence are **design notes for the course designers and are not shown on any card**; don't write them for players.
  - Hole 1 of a round and single-hole play (`?hole=`) open with the **intro card**: course name (none for the prototype holes), "Hole 1" big (with a small "of 9" in a round), "Par 4 · 422 yards" (along the play line) and Tee off, then the small links (previous hole when a hole is played alone, Back to menu). It also carries the loading line, the missing-model notice, and the yellow start-up / test-spot notes (`?scenario=`, unknown `?hole=`, no WebGL).
  - **Holes 2+ open with a compact hole card:** "Hole 4 of 9", par, distance ("· plays N yd" when the play line is longer) and "Tap to tee off". It closes by itself after `TIMING.holeCard` (2.5 s, counted from when the hole is on screen) or on a tap.
  - Both sit at the bottom of the screen, at most 360 px wide, over a light scrim with no blur, so the hole shows behind them; the meter and buttons are hidden while one is up.
  - **A calm screen (HC2, owner):** the two lines that are only sometimes needed (`core/calmHud.js`).
    - **Lie line** (top left): only with a power cap below 100 %, or (full swings) a sweet zone narrower than normal. So never on the tee, fairway or green; on fringe, rough, deep rough, bunker and rock. Unseen it keeps its place (it is the last chip), so the pause button and the aim view don't move.
    - **Teaching hints** (above the meter): each click's line shows until `LEARNED.fullSwings` = 3 completed swings; the putt lines until `LEARNED.putts` = 2 completed putts (every click made: a shank or topped shot doesn't count). Counted in the saved settings on this device (`swingsLearned`, `puttsLearned`); with storage blocked, for the visit. A learned line is not drawn but stays in the page for screen readers.
    - **Always shown:** the red aim warnings, "No power! …" and "Tap to skip the flyover". The hint's row keeps its height when empty, so nothing moves when a warning comes and goes.
  - The swing is taught by the hint above the meter (each click of the three, until learned) and by the menu's **How to Play** page (aim, club, swing, shape, wind, penalties, keys).
  - Space and Enter start the hole from the intro card and the compact hole card. The wind on a hole's first card is the wind you play (Tee off doesn't re-roll it).
- ✅ **Between holes:** a summary card (result, penalty strokes, running total vs par) with a **Next hole** button (and the leaderboard in vs AI). The next hole loads in the same page as a new hole session (no reload).
  - **Hole-end card (CZ3, UI spec §4):** "HOLE 7 OF 9 · PAR 4"; the result in a stamp (a pill tilted −3°: eagle / hole in one sun, birdie green, par ink, bogey and worse clay, "Picked up" clay; `core/scorecard.js` `stampKind`, `STAMP_COLORS`); "3 strokes on a par 4" (the picked-up line and the penalty line as before); **round dots**, one per hole coloured by result (green under par, beige par, clay over, picked up counts as over, faint to come; the hole just played has a sun ring; a round over 9 holes shows only the current group of 9, `dotRange`); "Round: −1 after 7 holes"; the vs AI leaderboard as cream rows (yours sun); **Next hole**, and under it a small **See scorecard** link (not on the last hole): the scorecard so far, with **Back** (or Esc) returning to the card.
- ✅ **At the end:** the full scorecard with **Play again** (a new round, everything cleared) and **Menu** (back to the main menu, no reload).
  - **Holes in groups of 9** (`SCORECARD_GROUP`): a full first group is **"Out"**, a full second group **"In"**, every other group by its numbers ("Holes 19–27", "Holes 10–12"); the last group may be shorter; a round shorter than 9 is one group named by its holes ("Holes 1–3"); a 9-hole round is one "Out" group.
  - Each group has Hole, Par and Score rows on ruled lines and a subtotal column (its ± in small text under the subtotal), then the round total. It fits a phone in portrait (320 px) for any length; a long round scrolls. vs AI adds the final place.
  - **Paper scorecard (CZ3, UI spec §4):** a paper card with a perforated top edge, the grain and a drop shadow; "ROUND COMPLETE", the course name (+ a "New best!" pill when a previous best was beaten), "18 holes · par 72"; **pencil marks** (`core/scorecard.js` `markKind`): birdie a green circle, eagle and better (a hole in one) a filled sun circle, bogey a clay square, double bogey and worse a clay double square, picked up clay italic with a dotted underline, par plain; a total box ("Total · 34 · −2", green under par, clay over); Play again and Menu side by side, sticking to the bottom of the screen while the card scrolls.
- ✅ **Personal best** per course **and mode** (lowest to par) in localStorage (Solo `pocketlinks.best.v1.<set>`; vs AI `….<set>.ai`, one for all difficulties), read and written in try/catch (the game works without storage).
- ✅ Rounds start from the Solo menu. Dev links: `?set=<id>` starts a round; `?hole=` and `?scenario=` play one hole with no round. Test sets `prototype3` (holes 1–3) and `test9` (holes 1–3 three times) are listed on the Solo menu with a "Prototype" tag.
- Saving a round in progress: **later** (owner: not a priority).

### Rivals (vs AI) ✅ (Phase T, `core/rivals.js`)
- ✅ 5 invented golfers (no real names), each with a **skill** and a one-line flavour text (shown on the difficulty screen). They don't play shots: their score on each hole is **generated** from skill, par and the hole's `difficulty` (1–5), seeded by the hole's seed. The same round seed always gives the same rival scores, whatever the player does; Restart hole / quitting a hole never changes them. Play again is a new seed.
- ✅ **Score model** (tunables `RIVAL_*` in `config.js`, all in `?tune=`): expected strokes over par = `RIVAL_BASE + RIVAL_DIFF_K × (difficulty − 1) − skill`; the score is drawn from a normal curve of width `RIVAL_SPREAD` around it, cut into whole strokes from the best score allowed to `maxStrokes`.
  - **A rival's best score is par − 2 (eagle), never a hole in one** (`RIVAL_BEST_TO_PAR`, def −2; on a par 3 the best is a birdie).
  - Skill is in strokes per hole: the roster spreads evenly from `RIVAL_SKILL_MIN` (weakest) to `RIVAL_SKILL_MAX` (best).
- ✅ **Difficulty Easy / Normal / Hard** shifts every rival's skill (`RIVAL_EASY_SHIFT`, Normal 0, `RIVAL_HARD_SHIFT`). With the same seed a rival never scores worse on Hard than on Normal, nor on Normal than on Easy.
- ✅ **Calibration target:** on the prototype holes (Test 9, par 36) the Normal winner is about **par to 2 under** (median −1, mean ≈ −0.55); Easy's winner is over par (≈ +2.5), Hard's at least 2 under (≈ −3.1). `tests/rivals.test.js` checks it over 1 000 rounds.
- ✅ **Leaderboard:** position, name, holes played (thru), to par; the summary card also shows each player's strokes on the hole just played. Ties share a position ("T2"; after a 3-way tie for 2nd the next is 5) and are sorted consistently: the player first, then the rivals in roster order. The player's row is highlighted.
- ✅ The final scorecard opens with your place ("You won!", "You finished 3rd of 6", "You tied for 1st of 6", plus the difficulty) and the final standings, then your own card as in Solo.
- ✅ Dev link: `?ai=easy|normal|hard` plays the `?set=` round vs AI (alone: the first Solo course; an unknown value plays Normal and says so; with `?hole=` / `?scenario=` it is ignored and says so).

### Menus ✅ (Phase 7)
- ✅ `index.html` opens on the **main menu**: Play, How to Play, Settings. **Play** → Solo (pick a course) / vs AI (course, then Easy / Normal / Hard) / Practice (a hole, or a test spot grouped by hole). Every screen has a Back button; Esc goes back too.
- ✅ **The lists come from the data, never a hardcoded list** (`core/menu.js`): every set in `sets.js` is a Solo course, in order, unless its `menu` is `'practice'` (its holes are the Practice holes) or `'hidden'` (only via `?set=`). A set's `tag` ("Prototype") shows next to its name. A course shows its length, par and personal best. The test spots are every entry of `scenarios.js`.
- ✅ **Dev links skip the menu:** `?hole=`, `?scenario=`, `?set=`, `?ai=`, `?seed=`, `?tune=`, `?debug=`, `?quality=` (any one of them; `?tune=` alone plays hole 1 tuned). `?sound=0` (TL5) turns the sound off for the visit (it doesn't skip the menu). Quitting to the menu removes `?hole/scenario/set/ai` from the address (a reload shows the menu); `?tune/seed/debug` stay for the visit.
- ✅ A hole started from the menu hides the old "Try Hole 2 →" links; its intro card has "Back to menu" and the single-hole result card has Play again + Menu.
- ✅ **Pause menu** (the II button under the scorecard panel, beside it on short landscape screens, or Esc): Resume, Restart hole, Settings (opens the Settings screen; Back or Esc returns to the pause menu, changes apply at once), Quit to menu.
  - While paused the ball, the meter and the hole's timers stop (timers keep the time they had left).
  - **A swing in progress is cancelled with no stroke** (the meter runs on real time, so it can't be frozen fairly).
  - Restart = the same hole and wind again (from the test spot in Practice); in a round it doesn't touch the scorecard.
  - **Quitting a round asks first** ("Quit this round? Your score after N holes will be lost."); Practice quits at once. No pause once the hole is over.
- ✅ **Settings** (localStorage `pocketlinks.settings.v1`, read and written in try/catch; with storage blocked they last for the visit and the screen says so): **Debug overlay** (open when a game starts; the backtick still toggles it), **Graphics** (Auto / High / Medium / Low, §8b "Phone performance budget", L4), **Putt grid** (Hole default = each hole's own green / Every green / Off), **Flight camera**, **Hole flyover** (§4 "Camera"), **HUD style** (Paper / Glass, default Paper; applies at once, HUD5), **Sound** (Off / Low / Medium / High, default Medium; applies at once; Off = no audio work at all, TL5). The others apply from the next hole you start.
- ✅ Restarting or quitting clears **all** game state (hole session, round, timers, trail, cards, pause); the menus have no hole loaded behind them.
- ✅ **Look (CZ1 + CZ2, owner 2026-12-18: "more premium and cozy"; UI spec `docs/ui/cozy/SPEC.md`, font pair A, Meadow palette):** every menu and card is a warm paper card (`--paper`, faint grain, warm shadows, radius 24) on the spec §3 tokens in `index.html` `:root`; buttons are pills with a 4 px pressable bottom edge (green main, cream secondary); sub-menus have a round Back button and cream list items (the Play menu's with icon chips); Settings is grouped (Feel / Camera & view / Device) with switches and segmented controls; the main menu sits on a CSS sky with hills. Fonts: Fredoka (titles, buttons) + Nunito (text), self-hosted in `assets/fonts/` (OFL), `font-display: swap` (the game never waits for them), only the main menu's two preloaded; numbers on cards are tabular. The in-game HUD has its own cozy pass (below); transitions and vibration are CZ4–CZ5.
- ✅ **Transitions + Reduce motion (CZ4, UI spec `docs/ui/cozy/SPEC.md` §5):** cards rise in (360 ms) over a scrim that fades in with a 3 px background blur (only on quality rungs 0–1: it costs frames, `UI_MOTION.blurOffFromRung`); a closing card fades out and drops 12 px (a copy that takes no input, `src/game/transitions.js`); menu screens slide in from the right going forward, from the left on Back; the hole-end stamp pops 160 ms after the card, then the round dots one by one. Only opacity and transform move, and no tap or key ever waits for an animation. **Settings → Feel → Reduce motion** (`reduceMotion`, default Off, a bad stored value → Off, applies at once) **or** the phone's `prefers-reduced-motion` turns every slide / rise / pop into a 140 ms fade, stops the HUD stamp pop and the flag wiggle; one shared switch (`core/reduceMotion.js`, `<html data-motion>`, `reducedMotion()` in `src/game/transitions.js`) that later effects read too. The 2.5 s compact hole card timer is unchanged.
- ✅ **HUD look (HUD1–HUD5, UI spec `docs/ui/cozy/hud/SPEC.md`; owner picks 2026-12-19: Paper + Glass as a Settings switch, default Paper; compact top):**
  - **Two styles, one set of panel tokens** (`--p-bg`, `--p-ink`, `--p-soft`, `--p-title`, `--p-edge`, `--p-sh`, `--p-btn`, `--p-press`, `--p-on-bg` / `--p-on-ink`…) in `index.html`: `body[data-hud="paper"]` (light cream panels like the cards, the default) and `body[data-hud="glass"]` (warm dark see-through panels, `.80` + blur: below that its labels fail AA on snow). **Settings → Camera & view → HUD style** Paper | Glass (`hudStyle`, a bad stored value → Paper) only changes the body's `data-hud`, so it applies at once. Dev link `?hud=glass|paper` shows a style for the visit (not saved; a Settings change takes over). Pure part: `core/hudLook.js`.
  - **Compact top:** one pill "Hole 5 · Par 4  Stroke 1" with chips under it: the distance to the pin (bold, "355 yd (↑2) to pin · plays 408 yd"), on a putt while aiming the slope ("Slope: Uphill 1%"), and last the lie line (only on harder ground, HC2). There is no "Aim:" row (the aim label on the course says it). The pill and chips never reach the wind / minimap column (`--side-w`, set by `fitMinimap`); a long value ends with "…". The round pause button sits 8 px under the chips (beside the pill on short landscape screens).
  - **Wind** is a pill with a sky-blue dial, the **minimap** has a 3 px panel-colour frame (radius 12), 🔍 / ▦ / ⏩ Skip are pills with SVG icons (on = the "on" colours), the **impact ball** is ball C (HUD10a, bar spec `docs/ui/cozy/bar/SPEC.md` §3: an inline-SVG dimpled cream ball, 58 px with a 3 px panel-colour ring and a clay dot, plus a curved sun arrow round it for the curve and a sky ▲ / ▼ for a high / low shot, from the caption's rule `core/shape.js impactPreview`; at 568 × 320 no arrow, 64 px, left of the minimap; the input is unchanged), the **hint** is a small pill (a K4 warning in clay), the **aim label** is a sun pill with a pointer (blue over water / OB, salmon for a tree warning, grey when capped).
  - **Meter (HUD9a, bar A, bar spec `docs/ui/cozy/bar/SPEC.md` §2; owner pick 2026-12-19):** a panel frame holding a **12 px track** (every screen size; the old 22 px landscape rule is gone) and the "◀ accuracy / power ▶" labels (a putt says "Putt" on the left), so nothing is drawn straight on the course. On the track: the fill, the sweet zone as a soft mint wash with a 2 px perfect line at P (the middle of the sweet zone, power 0), the cap stripes and 4 px notches at 25 / 50 / 75 %. Under it: the numbers 25 / 50 / 75 / 100 and the **accuracy target**, a 5 px mint strip the sweet zone's width with a sun ▲ at P, so the marker coming back never hides it. The marker is a 3 px bright line sticking 4 px out of the track; the set power a 2 px sun line; the putt's ⚑ a line. A putt hides the wash, perfect line, strip and ▲. Positions: `core/meterLook.js` (the same `meterPct`, sweet width and cap as before). Same in both styles. **J9a:** an accuracy click in the sweet zone flashes the strip (500 ms) and sends 6 ✦ sparkles up from P; a power click at full power (≥ `PERFECT_POWER`, or a MAX! grace click) pulses the frame with a 4 px sun ring (420 ms); Reduce motion = the flash only. Looks only: the swing timing and shots are unchanged. Round Aim ◀ ▶, the club pill (Fredoka name, ‹ › chips), SWING a forest pill that presses down 3 px. The bottom block is no taller than before.
  - **Flashes are stamps** like the hole-end card's: Perfect! / a hole in one / MAX! = sun, Nice shot! / In the hole! / Off the pin! = forest, every mishit, penalty or bad bounce = clay, plain news (a landing surface, Swing cancelled) = ink on paper (`core/hudLook.js` `flashKind`, colours from `STAMP_COLORS`). Tilted −3°, they pop in (scale .6 → 1, 420 ms; a fade with Reduce motion, CZ4). Same spot (22 % from the top); a word never breaks, and a stamp that would touch a panel (a chip, the pause button, the minimap) moves down just below it, above the meter (X18).
- ✅ **Touch targets** (Gate B GB3): every HUD / aim button (◀ ▶ Aim, the club ‹ ›, 🔍 / 👁, ▦ Slopes, ⏩ Skip, II pause, SWING) takes taps in **at least 44 × 44 px** (`TOUCH.target`).
  - The look stays compact: the tap area is a transparent `::after` round the button (`.hit44`); the club ‹ › grow inward over the club name, so no two tap areas overlap, at 320 px wide too.
  - **A tap on or near a button never swings:** a press on the course within `TOUCH.guard` (10 px) of a shown button's tap area is ignored (`core/touch.js` `swingAllowedAt`), and a press on the HUD panels never reaches the course.
- ✅ **First load** (Gate B GB5): `index.html` preloads the whole start-up module graph (`<link rel="modulepreload">`, generated by `node tools/modulepreload.mjs`; `node --test` fails when the list is stale), and Tee off reads "Loading…" (disabled) until the game's modules are in.

### Acceptance
- [x] A simulated 9-hole round gives the correct total, including a picked-up hole (and a 1-hole and a 20-hole set work, `tests/round.test.js`).
- [x] The same round seed gives the same winds and the same rival scores (`tests/rivals.test.js`, `tools/menu-check.mjs`).
- [x] Menu → play → quit → play again leaves no leftover state (strokes, timers, wind, ball, rivals) (`tools/menu-check.mjs`).

---

## 8b. Art direction and biome sets ⏳ (owner, 2026-11-19; Phase A; the format ✅ AP5)
**Art direction:** 3D, cartoony, light colours, low-poly, **flat colours with stylised texture** (never photo-realistic; no realistic trees). Reference: Everybody's Golf (learn the idea, copy no look). **Chibi 3D golfers** (rigged, later; rivals are never shown). The **pixel / PS1 effect is a player setting**. Target: a mid-range phone (budget below).

**What a biome set is:** a **file that defines a biome for the game**, which the **course designer applies to a hole**, so the PM can say "use this biome set for the next holes". The **artist** builds the biome sets and their assets (textures, trees, backdrops…).

**What a biome set contains:**
- A **short description**.
- The **colour palette** of everything on the course (surfaces, water, trees…), including an **accent** and a **sub-accent** colour for small things: the **flag** and other decorations (tee markers, flower beds, props' trims, signs…). The flag must stay clearly readable against the green and the sky.
- **Course textures** (fairway, green, rough, sand…): **always the same textures in every biome, only recoloured by the palette**.
- **On-course trees** (in play): chosen from **2–3 models**, recolourable. Collisions stay in the hole data; the biome picks only the look.
- **Off-course trees** (scenery): chosen from **2–3 models**, recolourable.
- The **skybox**, recoloured by the palette.
- **Small props** spread round the rough (grass tufts, flowers…); **no effect on ball physics**.
- **Big props**, mostly beyond OB (windmills, chalets…); **no effect on ball physics**.
- The **backdrop** (far scenery), recoloured where the asset allows.
- **Gameplay notes for the course designer**, which he can follow or ignore; may suggest a weather.

**Not in a biome set:**
- **Weather**: applied to the **playlist** (the course designer chooses it).
- **Time of day** as a system: a sunset is a separate biome set with a sunset palette (no lighting engine).
- Physics: surfaces keep their rules in `surfaces.js` and the hole data; a biome changes only the look.

**Decisions (owner):**
- **Sharing = a pick list:** every piece (textures, trees, props, backdrops, sky) lives once in a shared library, and each biome set **names all the pieces it uses**. No "based on" inheritance. Biomes share assets, so each new one gets cheaper.
- **Time of day = its own biome set** (*Alpine* and *Alpine sunset*: same pieces, another palette). **The hole chooses the biome set; the playlist chooses the holes** (and the weather).
- **Backdrops are tint-only** for now (one asset, recoloured by each palette).
- **Big props are placed by hand per hole** by the course designer; **small props are scattered by a rule** from the biome set.
- Biome names (Meadow, Alpine, Island coast) are **internal** for now. First biomes: grassland, mountain, beach (Hawaii-like). Real places are **inspirations only**: in-game names are invented, and no real course's layout or branding is copied. (Other ideas: HISTORY.md §8b.)

### The biome set format ✅ (AP5, PM on #86)
A biome set is **one data file**, `src/biomes/<id>.js`. **Real sets are registered in `src/biomes/index.js`; dev / test sets (`test-*`) in `src/biomes/dev-index.js`** (§9 "Dev biome sets"). A hole names its set with `biome: '<id>'` (required). The game draws **every colour and piece** from the hole's set: course painter (surfaces, putting grid), sky, fog colour, light colours, far ground, backdrop, trees in and out of play, boulders, flag, tee markers, OB stakes. `validateBiomeSet(set, LIBRARY)` (`src/core/biome.js`) throws an error naming the set and the field; `node tools/biome-check.mjs <id>` prints every readability rule.

| Field | What it is |
|---|---|
| `id`, `name`, `description`, `notes` | The id (lower case and dashes), an internal name, one short paragraph, the gameplay notes for the course designer (may suggest a weather). |
| `palette` | **Every** key below, each `'#rrggbb'`. A missing or unknown key or a bad colour fails the set. |
| `textures` | `[]`: the ground material ("The ground material" below) is drawn for **every** set from its palette, so no set picks one. |
| `onTrees` | 1–3 looks for the trees in play (collisions stay in the hole's `obstacles`). |
| `offTrees` | 1–3 scenery tree looks, outside OB only. |
| `rocks` | The look of the boulders in play (the first one is drawn). |
| `sky`, `backdrop` | One sky piece (recoloured), one backdrop piece (tint-only). |
| `furniture` | `{ flag, teeMarkers, stakes, pond }`: the flag cloth uses `accent`, the tee markers `subAccent`, the stakes are always white. `pond` (`flatPond`, `pondSurface`) is **not drawn** (the water surface covers every water area); sets still name it until the artist drops it (X46). |
| `smallProps` | `{ pieces, perHa?, on? }`, each pick with its own `perHa` / `on` / `perTenM` / `cluster` if it likes ("Small props" below). `{ pieces: [] }` = none. |
| `bigProps` | The big props the course designer may place in a hole's `scenery.bigProps` ("Big props"), e.g. `['windmill']` (Meadow), `['chalet', 'chaletTall']` (Alpine), `['beachHut']` (Island); `[]` = none. Written by the artist. |
| `fences`, `eventProps` | Optional: the fence looks and event props a hole of this set may use (`scenery.fences`, `scenery.eventProps`), e.g. `['railFence']`, `['featherFlag', 'popupTent']`; left out = none. Written by the artist. |
| `light` (optional) | `{ sunIntensity, hemiIntensity, sunDir }`: when present it **overrides the hole's `scenery` light** (`sunDir` points toward the sun, y > 0). Absent: the hole's values. Fog distances always stay in the hole. |
| `readabilityWaivers` | Rule id → reason. Only `mtn-default` and `proto-default` use waivers; **every new set must pass every rule with no waiver**. |

- **Palette keys:** surfaces `tee fairwayA fairwayB edge fringe greenA greenB rough deepRough sand lip water waterDeep bank rock path` (`deepRough` = the ground outside OB; **not** the deep-rough surface, which is the optional key `roughDeep`) · sky `skyTop skyHorizon cloud fog sun ambient shadow` · backdrop `backFar backNear backCap backCapShade backTrees` · accents `accent subAccent` · models `pine trunk leafTop leaf leafLow leafAlt trunkAlt wood roof propSnow propA propB glass`.
  - **Engine keys (temporary):** `gridFill gridLine farGround pondSurface boulder`. The artist may fold them in once the pieces that need them are replaced.
  - **Optional keys** (`OPTIONAL_PALETTE_KEYS`; validated as colours when a set defines them):
    - `roughDeep` (the deep-rough surface): derived fallback `{ from: 'rough', darken: DEEP_ROUGH_DARKEN }` (0.3: each RGB channel × 0.7). Must pass `roughDeep/rough` (ΔE ≥ 15, ΔL ≥ 8), `roughDeep/fairway` (15 / 8) and `roughDeep/ob` (vs `land`, 10 / 5).
    - `land` (VA2): the colour the ground beyond OB is drawn in (painted map and far ground plane); fallback `deepRough`. `meadow-day` `#faee60`.
    - `propWood` / `propWoodDark` (X50; fallback `wood` / `trunk`).
    - `indoor` (MP2; fallback `trunk`, 55 % darker, `INDOOR_DARKEN`): the dark inside of a wooden house, the cableway's stations.
    - `cowCoat` / `cowPatch` / `cowNose`: fixed defaults `#f6f1e4` / `#2f3134` / `#f1a39b`.
    - `hay` / `hayLow` (VP1, light and shaded hay): fixed defaults `#ffc21a` / `#c58a52`.
- **The library** (`src/biomes/library.js`) holds every piece once and says which palette key colours each material slot (and how instanced copies are shaded); `src/game/scene.js` builds each piece. Pieces: `roundTree`, `coneTree`, `pineTree`, `spruceTree`, `palmTree`, `roundCanopy`, `birchTree`, `roundBoulder`, `flatSky`, `gradientSky`, `roundHills`, `hornPeaks`, `hazeHills`, `ocean`, `clothFlag`, `ballMarkers`, `whiteStakes`, `flatPond` (not drawn), plus `LIBRARY.smallProps`, `.bigProps`, `.fences`, `.eventProps` (below).
- **A tree's look:** an optional `look: '<onTrees piece>'` on a tree in the hole's `obstacles`. When the set picks that piece it is used; otherwise the tree gets a seeded pick from the set's `onTrees` (always the same, and it never moves any other random draw). A `look` that is not a library tree piece fails the hole.
- **Readability** (ART_STYLE §4.4) is checked by rule: the §4.4 table, plus per stripe `fairwayB/rough` and `greenB/fairwayA`, and the putting grid `gridLine` vs `greenA` and `greenB` (ΔE ≥ 10).
- **The minimap** ✅ (X26) uses the set's colours, so it matches the 3D view:
  - The course surfaces, water and sand are the painted course (the palette); the flag is the `accent`; each tree in play is its look's canopy colour (`roundTree` → `leaf`); boulders the rocks piece's colour (`boulder`) (`core/biome.js minimapColours`), all opaque. A tree's or boulder's dot on deep rough gets a thin ring in the set's `rough` colour.
  - The aim line, landing marker, warning × and the ball stay HUD colours (`UI_COLORS`): they are UI, not scenery.
  - **Minimap rule:** a minimap tree and boulder must each stay clearly apart from the fairway **and** the rough (ΔE ≥ 15, ΔL ≥ 8; rules `minimapTree/fairway`, `minimapTree/rough`, `minimapRock/fairway`, `minimapRock/rough`), checked per onTrees look and for the rock in `validateBiomeSet` and printed by `tools/biome-check.mjs`.
  - When a colour fails, the minimap draws it **darkened one fixed step** (`MINIMAP_DARKEN` 0.5: each RGB channel half way to black; never searched). If the darkened colour still fails, the set fails (a named waiver is possible like any rule). A colour that passes is drawn as it is (the tests check the rule, not that a set is darkened).
- **Sets:**
  - Real (`src/biomes/index.js`): `mtn-default` (Mountain 9), `proto-default` (pl-01..03), `meadow-day` (Buttercup Meadows), `alpine-day`, `island-day`.
  - Dev / test (`src/biomes/dev-index.js`, no menu lists them): `test-models`, `test-small-props`, `test-big-props`, `test-fences`, `test-event-props`, `test-alpine-look`, `test-island-look`, `test-meadow-look`, `test-trees`, `test-island-trees`, `test-side-alpine`, `test-side-island` (each described with its feature below).
  - **`?biome=<id>`** dresses every hole of the visit in that set (a "BIOME: <id>" badge shows; an unknown id is ignored with a notice).

### Slot overrides ✅ (X33, artist request)
- **A pick may recolour one piece in one set:** every pick (`onTrees`, `offTrees`, `rocks`, `sky`, `backdrop`, each `furniture` key, `bigProps`, `textures`, `smallProps.pieces`) is a piece id or `{ id, slots: { <slot>: '<palette key>' } }`, e.g. `onTrees: [{ id: 'roundCanopy', slots: { canopy: 'leafAlt' } }, 'pineTree']`. The named slots take the other key's colour; the other slots keep the library's keys. Only that pick in that set changes.
- **Checks** (`validateBiomeSet`; the error names the set and the pick, e.g. `biome set "x": onTrees[1] (roundCanopy).slots.canopy: "leafy" is not a palette key`): the id is a library piece of that group, each slot is one of **that piece's** slots, each value a palette key, no other key in the pick. A list still names a piece once (by id).
- The readability rules run on the colours **as drawn**: the minimap rules on an overridden canopy or rock; when the flag's `cloth` or the tee markers' `marker` is overridden, the `accent/*` or `subAccent/*` rules run again on that colour (rows tagged `furniture.flag cloth → <key>`; `core/biome.js checkPickReadability`). A waiver names the rule as before.
- **What the game reads:** `resolveBiome` returns the set normalized (`core/biome.js normalizeBiomeSet`): every pick field as plain piece ids, the overrides apart in `slotOverrides` (`{ onTrees: { roundCanopy: { canopy: 'leafAlt' } } }`), which `pieceColours` applies; `smallProps` with every pick as an object. A set with only string picks reads exactly as a plain set.

### Small props ✅ (AP7c the engine, AP7d the artist's six pieces; the real sets' picks are the artist's)
Grass tufts, flowers, a flowering bush, pebbles, a flat stone, reeds: scattered by the set's rule, recoloured by its palette, **looks only** (no physics; the aim line, landing marker, warnings and the minimap never see them). Build spec: `docs/art/small-props/SPEC.md`. Shapes `src/core/smallPropShapes.js`, rule and scatter `src/core/smallProps.js` (tests/small-props.test.js), numbers `config.js` `SMALL_PROPS`, drawing `src/game/smallProps.js`.

**The format** (a pick may carry its own density):
```js
smallProps: {
  pieces: [
    { id: 'grassTuft', perHa: 700, cluster: { count: [1, 3], radius: 1.2 }, on: ['rough', 'ob'] },
    { id: 'flowerPatch', slots: { petal: 'propB' }, perHa: 60, cluster: { count: [3, 5], radius: 2 }, on: ['rough', 'ob'] }, // red flowers
    { id: 'flowerBush', slots: { flower: 'leafTop' }, perHa: 30, cluster: { count: [1, 3], radius: 2.5 }, on: ['ob'] },
    { id: 'reeds', perTenM: 2, cluster: { count: [2, 4], radius: 0.8 }, on: ['waterEdge'] },
  ],
}
```
- **Pick fields** (a pick is a piece id, = `{ id }`, or an object; the same piece may be picked several times):
  - `id`; `slots` (X33 override).
  - `perHa` (0–4000): copies **per hectare of the surfaces in its `on`**.
  - `on`: the surfaces it may stand on: `'rough'`, `'deepRough'`, `'ob'` (beyond the stakes) or `['waterEdge']`. Any other surface (tee, fairway, fringe, green, sand, water, rock / paths) fails the set.
  - `perTenM` (0–20, with `on: ['waterEdge']` only): **patches** per 10 m of shoreline.
  - `cluster: { count, radius }` (optional): `count` a whole number 2–30 or a **range `[min, max]`** (1–30; each patch draws its own count), `radius` ≤ 8 m. No cluster = a lone prop.
  - `weight` (> 0, default 1): only for picks without their own density.
- **Set-level form** (still valid): `smallProps: { pieces, perHa, on }`: a pick with neither `perHa` nor `perTenM` takes its `weight` share of the set's `perHa` (per hectare of the **whole scatter area**) on the set's `on`. A pick with `perHa` but no `on` uses the set's `on`. The set-level `perHa` / `on` are required only when some pick needs them. Both forms mix.
- The normalized rule (`normalizeSmallProps`) gives every pick `{ id, weight, slots, cluster: { count: [min, max], radius } | null, perHa | null, on | null, perTenM | null }`.

**The scatter** (once per hole, when it is built, `scatterSmallProps`)
- Deterministic, from a seeded stream of the hole's id (`holeSeed`): the same props on every load.
- Area: the OB box grown by `SMALL_PROPS.margin` (30 m), clipped to the hole's map. A pick with its own `perHa` finds its surfaces by sampling the ground on a 2 m grid (`areaStep`) and places `perHa` × the hectares found.
- A prop is kept only where the ground is in `on`, also 0.5 m round it (`edgeClear`, 4 samples: never overlapping the fairway's edge); at least `teeClear` 8 m from the tee and `cupClear` 14 m from the cup; within 45 m of the cup at least `greenClear` 2.5 m from the green and fringe; **at least 1 m from a tree trunk's edge** (in play or scenery) **and from an OB stake** (`trunkClear`, `core/smallProps.js clearOf`); `trunkClear` from a big prop's footprint; none under an event prop; with the `ocean` backdrop not on the beach or in the sea.
- A patch whose centre fails is skipped; its props that fail are dropped, so the result is a little under the asked density.
- Each copy gets a random turn, a size (tufts, flowers and reeds 0.8–1.3, bush 0.8–1.25, stones 0.8–1.4) and a tint (below).
- **The water edge** (`on: ['waterEdge']`, `perTenM`): `shoreline()` finds the water (surface `water`) with a coarse 2 m grid and reads a 0.5 m grid only where water meets land; each boundary sample counts 0.5 m of shoreline. `perTenM` × length / 10 patches are placed, each centred on **land 0–1 m outside the water's edge**, kept only on `rough` or `ob` (`SMALL_PROPS.shore.land`) with the same clearances: **never in the water, never on tee / fairway / fringe / green / sand / path or rock**. Patch copies may spread up to `radius` m from the centre.

**Fairness: a small prop never hides the ball** (no blind shots)
- Every frame the props are picked again when the camera or the ball has moved 0.5 m (`moveStep`). A prop whose middle is within **1.2 m** of the ball (3D, `SMALL_PROPS.ballClear`; live `?tune=PROP_BALL_CLEAR`, 0–5) **or within 0.5 m of the line from the ball to the camera** (`lineClear`) is not drawn, at rest and while the ball moves (`core/smallProps.js propHidden`).
- Both clearances are × `max(1, PROP_SCALE)`, and a prop's height × `PROP_SCALE`, so a bush or reed clump never reaches over the ball from outside the clearance.
- The bush (0.9 m tall) is therefore **ob only**; the tallest in-play piece is the reeds (up to 1.15 m) beside water.

**Drawing and budget**
- One instanced draw call per pick (a piece's parts in one indexed geometry; each vertex `mix(slot lo, slot hi, w)` in sRGB; **toon shaded** with the scene's 3-band ramp like the trees, smooth normals; thin pieces (tuft, reeds) drawn from both sides), fogged.
- Per-copy tint: the trees' `TREE_TINT` at half the spread, applied by an instance colour only to the piece's green slots (`shade.slots`: tuft and reeds `base` / `tip`, bush `low` / `top`): **petals, flowers and stones keep their exact colour**.
- Only props within `PROP_DRAW_DIST` of the camera and not more than 2 m behind it (`behind`; picked again when the camera turns, `turnStep`) are drawn, nearest first, never more than `PROP_MAX_TRIS` triangles in a frame, so a dense set can't push a hole over `PERF_BUDGET`. From the flyover's height almost none are near enough.
- Everything lives in the hole's scene, so `disposeScene` frees it with the hole (`tools/session-check.mjs` checks `test-small-props` on mtn-07).
- **Tunables** (defaults = the owner's pick): `PROP_SCALE` (0.5–3, default **2**: × every small prop's size, no extra triangles), `PROP_DRAW_DIST` (20–100, **60** m), `PROP_THIN_FROM` (5–100, **30** m; at or above the draw distance = off), `PROP_FAR_KEEP` (0.1–1, **0.5**: beyond `PROP_THIN_FROM` only this share is drawn, chosen by a fixed number per copy, `propRank`, so nothing flickers; flower patches keep twice that share), `PROP_MAX_TRIS` (1000–60000, **10000**, read when the hole is built). Example: `?hole=mtn-04&biome=test-small-props&tune=PROP_SCALE:1.6,PROP_DRAW_DIST:60,PROP_THIN_FROM:30,PROP_FAR_KEEP:0.5`.

**Library pieces** (`LIBRARY.smallProps`, ≤ 50 triangles each, ART_STYLE §5; each with `tris`, `slots`, `desc`, `scale` and, for green slots, `shade`; shapes from the artist's `docs/art/small-props/pieces.js`)
- `grassTuft` (21 tris: 7 thin blades, `base` → `deepRough`, `tip` → `leafTop`)
- `flowerPatch` (45: 9 flat 5-point heads 3 cm above the ground, `petal` → `propA`)
- `flowerBush` (46: a 0.92 m green dome, `low` → `leafLow`, `top` → `leafTop`, 4 raised clumps `flower` → `propA`)
- `pebbles` (30: three stones, `stone` → `boulder`); `flatStone` (24: one flat stepping stone, `stone` → `boulder`)
- `reeds` (30: 10 tall blades, `base` → `deepRough`, `tip` → `leafTop`)
- Adding a piece = a library entry + its shape in `core/smallPropShapes.js`.

**Dev proof set** `test-small-props` = meadow-day + the six pieces at the Meadow numbers of SPEC §4 (red flower patches, a plain green bush): `?hole=mtn-07&biome=test-small-props` (rough, flowers, bushes); `?hole=mtn-04&biome=test-small-props` or `mtn-01` (reeds on a creek with rough banks); `?scenario=mtn4-pitch-over&biome=test-small-props` (ball at the creek). `window.__golf.smallProps()` gives `{ scattered, drawn, drawCalls, tris, nearestToBall, farthestFromCamera }`. **The artist writes the real sets' `smallProps`.**

### Big props ✅ (AP7e the engine; the artist's owner-approved spec `docs/art/big-props/SPEC.md`, PR #127)
One signature building per biome, placed **by hand** beyond OB, **looks only**: no collider, no physics (OB ends the shot first), never hidden by the small-props ball rule, not on the minimap. **Optional per hole.** Shapes `src/core/bigPropShapes.js`, rules `src/core/bigProps.js` (tests/big-props.test.js), numbers `config.js` `BIG_PROPS`, drawing `src/game/bigProps.js`.
- **Library pieces** (`LIBRARY.bigProps`, each with `tris`, `slots`, `desc`, `scale`, `size`; ≤ 1,500 triangles each, ART_STYLE §5, tested). The shapes are the spec's `pieces.js` (windmill C, chalet A, chalet B, hut A), same vertices and counts. A set may repaint any slot per pick (X33).
  - `windmill` (328 tris): white 8-sided smock mill on a stone base, gallery ring, onion cap, 4 **turning** sails. `wall` → propSnow, `base` → rock, `cap` → roof, `spar` → wood (gallery, door, spars), `sail` → propSnow, `glass` → glass.
  - `chalet` (404: 12 × 9 m, 8.5 m tall) and `chaletTall` (404: three floors, 11 m): `stone` → propSnow, `wood` → wood, `roof` → roof, `shut` → accent, `flower` → accent, `leaf` → leaf, `glass` → glass.
  - `beachHut` (114: thatched stilt hut): `wall` → wood, `post` → trunk, `roof` → roof, `door` → water, `trim` → propSnow.
  - `cow` (below).
  - The meadow's side props (VP1, below): `haycock`, `roundBale`, `baleStack`, `hayCart`, `wallEnd`, `wallStile`, `fieldGate`.
  - The mountain's huts, church and cableway towers (MP1, below).
- **Placement** (hole data): `scenery.bigProps: [{ id, x, z, turn, scale }]`: `x` / `z` = the foot centre (m), `turn` = rad about y (0 = the front faces +z, toward the tee end; default 0), `scale` in the piece's range **0.9–1.15** (default 1). Each prop stands at the **lowest ground under its footprint** (heightAt at the centre and on two rings of 12 points at ½ and 1 × the footprint radius; never floats, a sunk foot is fine); with the `ocean` backdrop on the drawn shore.
- **Sizes:** each piece has its own drawn `size`: **windmill 2.5×**, **chalet 1.8×**, **chaletTall 1.8×**, **beachHut 1.8×**, **cow 2×**. Effective scale = `scale` × `size` × `BIG_PROP_SCALE` (tunable, default **1**, 0.2–1.6, looks only, for comparing).
- **Checks:**
  - `validateHole`: the format (a list of `{ id, x, z, turn?, scale? }`, numbers, no other key).
  - `readyHole` / `checkHoleLooks` (they have the set and the library): a prop's id must be in **the hole's own set's** `bigProps`, its scale in range, and its **footprint** (the piece's radius × scale × size: windmill 6.9 m with the sails, chalet 8.8, tall chalet 7.9, hut 3.3) must stay **5 m** off the OB stakes' box (`BIG_PROPS.obClear`; the spec asks the course designer for ≥ 10 m from the OB line). Checked at the piece's size × the default multiplier.
  - **The meadow's side props** (hay, walls, the gate; VP1, library `ob: 'edge'`) keep the **real OB edge** instead of the box (Side props, below).
  - At run time a prop whose **scaled** footprint would break its OB rule is **not drawn** (console note, never fails the visit).
  - **`?biome=` override:** a set that doesn't offer a hole's prop **skips** it (a console note names the pieces), never fails the visit.
- **Drawing:** flat-shaded toon (crisp faces, the scene's 3-band ramp, both sides), fogged, vertex colours mix(slot lo, slot hi, w); one instanced draw call **per piece part per hole** (the windmill: body + sails), so at most 5 draw calls (all four buildings: 1,250 triangles). No far version.
- **Turning sails** ✅ (AP7j, SPEC §9; `src/core/windmills.js`, tests/windmill.test.js): the `sails` part is built about the hub centre (0, 10.7, 2.0 m before size and scale) and turns about the tower's front axis (+z) by its instance matrix, clockwise seen from the front, steady, one turn per `WINDMILL_TURN` s (`?tune=`, default 14, 4–30, 0 = still). Each windmill starts at its own angle (hash of its list place and position). Off screen the sails hold their angle; in view they turn at any distance. Tower, cap and gallery never move. No extra triangles or draw call (matrices updated with the cows', `bigProps.update`).
- **Scenery trees step aside** (only on a hole with props, after all spots are drawn so the other trees keep their places): none within `BIG_PROPS.treeClear` (3 m) of a footprint, nor in its **sight corridor** toward the tee (as wide as the footprint). Trees **in play** never move (the course designer picks open spots).
- **Dev proof:** set `test-big-props` (= meadow-day + all big props) with the overlay `src/holes/dev/dev-big-props.js`, used **only** with that set: `?hole=mtn-07&biome=test-big-props` adds one of each beyond mtn-07's open right rough (aim right ▶ from the tee). `window.__golf.bigProps()` gives `{ drawn, skipped, drawCalls, tris, props }`.

#### The cow ✅ (AP7i; the artist's owner-approved spec `docs/art/cow/SPEC.md`, PR #147)
A big prop like the others (placement, OB + 5 m, the set's `bigProps` list, no collider, no physics, tree clearing), with a pose, a patch layout and a little animation. Shape `src/core/cowShape.js`, rules and motion `src/core/cows.js` (tests/cow.test.js), numbers `config.js` (`COW`, tunables `COW_*`), drawing `src/game/cows.js`.
- **Piece** `cow` (look C of `docs/art/cow/pieces.js`): **624** triangles in 3 part groups: `body` 240 (body, 4 legs with hooves; still), `head` 352 (neck, head, muzzle, eyes, nostrils, ears, horns, strap, bell; turns about the neck pivot), `tail` 32 (turns about its root). 1.4 × 2.2 m, 1.75 m tall at 1×; `size` 2, `scale` **0.9–1.1**.
  - Slots: `coat` → cowCoat, `patch` → cowPatch, `nose` → cowNose, `horn` → lip, `hornTip` → propSnow, `strap` → accent, `bell` → subAccent. An all-brown cow: `{ id: 'cow', slots: { coat: 'trunk', patch: 'trunkAlt' } }`.
- **Placement** `scenery.bigProps: [{ id: 'cow', x, z, turn, scale, pose, pattern }]`: `pose` `'stand'` (default) or `'graze'`, `pattern` `0`, `1` or `2` (the black patches are painted on the body's and head's own faces, so the 3 layouts cost no triangles).
  - `validateHole` fails `pose` / `pattern` on any other piece, an unknown pose or pattern, more than **6 cows** on a hole (`COW.maxPerHole`).
  - `readyHole` / `checkHoleLooks` also fail a cow whose scaled footprint (1.5 m × scale × size, ≈ 3 m) comes within **3 m of any fence leg** (`COW.fenceClear`).
- **Stands on its hooves:** a cow drops to the lowest ground under its **4 hooves** (so it doesn't sink on a slope).
- **Grazing:** the neck pivot drops **0.22 m** and reaches 0.12 m forward, the head tips down 1.15 rad: the muzzle sits **~5 cm above the grass** at 2×. On a slope the grazing head is raised (0.02 rad steps, up to 0.6) until every low point of the head is 2 cm above the ground under it (`cowRestPitch`).
- **Animation** (SPEC §5, eased sines, per frame; a per-cow phase from its index and position, so the herd is never in step; no Math.random):
  - **standing:** a nod ±`COW_NOD` (0.1 rad) every `COW_NOD_TIME` (4 s);
  - **grazing:** a munch from the grazing pitch up 2 × `COW_MUNCH` (0.18) and back every `COW_MUNCH_TIME` (2.5 s), never lower than the grazing pitch; every ~`COW_LIFT_EVERY` (10 s, × 0.8–1.2 per cow) the head lifts `COW_LIFT` (0.6 rad) for `COW_LIFT_HOLD` (1.5 s), 0.6 s sine rise and fall;
  - **tail:** a swish ±`COW_SWISH` (0.45 rad) of `COW_SWISH_TIME` (0.8 s), then a pause of `COW_PAUSE_MIN`–`COW_PAUSE_MAX` (2–5 s), new every time;
  - `COW_SPEED` (1) × every speed, 0 = still. A cow holds still off screen or farther than `COW_ANIM_FAR` (200 m) from the camera. All `?tune=` keys (looks only).
- **Drawing:** **3 instanced draw calls per hole** for the whole herd (body, head, tail), each copy's head and tail one matrix per frame; the 3 patch layouts are 3 colour sets on the same geometry, picked per copy in the vertex shader (`cowPattern`). Flat-shaded toon, double-sided, fogged. 6 cows = 3,744 triangles.
- **Pastures:** a **closed** fence (its last point = its first) is a pasture: no scenery tree stands inside it (`fencesClear`).
- **Dev proof:** `test-big-props` offers the cow; its overlay adds a **herd of 4** (2 standing, 2 grazing, the 3 layouts) in a closed rail-fence pasture beyond the right OB line beside mtn-07's tee: `?hole=mtn-07&biome=test-big-props`, aim right ▶. `window.__golf.bigProps()` lists each cow's `pose`, `pattern` and rest `pitch`.

#### Side props: hay, stone walls and a gate ✅ (VP1; the artist's owner-approved spec `docs/art/meadow-props/SPEC.md`, PR #307)
Man-made things that stand **beside** the course. **Owner's rule: no man-made prop is ever in play.** Looks only, like every big prop. Shapes `src/core/meadowPropShapes.js` (the spec's `pieces.js`, vertex for vertex), the footprint rule `src/core/footprint.js`, tests/side-props.test.js. `meadow-day` offers all of them; no real hole has one yet (the course designer places them). The spec's natural pieces (great oak, hollow stump, hollow log) are obstacles in play and come with VP2.

| Piece | Triangles | `size` | Drawn w × d × h (m) | OB rule |
|---|---|---|---|---|
| `haycock` | 150 | 1.8 | 7.2 × 6.9 × 5.4 | real edge |
| `roundBale` | 240 | 1.8 | 3.5 × 4.4 × 4.5 | real edge |
| `baleStack` | 960 | 1.8 | 13.7 × 3.5 × 12.2 | real edge |
| `hayCart` | 784 | 1.8 | 11.1 × 6.2 × 10.6 | real edge |
| `wallEnd` | 110 | 1.5 | 8.3 × 3.8 × 2.4 | real edge |
| `wallStile` | 268 | 1.5 | 6.0 × 4.0 × 3.6 | real edge |
| `fieldGate` | 189 | 1.6 | 13.8 × 3.9 × 10.0 | real edge |
| `stoneWall` (a **fence** look) | 170 per segment | `FENCE_SCALE` | 6 m per segment, 2.4 high | real edge |

- `scale` 0.9–1.15. Slots → keys: hay → `hay` / `hayLow`, stone → `rock` / `propSnow`, wood → `wood` / `trunk`, red → `roof`, the sign's buttercups → `propA`.
- **The real-edge rule** (library `ob: 'edge'`: all eight here; left out = the box rule: windmill, chalets, hut, cow): the piece may stand inside the stakes' box, right up to where out of bounds really begins (the edge of the hole's `land`). **Every part of its real outline seen from above** (its convex outline with the roof, steps and loose stones, turned and scaled; for a wall each leg with its thickness and both ends) **plus 0.5 m** (`BIG_PROPS.edgeClear`) must be on `ob` ground, read every 0.5 m. Any other surface (rough, deep rough, water, …) fails `readyHole` / `validateHole`; the error names the piece, the surface and the spot. At run time such a prop is not drawn.
- **A line of wall** is laid by the fence system, so it turns corners; unlike the open fences it follows the ground **all along** (the lowest ground across its thickness), so no gap shows under it. A gate, a stile and an end are single props in line with it, sunk 0.1 m like the wall; the line leaves **14 m** for the gate, **6 m** for the stile, and stops where a `wallEnd` starts (its centre 3 m further on, its solid side −x toward the wall). Keep a hole under **60 m** of wall (~28 triangles per metre).
- **Shadows:** the stack, the cart, the gate, the stile, the wall end and the wall get a **long, narrow** painted shadow (a line along the piece, half its depth wide; `core/bigProps.js propShadow`, `core/fences.js fenceShadows`). Every other prop keeps its circle; open fences cast none. Shadows are painted on the course map, which ends 8 m beyond the stakes' box: a prop further out has none (as before).
- **Never in the way of a shot** (every big prop and every fence, on every hole; `core/nearProps.js`, numbers `NEAR_PROPS`, tests/near-props.test.js). The aiming camera stands 7 m behind the ball and does not avoid props. Each frame (aiming, swing, flight, every view), a big prop or a **single fence segment** is left undrawn while
  - the camera is inside it or within **0.5 m** of it (an open rail or rope fence: 1 m, and only this rule, since one sees through it), or
  - it comes within **0.3 m** of the line from the camera to the ball, or
  - it covers more than **10 %** of the picture, counting only what is nearer than the ball and within 7 m.

  What stands **beyond the ball always stays**. It comes back at wider limits (0.8 / 1.4 m, 0.45 m, 5 %), so a camera resting on a limit doesn't flicker. A plain switch, no fade (the same with Reduce motion); painted shadows stay. No extra draw calls. Event props and trees are not covered. `window.__golf.bigProps().hidden` / `.fences().hidden` = how many are undrawn now.
- **Drop:** those long pieces stand on the lowest ground under their own rectangle, not under their circle.
- **Dev proof:** `?hole=dev-side-props` (in no set or menu) shows all eight from the tee; close up `?scenario=sp-wall` and `?scenario=sp-hay`; the camera in the wall `?scenario=sp-camera`; in the other palettes `&biome=test-side-alpine` / `test-side-island`.

#### Mountain huts and the cableway ✅ (MP1; the artist's owner-approved spec `docs/art/mountain-props/SPEC.md`, PR #321)
Man-made things beside the Alpine course, looks only, **never in play**. Shapes `src/core/mountainPropShapes.js` (the spec's `pieces.js`, vertex for vertex; the building parts it shares with the meadow's shapes are `src/core/propParts.js`), tests/mountain-props.test.js. `alpine-day` offers all seven; no real hole has one yet (MP3 places them). The spec's rocks (boulder, slab, crag, cliff) are obstacles in play and come with MP2.

| Piece | Triangles | Drawn w × d × h (m), `size` 1 |
|---|---|---|
| `mountainStation` | 428 | 18.4 × 20.0 × 16.8 |
| `valleyStation` | 600 | 28.7 × 20.0 × 16.8 |
| `pylon` | 168 | 13.6 × 5.0 × 28.5 |
| `aFrame` | 138 | 16.4 × 10.2 × 11.6 |
| `logHut` | 438 | 11.4 × 11.8 × 10.6 |
| `woodPile` | 720 | 14.4 × 5.0 × 6.2 |
| `chapel` | 266 | 12.2 × 19.8 × 32.6 |

- `scale` 0.9–1.15; all keep the **real-edge rule** (Side props, above). Slots use only palette keys every set has. `woodPile` and `pylon` get the long, narrow shadow, the others a circle.
- **The cableway** (`src/core/cableway.js`, drawing `src/game/cableway.js`, numbers `CABLEWAY`, tests/cableway.test.js). Hole data: `scenery.cableway: { towers: [{ id, x, z, turn?, scale? }, …], cabins? }`.
  - `towers` in the order of the line, at least 2: `pylon`s, and a station as the first and / or the last. They are big props in every way (rules, drawing, shadows, trees stepping aside). Without `turn` a station's open front faces the next tower and a pylon splits the bend.
  - **An end that is a pylon is open:** the line runs on past it by itself, straight ahead, on more pylons, until its end is 480 m from the hole's map box. Over the last 240 m the cables and the cabins fade out evenly; the cabins turn round where nothing of them is left. Both ends may be open (a line passing by). Nothing extra to write.
  - `cabins` hang between the hole's own towers; a run-on keeps their spacing, with more cabins.
  - **Two cables**, sagging 3.5 % of each span, joined so they never cross; about 20 straight pieces a span, all one merged mesh. **Red cabins** (156 triangles; default 8, at most 16, at least 15 m apart), one instanced draw call, on **one loop at 4 m/s**: down one cable, up the other. Each faces along the cable and hangs straight down. No shadows for either.
  - **The turn at an end is never seen.** In a station the cabin glides in through the wide opening, beside the wheel, through the dark doorway, and turns behind that wall. At an open end it has faded out long before.
  - **The clock** is the hole's own frame time: the cabins stop while the game is paused or the page hidden and go on from where they were (a long frame is capped). With Reduce motion they hang still.
  - **Checks** (`readyHole` / `checkHoleLooks`): every tower's OB rule; the strip under the cables and cabins (16 m wide at a pylon) all out of bounds + 0.5 m; no span across the line of play (tee → landing area → flag); towers turned along the line (within 0.6 rad) and on the drawn land; a cabin at least 1 m over the ground and clear of the trees in play. A run-on keeps the same rules, and it must get 480 m away within 900 m, else the hole is refused: "one would still see it stop at …".
  - **Never in the way of a shot:** the towers and each cabin follow the big props' hiding rule (`core/nearProps.js`), a cable only the first part of it, a piece at a time (hidden within 1 m of the camera; one sees past it).
  - No scenery tree stands under the line or within 3 m of it. A set that doesn't offer one of the towers (`?biome=`) draws no line at all.
- **Cost of a line:** 2 draw calls (cables, cabins) + 1 per kind of tower; 320 triangles per span + 156 per cabin + the towers. An open end adds about 2,000 (1 to 2 pylons, 2 to 3 spans, 4 to 10 cabins).
- **Dev proof** (picture: `docs/art/mountain-props/09-in-the-game.jpg`, `10-open-line-and-station.jpg`)**:** `?hole=dev-mountain-props`; close up `?scenario=mp-huts | mp-cable | mp-station | mp-valley`; a line open at both ends `?hole=dev-open-line`, `?scenario=mp-open`; other palettes `&biome=test-mountain-meadow` / `test-mountain-island`. `window.__golf.cableway()` = `{ towers, cabins, run, length, hidden, cablesHidden }`.

### Fences ✅ (AP7f the engine; the artist's owner-approved spec `docs/art/fence/SPEC.md`, PR #135)
A fence is a **line**, looks only (no collider, no physics; beyond OB). Shapes `src/core/fenceShapes.js` (the spec's A and I2: a post part and a span part), rules and layout `src/core/fences.js` (tests/fences.test.js), numbers `config.js` `FENCES`, drawing `src/game/fences.js`.
- **`stoneWall`** (VP1, 170 tris per segment, its own limit `FENCES.maxTrisOf`): a dry stone wall with its own OB rule, see Side props above.
- **Library** (`LIBRARY.fences`, ≤ 100 tris per segment, tested): `railFence` (36; `post` / `postTop` → propWoodDark / propWood, `rail` / `railTop` → propWoodDark / propWood; posts every 3 m at 1×) and `ropeFence` (63; `post` / `postTop` → propWoodDark / bank, `rope` / `ropeTop` → lip / propSnow; every 2.6 m). Each slot pair is foot / underside → top; an X33 override repaints one slot (a white paddock fence needs all four). The set's **optional** `fences` list says which looks a hole may use.
- **Placement:** `scenery.fences: [{ id, points: [[x, z], …] }]`, one entry = one unbroken fence (a gap = a new entry). A post on every point; each leg cut into equal spans ≤ spacing × `FENCE_SCALE`; every post on the drawn ground sunk **0.1 m**; the spans stretched and sheared between the two posts' heights so the rails follow the slope.
- **Checks:** `validateHole` fails fewer than 2 points, a leg < **1 m**, any leg within **OB + 2 m** of the stakes' box (+ the look's half thickness × the default `FENCE_SCALE`), more than **600 m** of fence per hole. `checkHoleLooks` fails a look the hole's set doesn't offer (a `?biome=` set without it skips it with a console note).
- **`FENCE_SCALE`** (`?tune=`, default **1.5**, 0.5–2.5): the size **and** the post spacing (rail 800 / rope ~1,620 triangles per 100 m at 1.5). Not re-checked against OB at run time (2 m of margin).
- **Drawing:** all fences of one look merged into **one static mesh** per hole (1 draw call per look), flat-shaded toon, fogged. Scenery trees stand **1.5 m** off every leg, and none inside a closed fence (a pasture); small props may stay.
- **Dev proof:** set `test-fences` + overlay `src/holes/dev/dev-fences.js` (`?hole=mtn-07&biome=test-fences`: fences beyond both OB lines incl. a sloped run). `window.__golf.fences()`.

### Event props ✅ (AP7g the engine; the artist's owner-approved spec `docs/art/tee-props/SPEC.md`, PR #136)
Pieces that make a hole feel like **tournament day**, placed by hand at the tee, along the course and behind the green; looks only (no collider, no physics). Shapes `src/core/eventPropShapes.js` (the spec's F1 and T1), rules `src/core/eventProps.js` (tests/event-props.test.js), numbers `config.js` `EVENT_PROPS`, drawing `src/game/eventProps.js`.
- **Library** (`LIBRARY.eventProps`, ≤ 300 tris each, tested):
  - `featherFlag` (45; `pole`, `stripe` → propSnow, `body` → accent, `top` → subAccent, `base` → rock; the banner is its own part for a later wind sway; still);
  - `popupTent` (104; `leg` → propSnow, `roof` → accent, `valance` → subAccent);
  - `parkBench` (AP7h, 132; `docs/art/bench/SPEC.md` B1: 3 seat slats and 2 back slats on square legs, 1.8 × 0.55 m before the scale, seat 0.45 m, back 0.85 m; `slat` / `frame` → propWoodDark, `slatTop` / `frameTop` → propWood; placed at the tee).
  - The set's **optional** `eventProps` list says which a hole may use.
- **Placement:** `scenery.eventProps: [{ id, x, z, turn, scale }]` (the big props' format; scale **0.9–1.15**), at the lowest ground under the footprint. Footprint = the piece's radius × `EVENT_PROP_SCALE` (default) × scale (flag ≈ 1.0 m, tent ≈ 2.9 m).
- **Checks** (`validateHole`, SPEC §6.3; surfaces sampled every 0.5 m, 1 m past 10 m):
  - not on the tee box nor within **1.5 m** of it;
  - not in the tee camera's zone (**±4 m** from the tee's aim line, from **12 m** behind the tee to the tee);
  - no part more than **4 m** in front of the tee while within **15 m** of the tee;
  - not on fairway, bunker, water, fringe or green, and **8 m** from the green's edge;
  - no tent within **25 m** of the green; a tent more than 15 m from the tee keeps its footprint **5 m** from every in-play surface (anything but OB; flags may stand at the outer rough edge);
  - `checkHoleLooks`: the set offers the piece.
- **`EVENT_PROP_SCALE`** (`?tune=`, default **1.3**, 0.5–2): the drawn size; the checks use the default.
- **Drawing:** one instanced draw call per piece per hole, flat-shaded toon, double-sided, fogged. Scenery trees keep `BIG_PROPS.treeClear` off each footprint and out of its sight corridor to the tee; no small prop under one.
- **Dev proof:** set `test-event-props` + overlay `src/holes/dev/dev-event-props.js` (`?hole=pl-01&biome=test-event-props`, incl. a bench on pl-01's tee). `window.__golf.eventProps()`.

### Sky and backdrop pieces ✅ (AP6a, the artist's notes `docs/art/ap6a-artist-notes.md`)
Procedural library pieces (no model files). Shapes and colours `src/core/backdrop.js` (tests/backdrop.test.js), numbers `config.js` (`SKY_LOOK`, `HORN_PEAKS_LOOK`, `HAZE_HILLS_LOOK`, `OCEAN_LOOK`, `RIDGE`), builders `src/game/scene.js`. A set picks them like any piece (`sky:`, `backdrop:`); `flatSky` + `roundHills` remain available.
- **`gradientSky`:** a dome coloured `mix(skyHorizon, skyTop, clamp(dir.y × 1.9, 0, 1)^0.62)` (a pale band over the lowest ~10–15°, full skyTop from ~32° up). Just under the horizon (dir.y −0.04 → 0.03) it melts into `fog`, so fogged ground meets the sky with no seam. The dome follows the camera and is drawn first; colours as written (sRGB).
  - Clouds: 9 groups of 4–6 toon puffs in `cloud` (emissive 0.72, no fog), high and far in front of the hole. **Always behind every hill and backdrop piece:** drawn right after the dome, writing no depth (farthest puff first), so anything drawn later covers them with a clean edge.
- **`hornPeaks`** (Alpine): a wide hero horn and 6 smaller horns (78 / 65 triangles each), toon faceted rock (`backFar` mixed toward #34465e) and snow (`backCap`) above the snow line and on flat faces, everything 12 % toward the fog. Behind: a low snowy far ridge (`backFar` / `backCap` / `backCapShade`). In front: a **full ring** of dark forested slopes (`backNear`), so no view shows a bare horizon. 2 draw calls.
- **`hazeHills`** (an option next to `roundHills`): a near ring of soft round hills in `backNear` (10 % toward the fog) and a far ring in `backFar` (22 %), bases +45 % into the haze. 1 draw call.
  - **Soft round layers** (every `round` ridge layer: the haze hills, the volcanic ridge, the far island): the light turns smoothly across each hill from the slope of its smooth silhouette (lit where flat or rising, fully shaded where it falls by `RIDGE.softSlope` 0.35 m/m or more), and the colour fades from the top down to the base colour at the hill's foot (the ground plane's height), so the visible part melts into the haze. The horn peaks' far ridge and forested slopes are not round.
- **`ocean`** (Island coast): a deep sea plane (`waterDeep`) to the horizon on the sea side(s), plus 2 shore bands from the beach top: shallow `water` (slope + 110 m) and mid (half way to `waterDeep`, 250 m).
  - On a sea side, beyond OB, the **drawn** ground slopes from the beach top (6 m beyond the OB line) to 3 m below sea level over 30 m; tinted sand with seeded lava `rock` patches near the waterline. Scenery trees are left off the beach.
  - A green volcanic ridge (`backFar`, haze 0.16) and a low far island (`backNear`) sit behind the sea. 2 draw calls. Both are **trimmed** (`trim: true`): where no peak is, the layer ends at sea level.
  - **Minimap:** on a sea side, beyond the OB line, the sea is painted in its band colours (`water`, mid, `waterDeep`, from the beach top as in 3D), over the painted course and under the trees and boulders (`core/backdrop.js shoreMapColour`); the grass and beach before the waterline are left out (the OB line reads as the shore). Sea level = the lowest beach top − 1 m. The far ground plane is drawn under the sea bed.
  - **Physics: unchanged.** Only the drawn terrain mesh moves; `heightAt`, `surfaceAt` and every collider stay as they are. A ball that lands beyond OB is a penalty when it lands (over the sea it may be drawn for a moment at its `heightAt`, X30).
  - **Which side is sea:** `scenery.seaSide` (`'left' | 'right' | 'far' | 'near'`, or several joined by `+`, e.g. `'left+far'`; at least one side stays land; `validateHole` checks it). Default: the library's `ocean.seaSide: 'left+far'`. Set per hole by the course designer.
- **Fitting:** every backdrop of this group and the clouds are scaled by `0.86 × cameraFar / 3300` (`BACKDROP_FIT`), so the angles seen from the course stay the artist's mock-ups' (3.3 km) inside a hole's `cameraFar` (1.5–2.4 km); only the parallax grows. Centred on the hole's middle (`scenery.hills.cz`).
- **Dev proof sets:** `test-alpine-look` (alpine-day + gradientSky + hornPeaks), `test-island-look` (island-day + gradientSky + ocean), `test-meadow-look` (meadow-day + gradientSky + hazeHills), e.g. `?hole=mtn-07&biome=test-alpine-look`. They can go once the artist has picked.

### Gradient tree pieces ✅ (AP7a)
Procedural library pieces in the artist's style (ART_STYLE §1.1). Shapes `src/core/trees.js` (tests/trees.test.js), numbers `config.js` (`TREE_LOOK`, `TREE_VARIETY`). `roundTree` / `coneTree` remain; a set uses the gradient pieces only when it picks them. Physics never changes: a tree in play keeps its collider.
- **Pieces** (each usable as `onTrees` and `offTrees`):
  - `pineTree` (332 tris): 4 stacked, overlapping tiers, the widest skirt on the collider's floor, rounded shoulder, drooping, gently wavy skirt.
  - `spruceTree` (372): narrower, 5 tiers.
  - `palmTree` (330): bowed ringed trunk, see "The palm".
  - `roundCanopy` (340): round lobes with flat-ish bottoms filling the collider in at most 2 rows.
  - `birchTree` (408): slim pale trunk with dark bark marks, an airy canopy of 5 lobes in two rows (3 low, 2 up) starting at ~43 % of a mountain tree's height.
- **No "lollipop":** the drawn canopy reaches the collider's floor (the canopy ellipsoid starts at ~30 % of the tree's height on every hole): the pine's lowest tier and the round canopy's base lobes sit on it.
- **The round canopy is never stretched:** it is built for the collider's proportion (canopy half-height / radius; `TREE_LOOK.roundCanopy.aspects` 0.9 / 1.25 / 1.5, the nearest is used, `core/trees.js canopyAspect`): a ring of 3 lobes on the floor and a round top dome touching its top, each lobe a little higher than its neighbour.
  - **At most 2 rows** (`stack.maxRows`): in a tall collider the lobes grow instead of stacking a third row (the dome up to 1.02 canopy radii, then the base lobes up to 0.66, pulled in to stay within 1.04) until the two rows overlap by 0.2 radii; if they still can't (the 1.5 colliders), the dome may be up to 1.12 × as tall as wide and comes down to meet the base (it reaches 95 % of the collider's height).
  - One trunk + one canopy draw call per look **and proportion** a hole uses (one proportion per hole today: mountain 1.25, pl-01/02 1.5, pl-03 0.9).
- **The gradient:** each canopy vertex carries a weight from bottom (0) to top (1), painted `leafLow` → mid → `leafTop` (mid = `pine` for `pineTree`, `leafAlt` for `spruceTree` and `palmTree`, `leaf` for `roundCanopy` and `birchTree`); each tier's droop and underside a little darker.
  - Slots: `low`, `canopy` (the mid colour, also the minimap's tree colour, so the minimap rules check a spruce or palm on `leafAlt`), `top`, `trunk`, `mark` (the trunk's second colour: palm grooves, birch marks; palm and birch trunk = `trunkAlt`, mark = `trunk`).
- **Shading:** toon, 3 bands (`MeshToonMaterial` + the 3-step gradient map), smooth normals.
- **In play:** fitted to the hole's colliders with the same matrices as `roundTree` (trunk in the trunk cylinder, canopy in the canopy ellipsoid), 2 draw calls per piece (trunks, canopies). Each copy gets a random turn, a canopy lean ≤ 0.06 rad and a near-white tint (`shade.mode 'tint'`) from its own seeded stream. The palm's trunk bows up to 1.6 trunk radii sideways (top and foot on the axis).
- **The palm** ✅ (`docs/art/palm/SPEC.md`): a **round dome** crown of 11 wide, pointed fronds (upper layer 4, lower 7) with a V fold, each arching up high then **curling** down (`curl`: over the outer part the reach shrinks by curl·t²/4 and the spine drops by curl·t³·0.35), a small round tuft over the cap; gradient `leafLow` → `leafAlt` → `leafTop` over the crown's own height. In canopy space it spans y −0.57 … +0.70, scaled so the widest frond reaches **0.95 of the canopy radius** (`fit`). 330 triangles in play (crown 234), scenery 166, far 82. Scenery palms use the in-play proportion (canopyH = 2 × 0.65 × canopyR).
  - **Palm collider rule** (no "hitting air"): a palm needs a **wide, flat** canopy collider, half-height ≈ **0.65** × its radius. `validateHole` fails a tree with `look: 'palmTree'` whose `canopyH / (2 × canopyR) > 0.8` (`TREE_LOOK.palmTree.collider.maxAspect`; `core/trees.js palmColliderError`). The collider stays centred on the trunk top. A palm drawn in a collider the rule rejects (dev sets only) is drawn at the spec's proportion instead of being stretched.
- **Scenery (offTrees):** a lighter version (`TREE_LOOK[id].lod`: 96–166 triangles) with trunk and canopy merged, **one draw call per piece**.
  - **Far trees** ✅: a scenery tree more than `TREE_FAR.from` (35 m) outside the OB box is drawn with its piece's **far version** (`TREE_LOOK[id].far`, 66–82 triangles, library `farTris`), same size, colours, tint and fog: one more draw call per piece. Automatic.
  - A set's gradient offTrees are **mixed**: each scenery spot gets a seeded pick among them, its own size, width (0.86–1.14), turn, lean (≤ 0.07 rad, palms 0.2) and tint. (With `coneTree` first, only the first piece is drawn.)
- **Dev proof sets:** `test-trees` (alpine-day + gradientSky + hornPeaks, pine / spruce / birch in play, spruce / pine forest) and `test-island-trees` (island-day + gradientSky + ocean, palm / round canopy in play and as scenery): `?hole=mtn-07&biome=test-trees`, `?hole=pl-01&biome=test-island-trees`.

### The ground material ✅ (AP6, the artist's recipe `docs/art/style-r2/paint.js`, ART_STYLE §1.1)
"Flat colour but with texture": every surface is its palette colour, with a stylised greyscale pattern multiplied in. **No photo textures and no image files:** the one tiling texture is made in code, seeded. Pure part `src/core/ground.js` (tests/ground.test.js), numbers `config.js` `GROUND_LOOK`, painting `src/game/coursePainter.js` (`paintGround`), shader `src/game/scene.js` (`groundMaterial`). **Looks only:** `surfaceAt`, `heightAt` and every collider are unchanged.
- **The course map** (one canvas per hole at the hole's `paint.res`, also the minimap's picture) paints, from the physics surfaces:
  - **`edge`:** a crisp darker line, 0.6 m (`GROUND_LOOK.edge`), on the **rough (or OB) side** of the fairway, tee and fringe (round the green it runs outside the fringe). A ball on it plays from the rough.
  - **`lip`:** a 0.5 m band **just inside** a bunker's edge (the sand's outline stays exactly where the sand plays).
  - **`bank`:** a 1.4 m band on the land round water (rough, OB, fairway and fringe; never the green, tee, sand or rock). The water keeps every one of its pixels.
  - **Water:** `water` at the shore to `waterDeep` 6 m from it (`deep`), with sparkle ripples (`sparkle`, two light steps toward white).
  - **Soft large patches:** rough and OB get soft darker patches (value noise of 22 m / 28 m), sand a faint 3 m mottling, rock 3 flat light bands; each kind its multiplier (`kinds[...].base`). Deep rough: drawn kind `deepRough` (`GROUND_LOOK.kinds.deepRough`: tighter patches, about twice the rough's speckle and dabs), with the `edge` line and water `bank` like rough.
  - **Tree shadows:** a soft ellipse under **every tree in play**, radius 1.15 × the canopy radius, pushed 0.55 canopy radii away from the sun (the set's `light.sunDir` or the hole's sun) and stretched that way; `shadow` mixed 45 % toward white, multiplied in (0.95 at the centre, 0.75 at 70 %, 0 at the rim; `GROUND_LOOK.shadow`). Scenery trees get none. No real-time shadows.
- **The shader** (level 2) draws on top of the map, in world metres:
  - **Mowing stripes:** the fairway's (`fairwayA` / `fairwayB`, the hole's `paint.stripe` m across) and the green's 2.5 m diagonal stripes (`greenA` / `greenB`), as the exact palette colours. **The putting grid** (2 m, 0.17 m lines in `gridLine` on `gridFill`, the hole's or the player's setting) too. Each is **box-filtered** per pixel (`fwidth`): crisp up close, fades smoothly far away.
  - **The detail texture:** one shared 512² RGBA texture (`GROUND_LOOK.texture`: R = fine speckle, 3 cells per m; G = light brush dabs, one per 2 m, 0.8 × 0.22 m), tiling every **16 m**, turned 0.4 rad (never lines up with the stripes), mipmapped. Per-kind amounts (`kinds[...].speck` / `dab`: fairway and tee 4 % / 3 %, rough 5 % / 5 %, OB 5 % / 6 %, green 2.5 %, sand 5 %, lip and bank 6 %; water and rock none) come from the surface mask.
  - **The surface mask:** one RGBA texture per hole at half the map's resolution (`maskScale` 0.5): R = fairway (stripes), G = green (stripes or grid), B / A = speckle / dab amounts (÷ 0.1).
  - With the `ocean` backdrop the shore tint is painted over it all.
- **Smooth edges:** the edge, lip and bank lines and the surface boundaries are anti-aliased in the map (`core/ground.js groundKindsAA`): pixels where the surfaces change (an 8-neighbour of another kind) are sampled 4 × 4 times (`GROUND_LOOK.aa.sub`), boundary points found between samples give each band a true sub-pixel distance, and every boundary pixel is painted as the share of each kind it covers (the mask too). Sharp, not blurred: at most one map pixel wide. Levels 1 and 2. The map's physics kinds come from `baseKinds` (every 2nd pixel asked first; a block whose neighbours agree is filled).
- **Quality level** `?tune=GROUND_DETAIL:<0|1|2>` (default **2**): **0** = the flat painted course (`paintCourse`); **1** = edge, lip, bank, water, patches and shadows painted into the map, plus stripes, grid and fine speckle (no dabs) painted per map pixel, no extra texture or shader work; **2** = full (above). The pixel setting (AP8) can use it.
- **Readability:** every colour is a palette key of the hole's set; the patterns only multiply it by a few %, so the §4.4 rules still describe what is drawn. The minimap shows the edge lines, lip, bank, water and shadows, and at level 2 the fairway and green **without stripes** (the shader draws them).
- **Cost:** +2 textures per hole (the detail texture and the mask); no extra draw call or triangle; fragment shader +2 texture reads and ~40 ALU on the terrain only. Painting the map takes longer, so Tee off waits a bit more (X40).

### The water surface ✅ (X43, owner: "a simple semi-transparent surface on the water so that it's not just a blue hole")
One flat, see-through surface over **every water area** of a hole (surface `water`), so the painted bed (`water` → `waterDeep`, sparkle, `bank`) shows through. Pure part `src/core/water.js` (`waterSurface`, `waterColours`; tests/water.test.js), numbers `config.js` `WATER_LOOK`, mesh and shader `src/game/scene.js` (`addWaterSurface`). **Looks only:** `surfaceAt`, `heightAt`, colliders and the minimap are unchanged.
- **Where:** water found from `surfaceAt` on a 1 m grid over the map (`WATER_LOOK.step`). Each connected body gets a **level**: its lowest shore point (half way between the last wet and the first dry grid point) − 0.05 m (`drop`). Each wet point is drawn at **max(level, bed + 0.08 m)** (`lift`): a pond is flat at its level, a creek on a slope follows its bed.
- **The soft edge:** the real edge is found between every wet and dry grid neighbour (bisected on `surfaceAt`, 4 halvings ≈ 6 cm, `bisect`), joined into a line per cell (marching squares); every vertex gets its distance to that line (+ in the water, − on land). The mesh reaches **onto the bank** at **0.06 m over the ground** (`hug`; never under it), and the shader **fades it out** from fully drawn **0.9 m inside** the edge to nothing **0.5 m onto the bank** (`edge: [0.5, 0.9]`), whatever the bank. Only the cells the fade still reaches are drawn.
- **Look: a caustic web** (a sunny pool seen from above, stylised and see-through): thin near-white wavy lines round irregular **rounded cells**, **fully see-through between them**.
  - Colour: the palette's `cloud` mixed half way toward `sun` (`waterColours`, no new key).
  - Shader, no texture: each pixel's distance to the nearest Voronoi cell border (cells `WATER_CELL` m, each cell's point wandering slowly, `wander`), on a plane bent by a small sine (`warp`), with a smooth minimum over the borders (`round`) so corners round off and lines thicken where they meet.
  - The default look is faint and sparse over a faint even sheen. A line is `line[1]` × `WATER_WIDTH` = 1.6 % of a cell wide but **never thinner than `WATER_LINE_PX`** (1.2 CSS px × the pixel ratio; from the screen derivative, so a clean antialiased ~2 px line at any distance).
  - A second fainter web (cells × 0.62, strength × 0.45, `layer2`) drifts past the first at 0.12 m/s.
  - **Far away:** no fade by distance. Where the main cells get small on screen (under 20 → 8 CSS px, `cellPx`, the cells' average size on screen), a **coarser web** takes over (cells × 3.5, strength × 0.8, `coarse`), itself gone only when its cells are that small; lines whose cells are small on screen are dimmer (× 0.55, full again from 60 px, `dim`). The web is **gone only in the fog** (alpha × 1 − fog factor). WebGL2 only.
  - **The ball:** the lines fade out round it (none within 0.7 m, full from 1.5 m, `ballClear`; `session.js` passes the ball's position each frame). Fogged.
- **Readability:** the surface writes no depth and is drawn first of the see-through things (`renderOrder` −0.2), so the aim dots, landing marker, rings, ball shadow and trail read on top of it, the S23 water warning included; **the ball is drawn after it** (props.js: a see-through draw at opacity 1), so a ball in or under the water always reads.
- **No opaque pond surface:** `flatPond` is not drawn (pl-02's `scenery.water` is gone); the library entry and the `pondSurface` key stay only while the sets name them (X46).
- **Look switches** (`?tune=`, read when the hole is built): `WATER_LINES` (web strength, 0–1, **0.35**; 0 = no web), `WATER_CELL` (main cell size m, 0.8–8, **3.6**), `WATER_WIDTH` (× line width up close, 0.2–2, **0.45**), `WATER_LINE_PX` (thinnest line, CSS px, 0.5–4, **1.2**), `WATER_TINT` (even sheen, 0–0.3, **0.05**; no mesh when it and the web are both 0), `WATER_SPEED` (× web speed, 0–3, **1**; 0 = still). E.g. `?hole=mtn-04&biome=meadow-day&tune=WATER_CELL:1.6,WATER_LINES:0.7`.
- **Cost:** one draw call and ≤ ~18k triangles per hole with water, ≤ 0.4 MB of geometry, no texture. Fragment work on water pixels only (two 3×3 Voronoi passes per web, two webs, plus the coarse web). Freed with the hole (`disposeScene`).

### Model pieces and the asset loader ✅ (AP3)
- **A library piece may be a model file:** `model: 'assets/models/<name>.glb'` (a glTF binary under `assets/`, lower-case name, `.glb`) plus `fallback: '<piece id>'`, a procedural piece of the same group. Its `slots` still colour it from the palette: the game uses only the **shape of the file's first mesh** (its node transform baked in); the file's own materials and textures are freed at once.
  - `validateBiomeSet` checks the path, extension and fallback of every piece a set picks (`core/assets.js modelPieceError`); `tests/assets.test.js` checks every model path in the library exists and is a glTF binary.
  - **Where a model can be drawn** (`MODEL_PICKS`): the boulders (`rocks`, fitted so the model's largest side is the collider's diameter) and the tee markers (`furniture.teeMarkers`, largest side 0.28 m). A set that picks a model piece anywhere else fails.
- **Which files a hole needs** is pure (`core/assets.js modelFiles`): the model files of every piece its set picks, each once (the path is the cache key). Only `test-models` needs any, so real holes build at once with no loading card.
- **Loading:** `src/game/assets.js` (one cache for the visit, in `main.js`) loads files with GLTFLoader + the Meshopt decoder (imported only when a first file is needed). When a hole needs files the cache doesn't have, its card (intro or compact hole card) shows a **progress bar and "Loading… N%"** and Tee off waits; the hole is built once every file is settled. In a round, the **next hole's files load in the background**.
- **Cache and free:** a file is loaded **once per round**; a hole's `disposeScene` leaves cached shapes alone (`userData.cached`). **Everything is freed** when the game ends (`endGame()`: the player leaves the scorecard, quits to the menu, plays again or starts another game); a file that finishes loading after that is freed. `tools/session-check.mjs` checks the load, the cache hit on the next hole and that renderer memory is back to the menu's level after a quit.
- **A missing or broken file** never crashes and never leaves a blank scene: the piece is drawn as its **fallback** and the card says so ("Couldn't load a model (assets/models/…), so simple stand-ins are drawn instead."). A failed file is not fetched again in the same round.
- **Proof:** dev set `test-models` (Meadow with the tee markers from `assets/models/test-cube.glb`, library `testCubeMarkers`): `?hole=pl-01&biome=test-models`. Every file under `assets/` is listed in `assets/CREDITS.md`.

### The cozy finishing pass ✅ (CZL1, the artist's owner-approved spec `docs/art/cozy/SPEC.md` §1; owner pick C, 2026-12-18, was B)
Looks only: no shot moves (baselines untouched). Every strength is a `?tune=` tunable (`config/tunables.js`, defaults = preset C, owner pick C, 2026-12-18; recipe numbers in `config/cozy.js` `COZY_LOOK`; rules in `core/cozy.js`); **`?tune=COZY:0`** draws everything exactly as before CZL1 (owner before / after).
- **The pass** (`src/game/finish.js`, AP8's post-processing hook): the scene is drawn into one screen-size render target (sRGB, carrying the MSAA the rung allows; the canvas then has no MSAA of its own), then one full-screen pass draws it to the canvas with the **warm grade** `GRADE_WARMTH` 0.9 (split tone: gold highlights, warm shade, the blue sky gets 15 %, mid greens almost untouched, small saturation lift), the **glow** `BLOOM` 0.7 (bright parts, luma 0.72 → 0.95, at ¼ resolution, 2 × 9-tap blur, screen blend) and the **vignette** `VIGNETTE` 0.2 (VA2; preset C had 0.6; 1 = up to 50 % darker, wide ellipse, 35 % at the top, warm brown). The HUD is HTML, never graded. The targets are freed at each hole change and quit (renderer memory back to the menu's level).
- **Quality ladder:** rungs 0–1 the full pass; rung 2 no glow (its ¼-resolution passes skipped); rung 3 the grade only (`QUALITY_RUNGS[r].finish`). The fps safety net is unchanged and now also steps the pass down.
- **Haze:** the distance fog (and the sky dome's horizon band) is blended toward the set's warm haze colour by `HAZE` 0.75 (`config/cozy.js` `HAZE_TINTS`, keyed by set id until the artist moves them to a `hazeTint` palette key): meadow `#ffe8c4`, alpine `#fae9d6`, island `#ffecca`; other sets keep their fog. Free per frame.
- **Painted soft shadows** (`coursePainter.js`, at hole load, free per frame): the in-play tree shadows get a warmer tint (the set's `shadow` × 0.89 / 0.85 / 0.80, meadow → ~`#2f5a33`), and the same soft blob is painted under the scenery trees drawn at the rung, the big props (cows where they stand at load) and the bushes / flat stones; a thin darker band (≤ 15 %, 0.9 m) on the sand under a bunker's grass edge. `SHADOW_BLOB` scales them all (1 = today's darkness). The minimap shows only the in-play trees' shadows (CZL1b, QA #262: its copy of the map is taken before these extra shadows are painted).
- **Cost** (measured at preset B with `tools/perf-check.mjs --tune COZY:0` vs B; C costs the same, only the strengths change, 390 × 844, headless): **+4 draw calls** (bright pass, 2 blur passes, final pass; +2 tris), +3 textures, screen buffers **11.3 → 15.2 MB** (the scene target + 2 glow targets; at DPR 1 in headless; × DPR² on a phone), triangles unchanged. The full-screen pass is one texture read + a few dozen multiply-adds per pixel; the glow adds 3 passes over 1/16 of the pixels. Headless (software GL) frame time grows ~20–40 %, which says little about a phone's GPU: **the real cost must be checked on a phone** (`?debug=perf`, `?tune=BLOOM:0` vs default).

### A world that moves ✅ (CZL2, the artist's owner-approved spec `docs/art/cozy/SPEC.md` §2; owner picks 2026-12-18: sway follows the wind, butterflies on some holes; owner on #263: wind lines (A) instead of the fluff, which read as snow, and bigger light-blue butterflies)
Looks only: no collider, `heightAt`, `surfaceAt`, aim or warning moves, so no shot moves (baselines untouched). Every effect is a `?tune=` tunable (`config/tunables.js`, 0 = off; recipe numbers in `config/motion.js` `MOTION_LOOK`; rules in `core/motion.js`, tested in `tests/motion.test.js`; drawing in `src/game/motion.js`). **`?tune=COZY:0`** also turns all motion off (main's look before CZL1 / CZL2).
- **One wind clock** per frame (`core/motion.js windState`): the hole's wind (where it blows to), `w = min(1, speed / WIND_FULL)`, `WIND_FULL` **5 m/s** (PM on #263; the spec's 10 left real holes looking calm). Trees, grass, flag, clouds, wind lines and gusts all read it. Real holes blow ≤ 4.5 m/s today (`windMax`), so w ≤ 0.9 in play; **`WIND_PREVIEW`** (m/s, 0 = off) shows the moving world at that speed in the hole's wind direction, for the owner's previews (looks only: the ball plays the hole's own wind).
- **Sway** (`SWAY` 1): treetops (in play and scenery), grass tufts, reeds and flower bushes bend in their vertex shader (onBeforeCompile on the existing instanced materials, no per-tree JS): swing `SWAY × (0.3 + 0.7w)`, downwind lean `SWAY × 0.6 × w²`, speed × (0.8 + 0.5w), a random phase per copy (from its position), the bend × (height share)² so the foot stays put (trees bend 0.04 of their height at full swing: ~3° at 4.5 m/s with a gust); scenery trees bend from the trunk's top (trunks still), in-play canopies (drawn apart from their trunks) over 1.6 × their own height. Slow gusts (+≤ 30 %, ~2 s, about every 6–12 s) only when w > 0.4.
- **Flag** (`FLAG_WAVE` 1): the wave's speed × (0.6 + 0.9w), its size × (1.25 − 0.55w) (taut in a strong wind), a droop of up to 0.22 rad at calm; still pointing downwind. 0 = the wave of before.
- **Clouds** (`CLOUD_DRIFT` 1): the puffs drift with the wind, one screen width (portrait, at their middle distance) per 4 min calm → 1.5 min at w = 1; each puff's place along the wind wraps round the ring's span and shrinks away near its ends, so no pop.
- **Wind you can see** (`WIND_FX` overall, `WIND_WISPS`, `WIND_FLUFF`, `WIND_GUSTS`, `WIND_GUSTS_FROM` 3 m/s): owner on #263, **wind lines + grass gusts** (the fluff is off, `WIND_FLUFF` 0, its code kept to compare).
  - **Wind lines (A, `WIND_WISPS` 1):** one instanced draw of thin, soft, very faint white ribbons with a little curl (`wind.html?opt=A`): 3 → 10 by w, none under 1 m/s; each lives 2.4 s (faint in and out), born 6–34 m ahead of the camera within the view, 1.2–5 m over the ground, 2 + 0.45 × the wind m long, 5 cm wide (never under ~1.2 px), sliding downwind at 0.8–0.9 × the wind; at most 0.3 + 0.25w opaque. The same fades as the fluff: within 0.4 → 1.2 m of the line of play, 0.8 → 2 m of the ball, and near the camera.
  - **Fluff (B, off):** one instanced draw of soft round sprites (14 → 44 by w, none under 1 m/s), in a 26 m box 12 m ahead of the camera, 0.4–3.6 m over the ground, drifting at 0.8–0.9 × the wind and bobbing. Dandelion seeds (meadow), pale pollen (alpine), pink petals (island; other sets: meadow's). They fade out within 0.4 → 1.2 m of the line of play (the ball → the aim, kept through the shot), within 0.8 → 2 m of the ball and close to the camera, so they never sit on the ball.
  - **Grass gusts (C):** at ground level 2 (`GROUND_DETAIL` 2), a soft lighter band every 18 m rolls downwind at 0.8 × the wind over the long grass only (the mask's dab share: rough, deep rough, OB; never the fairway or green), fading in from `WIND_GUSTS_FROM` to full at 6 m/s, at 70 %, at most 22 % toward `#fffbe6`.
- **Life** (`LIFE` 1): **butterflies** (owner on #263: a light-blue "common blue", fore `#8ecbf0`, hind `#a9d8f5`, each wing inside a thin white rim, a dark body and antennae, flat colours; **0.275 m** across, 2.5 × the spec's; 3 beats then a glide; one instanced draw of the wings, a left wing is the right one mirrored) on about `BUTTERFLY_ODDS` 0.33 of the meadow-day holes, picked by the hole's id (today mdw-05, 07, 08, 11, 14, 16, 17), only while the hole's real wind is under 6 m/s (never `WIND_PREVIEW`): up to 3: 1–2 in the rough beside the tee where the player sees them (PM on #263: 7–12 m along the tee's aim, 2.2–3.4 m off the aim line, one per side, wandering 0.6 m; never behind the ball, so never between it and the camera), the rest round the flower patches / bushes in the rough 6–40 m from the tee, ≥ 5 m from the tee → cup line, 3 m apart, hidden within 2 m of the ball (none if the hole has no such flowers). A **far flock of 3 birds** (150 m out, 26 m up, 12 s across the view) every 30–60 s. **Chimney smoke** over the chalet nearest the tee (8 soft sprites rising 9 m over 6 s, leaning downwind).
- **Water shimmer** (`WATER_SHIMMER` 0.5): small sparkles (one per 0.7 m cell, at a seeded spot) sliding and twinkling on the X43 water web, clear of the ball; compiled in only when on.
- **Quality ladder** (`QUALITY_RUNGS[r].motion`): rungs 0–1 everything; rung 2 half the wind lines and fluff, no gusts; rung 3 no wind lines, fluff, gusts, life or shimmer. Sway, flag and clouds stay on every rung.
- **Cost** (`tools/perf-check.mjs --tune` all-off vs `WIND_PREVIEW:6`, 390 × 844, headless): **+1 draw call** (fluff, now the wind lines instead: also one draw) on mdw-09 / mtn-07, **+2** on alp-01 (+ smoke); +1 for the butterflies on their holes and +1 while the birds cross; triangles + < 0.1k; **+2 shader programs** (the sway variants of the toon / tree materials; the sprite shader); no texture, no render target, geometry ≈ 2 small buffers. CPU per frame: the fluff's ≤ 44 `heightAt` calls and a few matrices (butterflies, birds). The sway is a few multiply-adds per vertex on the trees and props. Every piece is in the hole's scene (freed by `disposeScene`); no timers, no listeners (`tools/session-check.mjs` ok).

### Reward moments ✅ (CZL3, the artist's owner-approved spec `docs/art/cozy/SPEC.md` §3; owner picks 2026-12-18: soft trail on every shot, rainbow B on "Perfect!", flag wiggle)
Looks only: the ball, its flight and every collider are untouched, so no shot moves (baselines untouched). Tunables in `config/tunables.js` (recipe numbers in `config/cozy.js` `TRAIL_LOOK`; rules in `core/trail.js`, tested in `tests/trail.test.js`; drawing in `src/game/trail.js` and `props.js`). **`?tune=COZY:0`** gives main's 1-px line and no wiggle.
- **Soft ribbon trail** (`TRAIL_STYLE` 1; 0 = the 1-px `THREE.Line` of before): on every full shot, a triangle strip facing the camera along the recorded flight samples (at most 160 drawn, evenly picked), `TRAIL_WIDTH` 2 × the ball's diameter (CZP1: 3, was 2; TRL1: lighter, owner pick B: 2) at the ball tapering to 0 at the tail, cream `#fff8ea`, `TRAIL_OPACITY` 0.4 (TRL1; was 0.85) → 0 opaque (× √ of the share along it), the whole flight. It stops growing at the first touch (`land` event, or when the flight ends another way) and fades out over `TRAIL_FADE` 0.6 s; cleared at the next shot. On screen it is never thinner than 3 px at the ball (a far flight stays visible) nor wider than 18 px anywhere, and it fades out within 2 → 9 m of the camera (the start of a flight passes right by the camera; without this the near part filled the screen). One draw call (+ 0 tris on the putt / aim views; it is hidden when nothing is drawn). Putts record no flight, so no trail.
- **Rainbow on a "Perfect!" shot** (`RAINBOW` 1; owner pick B, flowing colour): only when the `launch` event's label is `Perfect!` **and (TRL1, owner pick) the power click was on time (not a late "MAX!" grace click; `launch.grace`) and `|launch.acc|` ≤ `RAINBOW_SWEET` 0.5 × `launch.sweet` (the sweet half-width, SWEET × the lie's sweetScale: the middle half of the zone)** (the label, stamp and physics are unchanged) (`core/swing.js shotLabel`: the sweet spot at power above `PERFECT_POWER`; never "Nice shot!", never a putt). The same ribbon, 1.6 × wider (CZP1; was 1.1), 0.95 at the head, its colour a pastel hue (HSL saturation 95 %, lightness 74 %) running 1.44 × round the rainbow along the trail and drifting 200 °/s; a little warm glow (`#ffe9a8`, 0.9 opaque, a soft round camera-facing quad, 5 × the ball's radius, at least 16 px; CZP1, was `#fff8dc`, 3 ×, 9 px) round the ball while it flies (+1 draw, only then).
- **Flag wiggle** (`FLAG_WIGGLE` 1): when the ball drops (`cup` event, result `in`; every holed ball, putt or not), the flagstick rocks side to side as seen from the camera (0.32 rad, 3.2 swings / s, damped, done in 0.9 s; CZP1, was 0.16 rad / 0.6 s, easing to 0 so it never snaps) and the cloth flaps twice as fast meanwhile. On a putt the stick was hidden near the cup (`FLAG_PUTT_HIDE`); a holed ball puts it back (for the rest of the hole) so the wiggle shows (from the putt camera the cloth is above the picture: the pole rocks in view). The hole-end card comes 2.6 s after the ball drops (`TIMING.afterHoled`, was 1.6 s) so the wiggle is seen. Where the glow (§8b "The cozy finishing pass") is on, it lifts by up to 35 % of `BLOOM` (a soft bump over 0.8 s; `finish.end(boost)`); nothing where it is off.
- **Quality:** the ribbon, the rainbow and the wiggle stay on every rung (cheap); the glow lift only where the rung draws the glow (rungs 0-1).
- **Dev test spot:** `?scenario=dev-tap-in` (a 2.5 m flat putt on the dev hole; about 40 % power holes it). `window.__golf.trail()` = `{ kind: line | ribbon | rainbow, ribbon, glow, wiggling }`. `testHit(1, 0)` is a "Perfect!".
- **Cost** (`tools/perf-check.mjs`): the trail is not drawn in the tee view or the flyover (no flight yet), so their numbers are unchanged; in flight the ribbon is 1 draw (the old line was 1 too) and ≤ 318 tris, the rainbow glow +1 draw / 2 tris. CPU: ≤ 160 samples rebuilt per frame while the ribbon shows. Every piece is in the hole's scene (freed by `disposeScene`); its listeners are on the hole's event list (dropped at dispose); no timers.
- **Juice (J1a, J2a, J7a; owner picks in `docs/ui/cozy/bar/SPEC.md` §4).** Small DOM effects above the canvas (`src/game/juice.js`, rules in `src/core/juice.js`, numbers `JUICE` in `config/ui.js`, CSS block "JUICE" in `index.html`); looks only. **PERFECT**: on exactly the shots that get the rainbow trail (the same `trailKind` rule), a rainbow "PERFECT" word replaces the "Perfect!" stamp (letters pop in one by one, then float up and fade); any other "Perfect!" keeps the sun stamp. **plonk!**: a small cream word rises from the cup's screen point and fades when the ball drops (`cup` event, result `in`). **Confetti**: 36 paper bits behind the hole-end stamp on a birdie, 60 on an eagle or better and a hole in one (`holeEnd` event); none on the lowest quality rung. **Reduce motion**: PERFECT and plonk! only fade in, stay and fade out; no confetti.
- **Juice in the 3D scene (J3, J4, J6; PM picks, no mock-up).** Rules in `src/core/juice3d.js` (tested in `tests/juice3d.test.js`), numbers `JUICE_3D` in `config/juice3d.js`, drawing in `src/game/juice3d.js`; looks only (baselines untouched). **Landing puff (J3)**: on the ball's first touch (`land` event) a few soft bits jump up and out and fall back, fading (≤ 0.6 s): grass bits on the tee / fairway / fringe / green / rough / deep rough, a sand spray in a bunker, grey dust on rock, white snow on a `snow` surface (none exists yet); tinted by the biome set's own paint for that surface (`palette[look.paint]`, a little lighter); scaled by the landing speed (full at 18 m/s, at least 45 %); a later bounce puffs only when it is a big one (≥ 12 m/s), at half size. None during a ⏩ skip (the events come at the end spot). **Water splash (J4)**: on a `penalty` event of kind water, 14 drops jump up and a white ring grows on the water's drawn surface, then 2 wider ripples 0.18 s apart (0.7 s each). One pooled `THREE.Points` (48 bits, reused, no garbage per shot) + 3 pooled rings; hidden (no draw) when nothing plays: +1 draw call while a puff shows, up to +4 during a splash. **MAX! drive shake (J6)**: a power click at full power (the bar's sun-pulse rule, `fullPower`) with the Driver wobbles the camera's angle (≤ 0.006 rad, 22 Hz, damped, 150 ms) on top of the rig's view; the aim, the aim line and the shot never move. **Reduce motion**: no shake; a puff is half the bits, still, fading in 0.3 s; the splash is one still ring that fades (no drops, no ripples). **Lowest quality rung**: no puffs, no splash (the shake stays, it costs nothing). `window.__golf.juice3d()` = `{ bits, rings }` (tools). **J8 (glowing putt line)** is not built: the game has no honest, cheap "this aim holes it" read (the putt line is straight, power is picked after aiming).

### The look: horizons, groves, land colour, oval tee ✅ (VA1 preview, VA2 default)
The owner's picks from the VA1 preview ("Yellow, keep all four"), on for every hole without any link. Looks only: no lie, collider, `heightAt` or `surfaceAt` changes, so no shot moves. Rules `src/core/lookPreview.js`, numbers `config/lookPreview.js`, tests `tests/look-preview.test.js`.
- **Turned horizon** (`HORIZON_TURN`): the mountains / hills and clouds are turned round the hole to an angle listed per hole number, measured from the tee's line. The sun, light, shadows and colours stay; the wind's cloud drift starts from the turned places. `alp-01` has the peak straight ahead. The `ocean` and the prototype holes' round hills never turn.
- **Tree groves** (`TREE_GROVES`): the scenery trees beyond OB stand in groves with openings, seeded by the hole's id, sizes 0.5 to 2.4, never more trees than an even scatter would have. Trees in play stay.
- **Land colour** (`LAND_COLOR`): the painted ground beyond OB (also on the minimap) and the far ground plane take the biome set's optional palette key `land` (§8b "Palette keys"), so each biome has its own; a set without it uses `deepRough` / `farGround`. `meadow-day`'s is yellow `#faee60`. The deep rough in play (`roughDeep`) and the grass tufts' and reeds' feet (`deepRough`) keep their colours.
- **Oval tee** (`TEE_OVAL`): the tee is painted as the oval inside its box; its corners are painted like the ground beside them but still play as tee.
- **Lighter corners:** `VIGNETTE` 0.2 (was 0.6).

**To compare:** `?tune=LOOK:0` is the whole look from before (all of the above off, `VIGNETTE` 0.6). Each key can be set alone (`TREE_GROVES:0`, `LAND_COLOR:0`, ...), and a key named in the same link wins over `LOOK` (`LOOK:0,TREE_GROVES:1`). The preview's light green is gone.

### Phone performance budget ✅ (AP0, from `reviews/art-tech-lead-followup.md` + owner decisions 2026-11-19)
- `node --test` checks every hole's triangles (tee view and flyover peak) with a pure estimate, `src/core/triEstimate.js`, calibrated within 0.4 % of perf-check (GB8); the scenery placement it counts is `src/core/sceneLayout.js`, which the game draws from. Since L4 a hole fails the tests only when it is over the budget even at the lightest quality rung (owner rule: the budget is the hard limit); the test reports the rung each hole needs.
- ✅ **Quality ladder (L4, #216, QA #217; 2026-12-05).** Looks and performance only: no rung touches colliders, `heightAt`, `surfaceAt`, the aim or the warnings, so no shot moves. Rungs 0 (today's look) → 3 (lightest), one table `QUALITY_RUNGS` (`src/core/config/quality.js`); rules in `src/core/quality.js` (`pickRung`, `pickHoleRung`), estimate per rung `triEstimate.js` `estimateTriangles(…, { rung })`.
  - Rung 1: scenery trees > 15 m beyond OB kept at 60 %. Rung 2 (Medium): trees > 10 m at 45 %; small props × 0.6 triangle cap and far share, × 0.85 draw distance; terrain away from play `tol` 0.02 / `roughTol` 0.2 / far cells × 1.5. Rung 3 (Low): trees > 5 m at 30 %; small props × 0.35 / × 0.4 / × 0.7; terrain 0.03 / 0.3 / × 2; DPR ≤ 1.5, MSAA off. Never thinned: trees inside OB (colliders), the green, hazards, the aim line, the landing marker, the play area's terrain cells. Measured on mdw-09: 295k / 276k / 247k / 231k triangles; draw calls unchanged (32).
  - **Auto (default):** at hole build, the lowest rung whose estimate fits `PERF_BUDGET.triangles` (every hole fits at rung 0 today, so Auto looks exactly as before L4). **Settings → Graphics: Auto / High / Medium / Low** (High = rung 0 forced even over budget; Medium / Low = at least rung 2 / 3, and Medium may still step to 3 when a hole doesn't fit). `?quality=auto|0|1|2|3` overrides it for the visit (an unknown value shows a notice). MSAA is set when the page's canvas is made, so Low turns it off after a reload (the Settings note says so).
  - **fps safety net** (Auto and Medium; `?tune=FPS_NET:0` off): if the median fps over a hole's first 5 s of play is below `PERF_BUDGET.fpsFloor`, the **next** hole starts one rung lower; never mid-hole, never back up within a visit. Silent (owner default A; the debug overlay shows `quality rung N`, `window.__golf.quality()`). `tools/perf-check.mjs` shows the rung (`--quality N`), `tools/tri-estimate.mjs --rungs` the estimate per rung.
Target: a **mid-range phone** (iPhone 12 / Pixel 6 class) at **60 fps**, never below **30 fps** on an XR-class phone; the owner's S25 Ultra checks the high setting. The numbers live in `PERF_BUDGET` (`src/core/config.js`); the debug overlay, `window.__golf.perf()` and `tools/perf-check.mjs` read them from there.

| Item | Budget |
|---|---|
| Draw calls per frame | ≤ 150 (the real limit on phones) |
| Triangles on screen | ≤ 300k, of which terrain ≤ 200k |
| One tree / rock model | ≤ 300–500 triangles |
| Golfer | ≤ 3k triangles (PS1) / ≤ 8k (clean) |
| Textures | small stylised textures, ≤ 512² each (≤ 256² for the PS1 look), never photo textures |
| Graphics memory per hole | ≤ 64 MB (geometry + textures) |
| Download per course | ≤ 8 MB |
| Shadows | a soft round shadow under the golfer and the ball, no real-time shadows |
| Painted course map | one canvas of (map size × `paint.res`) px; its longer side **≤ min(4096, the GPU's `MAX_TEXTURE_SIZE`)**, else that hole is painted at fewer px per m (Gate B GB4, `PAINT_LIMITS`, `core/ground.js` `paintRes`) |

**Measuring**
- The debug overlay shows fps (smoothed over ~0.5 s), draw calls, triangles, the highest draw calls / triangles since the hole loaded, geometries, textures, the largest texture and an estimate of graphics memory (geometry + textures, RGBA8 + mipmaps), each green (ok) or red (over budget). fps: green ≥ 55, amber 30–55, red < 30.
- The painted course map and its surface mask are shown apart in grey, "map (AP6)", never rated (their memory still counts in gpuMB). The screen buffers (colour + depth per MSAA sample) are on their own unrated line, "screen ≈ N MB", outside the per-hole budget. Tiling textures are rated as usual.
- While the overlay is open the debug collider outlines are drawn too (the overlay says how many draw calls at most); **`?debug=perf`** opens it without them, so fps and draw calls are the game's own (use it for phone checks).
- `tools/perf-check.mjs` checks every hole from the tee and over its flyover.
- **Draw calls:** every repeated object is one instanced draw call: the trees in play (trunks, canopies with a shade of green per tree), boulders, OB stakes, tee markers, hills, cloud puffs and the scenery trees; the debug collider outlines are one draw call per kind.

---

## 9. Architecture (✅ = exists, ⏳ = planned)

```
index.html                 ✅ the only page: canvas + HUD + cards; loads src/game/main.js; a classic start-up check shows a plain message when the game can't start; modulepreload list (tools/modulepreload.mjs)
hole2.html                 ✅ redirect to index.html?hole=pl-02 (keeps query + hash)
vendor/three-0.187.0/      ✅ Three.js r187, unmodified npm files + LICENSE, sha256 in its README and tests/vendor.test.js; the import map's "three"
  addons/                  ✅ the import map's "three/addons/": GLTFLoader (+ BufferGeometryUtils, SkeletonUtils), meshopt_decoder (used by src/game/assets.js)
assets/                    ✅ files the game loads (§8b "Model pieces"): models/test-cube.glb; sounds/ (TL5 + SND1: 9 short sounds + 3 ambience loops × .ogg + .mp3); CREDITS.md lists every file and its licence
src/
  core/                    ← PURE JS. No Three.js, no DOM. Tested in Node.
    config.js              ✅ every tunable, one import point (a re-export barrel; import only from here); TUNABLES = one entry per ?tune= name { def, min, max }, live values in TUNE
    config/                ✅ the tunables by concern (L2). Can move the baselines: world, swing, shots, physics, tunables. Looks / game layer only: perf, quality (the L4 rungs), cozy (CZL1: the finishing pass recipe, haze tints, painted shadows; CZL3: TRAIL_LOOK, the trail, rainbow and flag wiggle), audio (TL5: sound files, event → sound rules, Sound levels; SND1: AMBIENCE, biome → loop, water loop; loudness = SOUND_* tunables), ui, camera, backdrop, trees, ground, water, slopeGrid, props
    tune.js                ✅ parses and applies ?tune= overrides (lie / surface values go to a layer, the tables stay frozen)
    states.js              ✅ meter phases, game states and the predicates everyone uses
    validate.js            ✅ validateHole / validateScenario (the page skips the shot simulations: `shots: false`)
    vec.js                 ✅ small vector helpers ({x,y,z}), clamp / clamp01, GOLDEN_ANGLE
    rng.js                 ✅ seeded RNG (mulberry32) + parseSeed
    esc.js                 ✅ the one HTML escape for strings put into innerHTML
    perf.js                ✅ phone budget check: rate(numbers) → ok / over per item against PERF_BUDGET
    quality.js             ✅ the quality ladder (L4): pickRung, pickHoleRung, treeRank, the per-rung settings
    cozy.js                ✅ CZL1: the cozy look's pure part: finishAt (strengths per rung), hazeFog, shadowLook, the grade / vignette / glow maths in JS
    trail.js               ✅ CZL3: reward moments, their pure part: the trail kind from the launch label, taper / opacity / fade, the pastel rainbow, the flag wiggle and glow lift
    juice3d.js             ✅ J3 / J4 / J6: juice in the 3D scene, its pure part: which puff (grass / sand / dust / snow) and colour a landing makes, the water splash rings, the MAX! drive shake (Reduce motion, quality rung)
    motion.js              ✅ CZL2: a world that moves, its pure part: motionAt (strengths per rung), windState (the shared wind clock), sway / gust / flag / cloud / fluff / grass-gust maths, butterfly holes and spots
    clubs.js               ✅ club table, bag, lieFor (cap + window), pickClub (auto-pick)
    surfaces.js            ✅ SURFACE_REGISTRY (L3: each surface's physics + look: ground kind, palette key, striped, minimap ring; BASE_SURFACES, ground.js KINDS and the painter's keys derive from it) + getEffectiveSurface(id, hole, weather) + the lie-tune layer
    terrain.js             ✅ ss, ell, bump, makeTerrain(hole) → { heightAt, gradAt, normalAt, surfaceAt }
    terrainMesh.js         ✅ the terrain mesh with detail by distance (8 m tiles, far ring, crack-free edges, normals)
    swing.js               ✅ meter state machine (incl. missed-click phases) + resolveShot
    shape.js               ✅ ball control: the impact point's shot shape, impact UI rules (§3 "Ball control")
    aim.js                 ✅ held-aim turning per frame (aimTurn, §3 "Inputs")
    ball.js                ✅ flight, bounce, roll, cup, flagstick, penalties, trunks / leaves / boulders → events
    obstacles.js           ✅ colliders from hole `obstacles` (trunk, leaf ellipsoid, boulder, stump, log, flagstick) + swept hit test
    events.js              ✅ TL3: the session event list (SESSION_EVENTS, one place with each payload), the emitter (on / off / emit) and the translators from the meter, play.swing, ball.js events and play.proceed
    player.js              ✅ TL3: the player object { handed, golfer, ball } (createPlayer; ?tune=BC_LEFTY:1 maps in), main → session → play
    play.js                ✅ one hole's rules: strokes, lie, auto club, aim marks, accumulator, the hole flow (swing / next / proceed / finished)
    scoring.js             ✅ score names and result text
    round.js               ✅ a round of any length: hole order, per-hole seeds, scorecard rows, totals, groups of 9; mode solo / ai, rivals, leaderboard, bestId
    scorecard.js           ✅ CZ3: how a result is drawn on the cards (stamp kind + colours, round dots, pencil marks)
    rivals.js              ✅ the 5 rivals, difficulties, seeded per-hole scores, leaderboard with ties
    views.js               ✅ camera views: aiming, landing and green-reading views, flight view choice (seeded), flyover route and path
    lookBack.js            ✅ the opening flight that first looks back at the wall under the tee (X80, `flyoverFrom`) and its checks; holeFlyover picks the flight a hole plays
    menu.js                ✅ what the menus list (from SETS / HOLES / SCENARIOS), launches, dev links that skip the menu, settings parsing
    touch.js               ✅ 44 px tap areas and the near-button guard (swingAllowedAt)
    assets.js              ✅ the asset loader's pure part: model path rule, MODEL_PICKS, modelPieceError, modelFiles, loading text
    biome.js               ✅ biome sets: palette keys, pick lists, colour maths (CIE76), readability rules, validateBiomeSet, normalizeBiomeSet, sceneLight, treeLooks, pieceColours, minimapColours
    backdrop.js            ✅ gradient sky, backdrop pieces, the drawn ocean shore and its minimap colours
    lookPreview.js         ✅ VA1 / VA2: the look (?tune=LOOK:0 = before): horizon turn, groves, land colour, the painted oval tee
    trees.js               ✅ gradient tree pieces (pine, spruce, palm, round canopy, birch), canopyAspect, palmColliderError
    ground.js              ✅ the ground material's pure part: drawn kinds, edge / lip / bank bands, AA, water depth, detail texture, surface mask, tree shadows, paintRes
    water.js               ✅ the see-through water surface: water bodies, levels, mesh, colours
    sound.js               ✅ TL5: soundFor(event, payload) → { id, gain } from config/audio.js SOUND_EVENTS (perfect vs good hit, putt tap, quiet swing whoosh on full swings, sand vs grass landing, quieter bounces, water splash, cup), clickSound, levelGain; SND1: ambienceFor({ biome, hole }) → the hole's loop beds, holeHasWater(hole) (features: ponds / pond / creek), loopWindow (the gapless loop window)
    slopeGrid.js           ✅ the slope grid: box, grade and downhill per node, severity, height values, flow
    smallProps.js          ✅ small props: rule format, seeded scatter, water edge, ball-hide rule, what is drawn
    smallPropShapes.js     ✅ the six small-prop shapes
    bigProps.js            ✅ big props: scenery.bigProps format, set / scale / OB checks, ?biome= skip, the drop, tree clearing
    bigPropShapes.js       ✅ the big-prop shapes (windmill, chalets, beach hut) + the cow
    windmills.js           ✅ the windmill's turning sails
    cowShape.js, cows.js   ✅ the cow: part groups, patch layouts; rules (pose / pattern, ≤ 6, fence clearance), drop, grazing pitch, animation
    warnMarker.js         ✅ VP2: the red K4 marker's size and place on screen close up
    rocks.js              ✅ MP2: the mountain's rocks in play: stones, their solids (the drawn faces), the lie on a slope, fields and checks
    flightAvoid.js        ✅ X74: the following camera's lift over tall rocks and the oak's crown
    edgeCamera.js         ✅ X79: the standing spot for a ball that falls out of sight over a steep edge
    naturals.js, seeThrough.js ✅ VP2: the great oak, the stump and the log in play (fields, checks, where they are drawn); when they go half see-through
    footprint.js, meadowPropShapes.js ✅ VP1: a piece's real outline and the real-OB-edge rule; the hay and wall shapes
    propParts.js, mountainPropShapes.js ✅ MP1: the shared building parts of prop shapes; the mountain huts, stations, pylon and cabin
    cableway.js            ✅ MP1: scenery.cableway: format and placement rules, the two cables, the cabins' loop
    nearProps.js          ✅ VP1: which big props and fence segments to leave undrawn so they never block the shot
    fences.js, fenceShapes.js ✅ fences: looks, line layout, format / OB / length checks, tree clearing
    eventProps.js, eventPropShapes.js ✅ event props: pieces, zone checks, drop, tree clearing
  biomes/                  ✅ biome sets as data (§8b)
    library.js             ✅ the shared library: every piece once, its material slots → palette keys
    index.js               ✅ real sets registry (BIOMES) + resolveBiome(id) (checked); the game imports only these
    dev-index.js           ✅ dev / test sets, loaded only by a ?biome= link naming no real set, and by tests and tools
    mtn-default.js, proto-default.js, meadow-day.js, alpine-day.js, island-day.js ✅ the real sets
    test-*.js              ✅ dev only: test-models, test-small-props, test-big-props, test-fences, test-event-props, test-alpine-look, test-island-look, test-meadow-look, test-trees, test-island-trees, test-side-props (test-side-alpine / -island)
  holes/
    kit/                   ✅ the neutral course kit (L3), one import point kit/index.js (the sketch tool imports only it)
      build.js             ✅ makeCourseHole(spec) → a lazy hole (a biome is required); COURSE_HEAVY
      terrain.js           ✅ courseTerrain: heightAt / surfaceAt with per-feature bounding-box early-outs (bit-identical)
      geom.js              ✅ blobs, lines, outlines + the feature boxes (blobBox, ellBox, lineBox, outsideBox)
      pieces.js, forest.js, intro.js ✅ pine / oak / boulder, the edge clumps + scenery forest, courseIntro
      lazy.js              ✅ lazyHole(meta, heavy, build): heavy fields built on first read; menus, rounds and rivals read only the light ones
    meadows/               ✅ Buttercup Meadows: course.js (makeMdwHole, meadow-day, TEE_DRESS), mdw-01.js … mdw-18.js, index.js { id, name, dir, holes, scenarios }, scenarios.js (its ?scenario= spots), plan.js (par / length / difficulty per hole: tests only, tests/course-plan.test.js)
    mountain/              ✅ Mountain 9: course.js (makeMtnHole, mtn-default), mtn-01.js … mtn-09.js, index.js, scenarios.js, plan.js
    prototype/             ✅ pl-01..03 (hole1–3.js), trees.js inPlayTree (holes 1–2's in-bounds trees), index.js, scenarios.js
    dev/                   ✅ dev only: dev-deep-rough (?hole=dev-deep-rough), dev-side-props (VP1), dev-naturals (VP2), dev-rocks (MP2) + their spots in scenarios.js, and the overlays dev-big-props / dev-fences / dev-event-props used only with their test-* set
    sets.js                ✅ COURSES (one entry per course folder's index, menu order; COURSES_BY_AGE = oldest first), HOLES registry (builds nothing at import), DEV_HOLES, SETS (playlists of any length), resolveHole, resolveSet, readyHole
    scenarios.js           ✅ merges every folder's scenarios.js (TL4: prototype, then COURSES_BY_AGE; a clashing id throws) into SCENARIOS, + DEV_SCENARIOS; resolveScenario (each spot checked when first resolved)
  game/                    ← Three.js + DOM only. Reads core state, never owns rules.
    main.js                ✅ the app, for the whole visit: renderer, input, debug overlay, menus, pause, frame loop, context-loss notice; starts and ends games, loads hole sessions
    session.js             ✅ one disposable hole (createHoleSession): shot flow, frame, tee off, flyover, pause, dispose() frees everything; its parts share one plain { state, view, warn, marks, shotT } (L2)
    sessionScene.js        ✅ builds the hole's scene, props, camera rig, HUD, minimap and slope grid
    sessionCamera.js       ✅ aiming / button views, each shot's flight view, the flyover path
    sessionHud.js          ✅ HUD refresh, the free band (measureFrame), view / Slopes / ball icon / Skip buttons, the aim label
    sessionTimers.js       ✅ the hole's timers (pause keeps their time left)
    sessionDebug.js        ✅ the debug overlay text and the window.__golf test hooks
    scene.js               ✅ renderer (DPR cap + antialias), lights, sky, terrain mesh, obstacles + collider outlines, water surface, ground shader, the builder of each library piece, disposeScene; buildScene makes one ctx object that every add* helper takes first (L2)
    coursePainter.js       ✅ painted course texture + minimap image in the set's palette; paintGround (map + surface mask)
    props.js               ✅ flag (CZL3: the holed ball's wiggle), cup, trees, ball mesh, trail, aim dots and marker
    trail.js               ✅ CZL3: the ball's flight trail: the 1-px line (COZY:0), the soft ribbon, the Perfect! rainbow and its glow
    juice3d.js             ✅ J3 / J4: the landing puffs and the water splash (one pooled THREE.Points + 3 pooled rings, hidden when idle)
    ballRoll.js            ✅ the drawn ball's roll and backspin (looks only)
    smallProps.js          ✅ the small props drawn (instanced, re-picked as the camera or ball moves)
    naturals.js           ✅ VP2: draws the great oak, the stump and the log, the swing, the see-through
    nearProps.js          ✅ VP1: the camera as core/nearProps.js reads it
    bigProps.js            ✅ the big props drawn (instanced per piece part), windmill sails
    cableway.js            ✅ MP1: the cables (one merged mesh) and the moving cabins (one instanced draw call)
    cows.js                ✅ the cows drawn (3 instanced draw calls) and animated
    fences.js              ✅ the fences drawn (one merged mesh per look)
    eventProps.js          ✅ the event props drawn (instanced per piece)
    slopeGrid.js           ✅ the slope grid drawn (one see-through shader mesh)
    camera.js              ✅ eases the camera toward the view core/views.js gives
    errors.js              ✅ X82: an error is told once (console + uncaught), and how long frames have been failing
    hud.js                 ✅ HUD panel, meter, minimap, cards, flash
    input.js               ✅ keyboard, mouse, touch (primary press only, button guard)
    roundUi.js             ✅ hole-end card (stamp, round dots, See scorecard), paper scorecard (groups of 9, pencil marks), personal best, leaderboard and standings
    debug.js               ✅ debug overlay (backtick, or ?debug=1 on phones)
    perf.js                ✅ fps, draw calls, triangles, memory from renderer.info, no per-frame allocation (window.__golf.perf())
    finish.js              ✅ CZL1: the cozy finishing pass (AP8's post-processing hook): scene render target, ¼-res glow, grade + glow + vignette pass; freed per hole. CZL3: end(boost) lifts the glow as the ball drops
    motion.js              ✅ CZL2: a world that moves: the shared wind uniforms, the sway and cloud-drift shader patches, fluff and smoke sprites, butterflies, the bird flock; updated once per frame by session.js
    assets.js              ✅ the asset loader: .glb files (GLTFLoader + Meshopt), cached for the round, freed at the end, fallbacks
    audio.js               ✅ TL5 sound v0 + SND1: one Web Audio context made / resumed on the first tap or key (iOS), the short files (.ogg, or .mp3 by canPlayType) fetched after that gesture, attached to each hole's session events (detached before dispose), one page listener for button clicks (not SWING), suspended while the tab is hidden; Sound Off / ?sound=0 = nothing made or fetched; a missing file is silent. SND1 ambience: the hole's loop beds (attach(events, { ambience })) fetched on first need after a gesture, played as looping AudioBuffers (gapless window), faded in at the hole's start, out at holeEnd / detach, silent while paused, under the Sound level
    menus.js               ✅ main menu, Play, Solo, vs AI, Practice, How to Play, Settings screens
    settings.js            ✅ settings in localStorage, try/catch
    weatherFx.js           ⏳ Phase 5
tests/
  *.test.js                ✅ node --test (fast default; FULL=1 node --test runs everything)
  baseline-v2.shots.js     ✅ the v2 shot list
  fixtures/baseline.json   ✅ v1: golden shots from the pre-refactor pages (physics only, frozen)
  fixtures/baseline-v2.json ✅ v2: recorded from the engine (swing feel, 0.01 m)
  fixtures/models/         ✅ the loader test models (made by tools/make-test-glb.mjs)
tools/
  baseline.mjs             ✅ v1 record/check in a headless browser (dev/QA only, needs Playwright)
  record-baseline-v2.mjs   ✅ re-records v2; prints what moved first, --dry to only look
  session-check.mjs        ✅ hole load/dispose cycles in a headless browser (renderer memory must not grow), test models, asset loader
  menu-check.mjs           ✅ clicks through every menu path, pause, quit and play again in a headless browser
  perf-check.mjs           ✅ every hole at 390x844: tee view + flyover peak vs PERF_BUDGET, time to Tee off; --strict fails over budget
  aim-cost.mjs             ✅ JS time of one aim step per hole, plain Node
  biome-check.mjs          ✅ prints every readability rule of a biome set
  modulepreload.mjs        ✅ writes index.html's modulepreload list
  make-test-glb.mjs        ✅ writes the loader test models
  sketch/                  ✅ the course sketch tool (docs/course/SKETCH_FORMAT.md)
```

### Hole module contract
```js
export default {
  id: 'pl-02', name: 'Pocket Links #2', par: 5, maxStrokes: 10,
  tee: { x: 0, z: 0 }, cup: { x: 26, z: -448 },
  aimTarget: { x: 9, z: -270 },                             // optional, par 4/5: the landing area; only the tee auto-pick's distance (it doesn't steer the aim)
  teeFacing: { x, z },                                      // optional: the point a turned tee box faces; the tee shot aims straight along it. Default: straight down −z
  flyoverFrom: { x, z },                                    // optional (X80): the opening flight starts here, in front of a cliff-top tee, looking back up at the wall (§4 V4)
  layups: [{ x, z }],                                       // optional: lay-up points for a wet line (§3 "Default aim")
  bag: ['driver','3w','5i','7i','9i','pw','sw','putter'],   // optional, defaults to all
  windMax: 5.5,                                             // or wind: { x, z } for a fixed wind
  weather: { type: 'clear', wetness: 0 },
  surfaceOverrides: { green: { decel: 0.8 } },
  map: { x0: -70, x1: 70, z0: -500, z1: 25 },               // texture/minimap bounds
  number: 2,                                                // shown as "Hole 2"
  biome: 'proto-default',                                   // required (§8b): the biome set; every colour and piece comes from it
  scenery: { ... },                                         // light strength / direction (a set's `light` overrides), fog distances, mesh grid, scenery-tree area, hills, clouds, paint (no colours), seaSide, bigProps, fences, eventProps
  intro: { subtitle, tagline, steps, blurb, ... },          // the designers' notes, NOT shown on the hole cards (HC1); link / resultLink = previous / next hole links; tagline also labels the hole in the Practice list
  playLine: [tee, { x, z }, ..., cup],                      // optional: how a dogleg plays, for its yardage; default tee → cup
  features: { green, bunkers, pond, hills },                // used by the painter & surfaceAt; green { cx, cz } = approach default aim
  obstacles: [{ type: 'tree', x, z, trunkR, trunkH, canopyR, canopyH, look }, { type: 'boulder', x, z, r, sink }, { type: 'stump' | 'log', x, z, turn, scale }, { type: 'rock', look: 'boulder' | 'slab' | 'crag' | 'cliff', x, z, turn, scale }], // optional (§4 "Obstacles"); look (optional) = an onTrees piece, or 'greatOak' (VP2)
  difficulty: 2,                                            // required, 1–5 (HOLE_GUIDELINES §2, rivals)
  heightAt(x, z) { ... },                                   // may use helpers from core/terrain.js
  surfaceAt(x, z) { ... },
};
```
- The physics never reads presentation fields (`scenery`, `intro`, `playLine`).
- **K13:** `scenery.ground.y` (the flat background plane) must sit at least `GROUND_PLANE_MARGIN` (0.1 m) below the lowest point of the terrain mesh, or it pokes through the hollows; `validateHole` checks it and suggests a value.
- Every hole shows the same HUD; the slope chip shows on every green while putting ("Flat" on a flat green; HUD4, before: a Slope row on every shot).

### Architecture rules
- **Events, not hidden coupling:** `ball.js` emits `landed`, `stopped`, `holed`, `lippedOut`, `penalty` (and `hitObstacle`, `hitLeaves`, `hitFlag`). The game layer turns these into flash text, camera moves and HUD updates.
- **Session events (TL3):** each hole session owns one event list (`session.events.on(name, fn)` → an off function; `'*'` hears all; `window.__golf.events` in the browser), so the HUD, camera, audio (TL5) and golfer (AP9a) subscribe instead of being wired into the shot flow. The names and payloads are listed once, in `core/events.js` `SESSION_EVENTS`: meter `start`, `power`, `runon`, `turn`, `accuracy`, `missed` (max / nopower / topped / shank / cancel); `swing` (decided), `launch` (the ball leaves the club); `land` (first touch, with speed), `bounce`, `roll` (start / stop), `hit` (trunk / leaves / rock / flagstick), `cup` (in / lipout), `penalty` (water / ob), `rest`; `holeEnd`. They are emitted after the flow has decided, listeners only get copies, and `dispose()` drops every listener. **Contact hold:** `CONTACT_HOLD_MS` (default 0 = no change) puts state `contact` between `swing` and `launch` (clicks ignored, aim guide kept); testHit and the tools skip it, Skip cuts it short. **The sound (TL5)** is one `'*'` listener per hole (`src/game/audio.js` attach / detach): club contact on `launch`, so it lands with the contact hold; SND1: a quiet whoosh on `swing` (full swings only), the putt tap on a putt's `launch`. **Ambience (SND1):** one quiet looping bed per hole by its biome set (meadow / prototype / island sets → birds, alpine / mountain sets → wind and birds; `AMBIENCE.beds`), plus a quieter river loop on a hole with water (from the hole data); `SOUND_AMBIENCE` / `SOUND_AMB_WATER`, ~1 s fade in at the start (`SOUND_AMB_FADE_IN`) and out at the hole's end or a quit (`SOUND_AMB_FADE_OUT`), silent while paused, suspended with a hidden tab, none with Sound Off. Looks / sound only: no shot can move.
- **Game loop:** physics runs on a fixed accumulator (1/240 s). Rendering interpolates or just draws the latest state. The same inputs give the same resting position at 30, 60 or 144 fps.
- **Debug overlay** (backtick key, `?debug=1` on phones, or the Settings switch). Shows: state, speed, surface, slope, wetness, meter values, default aim, render quality, fps, seeds, perf.
  - It sits under every card and menu (z-order). Never over the scorecard, minimap, TUNED badge, hint, meter, controls or ⏩ Skip (Skip's place is kept free between shots, so the overlay doesn't jump). Placed again on every refresh.
  - In portrait it sits above the bottom panel and long lines wrap inside the screen; on short screens it starts right of the pause button's place; `?debug=1` in landscape lands between the scorecard and the minimap.
  - On short landscape phones (667x375, 568x320) it ends above the bottom panel: it narrows to end left of Skip or stops above it (whichever keeps the bigger font), shrinks its font (10 → 7 px), and as a last resort cuts off its bottom lines.
  - A file that fails to load is named in the start-up message only when the browser says which one.
- **Test hooks:** keep `window.__golf` (state, ball, meter, testHit, surfaceAt, perf, smallProps, bigProps, fences, eventProps, …) for browser-level tests.
- **Designer test links (X8):**
  - `?scenario=<id>` starts at a named spot with a fixed seed (data in each course folder's `scenarios.js`, merged by `src/holes/scenarios.js`, each with the surface it promises, checked by a test; "Play again" goes back to the spot).
  - `?tune=NAME:value,…` overrides tunables for that visit only: only the names in `TUNABLES` (config.js), numbers only, clamped to each range, with a pink "TUNED" badge above the meter. Unknown names or values are ignored and listed on the intro card.
  - Each tunable is one `TUNABLES` entry (`{ def, min, max }`); code reads the live value from `TUNE` and only `setTunable()` changes it. Lie values (`rough.maxPower`, `sw.sand.maxPower`, …) and surface physics (`green.decel`, `fairway.rest`, …) go into a tune layer: the tables stay frozen, and a tuned value wins over a hole's `surfaceOverrides`.
  - **Tunes are read when a hole starts** (the link is applied before the first hole is created). Quality tunables: `DPR_CAP` (default 2) and `ANTIALIAS` (1 on, 0 off), e.g. `?tune=DPR_CAP:1,ANTIALIAS:0` on a slow phone.
- **Local run:** ES modules need a local server (`python3 -m http.server`). The README must say so. No internet is needed (Three.js is in `vendor/`).
- **Hole sessions:** the app (`main.js`) lives for the whole visit and owns the renderer, the input listeners and the loop; each hole is a session (`session.js`) that is created and disposed. Rounds and menus load the next hole by disposing the current session and creating a new one, never by reloading the page or binding input again.
- **Data is validated:** an error names the hole or scenario and the field.
  - The page checks only what it plays: `readyHole` (sets.js) runs `validateHole(hole, { shots: false })` when a hole is first loaded and `resolveScenario` runs `validateScenario` on the spot it returns.
  - The shot simulations (the default tee shot) and every hole and scenario are checked by `node --test` (tests/validate.test.js), so a data error is caught before a merge.
  - A hole that fails in the page throws when it loads (on a direct link, before the first frame, so the start-up message shows it).
- **Untrusted text is text** (Gate B GB1): every string from a file, a link, the autosave or a picture name goes into the page with `textContent` or the one shared `esc` (`src/core/esc.js`, also escapes `'`); the HUD flash is built with DOM calls. Dev-link ids (`?hole=`, `?scenario=`, `?set=`, `?biome=`) are own-property lookups, so `__proto__` / `constructor` are just unknown ids (notice + default). The sketch tool treats a sketch file as untrusted data: whitelisted `hole` fields and capped counts / coordinates (`SKETCH_LIMITS`, `docs/course/SKETCH_FORMAT.md` "Limits"; over a cap = trimmed with a toast, a far point or a wrong type = refused).
- **Dev biome sets** (Gate B GB9): the game imports only the real sets (`src/biomes/index.js`); the `test-*` sets live in `src/biomes/dev-index.js`, loaded only by a `?biome=` link that names no real set, and by tests and tools.

---

## 10. Glossary
- **Impact zone / SWEET:** the "perfect" window around 0 on the meter.
- **Impact point:** where the club hits the ball (§3 "Ball control"); shapes curve and height.
- **rest / keep / decel:** bounce height kept, speed kept on a bounce, rolling friction.
- **maxPower / sweetScale:** a surface's power cap and accuracy-window multiplier (the "lie", §3).
- **ROLL_G:** gravity felt by a rolling ball along a slope (5/7 G).
- **STATIC / CREEP:** how strongly a stopped ball holds on a slope / the speed below which a ball trickles.
- **Break:** how much a putt curves because of the green's slope.
- **Hole set:** an ordered list of holes you play as one round.
- **Biome set:** the look of a hole (palette and pieces, §8b).
- **Gate:** a review checkpoint where the independent reviewer agents run.

---

## 11. Decisions log
Lasting decisions. The full dated log (with superseded entries and reasons) is in HISTORY.md §11.

| Decision | Why | Revisit when |
|---|---|---|
| **The target platform is the browser** (desktop and mobile), for now | Easy to share by link, no app store | If Steam, console or app-store releases become a goal |
| **Stay on Three.js** (not Babylon, not a full engine) | Enough for browser graphics, characters (glTF) and sound; agents know it best; light on mobile; the golf physics is custom anyway | If the platform changes → an engine test (one hole + character + sound) in Godot |
| **Three.js stays in `src/game/` only** | Keeps the gameplay portable | Never. Permanent rule |
| **Menus and the HUD are DOM overlays**, not 3D UI | Simpler, accessible, good on mobile | If in-world 3D UI is needed |
| **Ramming a putt too hard should fail** (lip-outs stay out) | Rewards speed control over aiming at the back of the cup | After playtesting rain |
| **Driver auto-picked only on the tee; sand wedge from bunkers** | Matches player expectations; manual choice stays free | |
| **Putting is 2 clicks** (start, power), always struck straight; full shots and chips keep 3 | Putting is reading the line and the speed | After the next playtest |
| **Rain and lie:** wet bunker cap +0.10 (all clubs incl. SW), wet rough window ×0.85, other surfaces unchanged | Firm wet sand is easier, heavy wet rough harder; readable on the meter | After the rain playtest |
| **Three.js is committed in the repo** (`vendor/`) | Works offline and when a CDN is blocked; upgrade = swap files | |
| **Swing feel "harder is much better"**: today's `SWEET`, `CURVE_SHAPE`, `METER_SPEED`, `WIND_K`, bunker and green values (§3, §4) | The game was too easy; near-misses must hurt | Next playtest |
| **Default aim is a starting point, not the answer** (§3) | A decision on every shot; wind is a real read | After playtest |
| **Every tee shot aims straight along the tee's facing** at the club's carry; the default tee shot may end off the fairway, never in water or OB | The player reads the line and distance off the tee | After the next playtest |
| **Chip-range aim:** within ~30 m the default aim is the cup | From close the player always wants the flag | |
| **The ⚑ aims where the ball stops**; a ⚑ chip stops 1.5 m short | One rule for every club; no free chip-ins | Owner compares 0 / 1.5 / 3 |
| **No ⚑ on full shots**: a power bar in quarters and an aim marker with ticks and a carry/ground label | The player decides from information, not an answer | After the next playtest |
| **Trees are real obstacles** with an aim warning (no blind shots) | Cut the corner or play safe | |
| **A course is a playlist of hole ids of any length**; scorecard in groups of 9 | Courses built and reordered freely, no code change | |
| **The game opens on a menu; dev links skip it**; lists come from data | New courses appear with no code change | |
| **Pausing mid-swing cancels the swing** (no stroke) | Freezing a real-time meter would be unfair | If players complain |

### Future direction (not in the prototype)
Richer graphics, sound, more beautiful courses and characters. When those phases start, plan for: a glTF asset pipeline from Blender, `THREE.AnimationMixer` for characters, Web Audio / `THREE.PositionalAudio` for sound, lighting and post-processing presets per course. Asset loading is async with a loading card (§8b "Model pieces").

---

## 12. Supported browsers (Gate A C9)
The game needs **ES modules, import maps and WebGL 2**. That sets the floor:
- Chrome / Edge **89+**, Firefox **108+**, Safari and iOS Safari **16.4+** (every browser on iOS uses Safari's engine).
- **WebGL 2** must be available (Three.js r163+ has no WebGL 1). If it isn't, the page says so in plain words ✅ (also for a too-old browser, `file://` and a file that didn't load).
- Run from a web server (GitHub Pages or `python3 -m http.server`), not from `file://`.
- ✅ **Lost graphics** (Gate B GB4): when the phone drops the WebGL context (a tab in the background, low memory) the game shows **"Graphics stopped, tap to reload"** over everything; a tap reloads the page. If the browser gives the context back by itself, Three.js rebuilds its state and the message goes away.
- ✅ **One error never freezes the game** (X82, `game/errors.js`, `FRAME_ERROR`): the next frame is asked for before this one is drawn. An error in a frame is logged once (`console.error`, plus one uncaught page error so tools and tests still see it) and the game goes on. After about 2 s of nothing but failed frames the player sees **"Something went wrong and the game is stuck"** with a **Reload** button (in a round also "A round isn't saved yet: reloading starts it over"); a good frame takes the message away again. An error while planning a special flight view (the lift over tall pieces, the spot over a steep edge) is caught in `game/camera.js` and the shot is filmed the regular way. Personal bests and settings are saved on the device; a round in progress is not.
