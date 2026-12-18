# Cozy look: spec (artist)

The owner wants Pocket Links to feel **more premium and cozy**. This spec covers the look side, in three parts, with the most visible first:
1. warm light and atmosphere;
2. a world that moves;
3. reward moments.

Fonts, menus and the scorecard are the UI designer's job, not this spec.

— Agent: artist, 2026-12-18

**Owner picks so far**
- ✅ **Part 1 (warm light and atmosphere) goes first.** Owner, 2026-12-18 ("A").
- ✅ **Strength: B (medium)**. Owner, 2026-12-18. These are the default values; the tunables stay so the owner can fine-tune on the real game.
- ✅ **Part 2 (a world that moves):** owner OK, 2026-12-18. The sway follows the wind strength (§2.1). Butterflies are design **A, cabbage white**, on some holes only.
- ✅ **Part 3 (reward moments):** soft ribbon trail on every shot; a **rainbow trail on a "Perfect!" shot** (owner idea, 2026-12-18; style **B, flowing**); flag wiggle on a holed putt (proposal).

**Mock-ups (all in this folder)**
- `today-vs-B.jpg`: today next to preset B, on three real holes (mdw-01 Meadows, alp-01 Alpine, mdw-05 shown with `?biome=island-day`).
- `strengths-today-A-B-C.jpg`: each hole at today, A (soft), B (medium) and C (strong).
- `mockup.html`: a page you can drag and tap. It shows a before / after split line, buttons for the three biomes and the presets, and a slider for each tunable. The `?` options are listed at the top of the file. Example: `mockup.html?biome=alpine-day&set=B&vig=0.2`.
- `before-*.jpg` (the game on main, HUD hidden) and `after-B-*.jpg`.

The mock-up paints on a screenshot in 2D, the same way a full-screen finishing pass would work in the game. Its maths (`mockup.html`, `paint()`) is the reference recipe for the dev. Shader code can approximate it; it doesn't have to match pixel for pixel.

---

## 1. Warm light and atmosphere (owner pick: first)

Everything in this part lives in **one full-screen finishing pass** (AP8's post-processing hook), except the haze colour (§1.4) and the shadows (§1.5).

**The HUD is never graded.** It is HTML on top of the canvas, so it already sits outside the pass.

### 1.1 Warm colour grade: `GRADE_WARMTH` (0–1, B = 0.6)

The grade is a split tone:
- **Highlights get gold:** red +20, green +9, blue −16, weighted by brightness (smoothstep 0.45 → 1).
- **Shadows get a little warm brown:** red +10, green +4, blue −2, weighted by (1 − brightness)².
- **Then a small saturation lift:** ×(1 + 0.08 × w).

All values are on a 0–255 scale, times w.

Two rules this design depends on:
- **Spare the blue sky.** Pixels where blue is clearly above red and green (`smoothstep(0.04, 0.2, (b − max(r, g)) / 255)`) get only 15 % of the warmth. Warming a blue sky turns it grey, and the owner doesn't want muted colours.
- **Leave the mid greens alone.** A flat "warm filter" (red up, blue down everywhere) turned the fairways olive in the first try. The split tone keeps grass fresh and puts the warmth in clouds, snow, sand and shade.

What changes:
- clouds turn a soft cream instead of sticker-white (the owner disliked sticker-white clouds, §ART_STYLE);
- snow and sand pick up a gold tint;
- shade under trees reads warm rather than grey.

**Cost: cheap.** A few multiply-adds per pixel. It can also be baked into a small colour lookup table later.

### 1.2 Vignette: `VIGNETTE` (0–1, B = 0.4)

A soft radial darkening at the edges:
- up to 20 % darker at B;
- shaped like a wide ellipse, so the sides and bottom corners get most of it;
- **lighter at the top** (35 % strength there), so the sky stays blue;
- warm-brown, not grey: blue darkens fully, green ×0.9, red ×0.8.

It frames the ball and the hole like a photo.

**Cost: cheap.** One distance per pixel, in the same pass as the grade.

### 1.3 Glow (bloom): `BLOOM` (0–1, B = 0.45)

How it works:
- take only the bright parts of the picture (brightness from 0.72 to 0.95), at ¼ resolution;
- blur them;
- add them back with a screen blend.

Clouds, snow, sand, the ball and water sparkle get a soft halo. There is no sun disc on screen today. A visible sun with a glow is a separate backdrop idea: ask the owner first.

**Cost: medium, and the most expensive item in part 1.**
- At ¼ resolution with a small blur (2 passes, 5–9 taps), it should fit a mid-range phone.
- It needs one or two extra render targets.
- **The dev and tech lead must measure it** against the DESIGN §8b budget. If it is too heavy on the XR class, the low quality setting turns it off (`BLOOM:0`).

### 1.4 Warm, hazy horizon: `HAZE` (0–1, B = 0.5)

A warm cream band at the horizon:
- strongest right at the horizon line;
- fades up into the sky over about 14 % of the screen height;
- fades down into the ground faster (about 3.5 %);
- **blend at B: 0.4 × 0.5 = 20 %.**

Haze colours by biome set:

| Set | Haze colour | Today's `fog` |
|---|---|---|
| meadow-day | `#ffe8c4` (warm cream) | `#d2ecfa` |
| alpine-day | `#fae9d6` (paler; mountain air stays clear) | — |
| island-day | `#ffecca` (sunny sand) | — |

**For the dev, a cheaper way:** the game already has distance fog. Its colour could simply be warmed (blended part of the way from today's `fog` to the haze colour, by `HAZE`), so far things fade into warm haze for free. The 2D band in the mock-up only imitates that, because a screenshot has no depth. I recommend the fog route: almost free, and it follows the real horizon from any camera angle.
- **Artist follow-up:** a palette key `hazeTint` per biome set, in the biome files. That's my job, once the owner picks a strength.

**Cost: free to cheap** (fog colour), or cheap (screen band).

### 1.5 Soft shadows under trees, props and bunker lips: `SHADOW_BLOB` (0–1)

**Today:** trees in play already have soft shadows painted into the ground (`coursePainter.js`, `treeShadows`), and they look good.

The proposal:
- **Extend these painted shadows** to scenery trees, big props (windmill, chalet, hut, cows) and small props (bushes, stones). They are painted once per hole, so they cost nothing per frame.
- **Tint them warm.** Today's `shadow` key is green-grey (meadow `#356a40`). A deeper, warmer green (about `#2f5a33` on meadow) matches the warm grade.
- **Bunker lips:** a thin darker band (about 15 %) on the sand right under the grass edge, so bunkers sit "in" the ground. This overlaps with AP6's lip; whichever lands first carries it.
- `SHADOW_BLOB` scales how dark all painted shadows are (1 = today).

**Cost: free per frame** (painted into the ground texture at hole load). There are still **no real-time shadows** (phone budget).

### 1.6 Presets

| | GRADE_WARMTH | VIGNETTE | BLOOM | HAZE |
|---|---|---|---|---|
| Today | 0 | 0 | 0 | 0 |
| A, soft | 0.35 | 0.25 | 0.25 | 0.30 |
| **B, medium (owner pick)** | **0.60** | **0.40** | **0.45** | **0.50** |
| C, strong | 0.90 | 0.60 | 0.70 | 0.75 |

**Tunables the dev should expose** (`?tune=`, 0 = off):
- `GRADE_WARMTH`, `VIGNETTE`, `BLOOM`, `HAZE`, `SHADOW_BLOB`;
- plus a single `COZY:0|1` switch for quick before / after.

Then the owner can compare on the real game, for example:
- `?tune=COZY:1`
- `?tune=GRADE_WARMTH:0.4,VIGNETTE:0.3`

A per-biome strength override would be nice later (Alpine may want less warmth).

**Settings:** the full pass (grade, vignette, bloom) belongs to the quality setting. Low keeps the grade only, or none if needed. The PS1 pixel effect (AP8) runs in the same pass, after the grade.

---

## 2. A world that moves (owner: "looks ok", 2026-12-18; sway follows the wind; butterflies A, on some holes only)

**Clips:** `motion-meadows.mp4` and `motion-alpine.mp4` (today on the left, moving world on the right, 8 s each).
- They were recorded from the real game, with the motion added on top at run time by `motion.cjs`. That file is an artist tool, so no game code changed.
- Its `addMotion()` is the reference for the dev: the sway bend, the butterflies, the birds and the smoke.
- The clips use a slightly stronger sway than the default, so it shows at phone size.
- **Already in the game today:** the flag wave and the windmill sails. The proposal only links the flag to the wind more clearly.

Calm, slow motion: one gentle wind for everything, linked to the hole's wind where it makes sense.

| Effect | Look | Tunable | Cost (honest guess) |
|---|---|---|---|
| Treetops sway | The canopy leans 1–3° and back over 3–5 s, each tree out of step (a random phase per tree); trunks stay still | `SWAY` (0–1) | Cheap: a few lines in the tree vertex shader, no per-tree update in JavaScript |
| Long grass / reeds / tufts sway | The tips bend more than the base | `SWAY` | Cheap (same shader trick on the small props) |
| Flag flutters | A wave runs along the cloth; faster with stronger wind, pointing downwind | `FLAG_WAVE` | Cheap: one small mesh |
| Clouds drift | Slowly, **with the wind's direction**: about 1 screen-width per 4 min on a calm day, up to 1 per 1.5 min in strong wind | `CLOUD_DRIFT` | Free (move the cloud group) |
| Water shimmer | Sparkles that slide and twinkle on the existing water web (X45) | `WATER_SHIMMER` | Cheap, in the existing water shader |
| Butterflies (Meadows) | ✅ **Owner pick (2026-12-18): A, cabbage white**: cream wings (fore `#fdf8ea`, hind `#f6efd9`), charcoal tips and one dot (`#3d3a3a`), body `#4a4440`, wingspan about 0.11 m. They have real wing shapes (fore + hind), a body and antennae, and flat cartoon colours; they beat 3 times quickly, then glide (`butterfly.html?opt=A`, `makeButterfly()`). ✅ **Not on every hole** (owner): only about 1 Meadows hole in 3, chosen by the hole's seed so a hole is always the same, and only when the wind is under about 6 m/s. On those holes: 2–3 butterflies around flower patches / bushes in the rough, never on the line of play | `LIFE` (0 = off), `BUTTERFLY_ODDS` (0–1, default 0.33) | Cheap: about 12 triangles each, 3 at most |
| A bird crossing | One small flock of 3, far away, every 30–60 s | `LIFE` | Cheap |
| Chimney smoke (Alpine chalet) | Soft puffs rising and fading | `LIFE` | Cheap: 6–10 sprites |

### 2.1 The sway follows the hole's wind (owner, 2026-12-18)

The owner liked the sway and asked for it to depend on the wind strength. With `w = min(1, wind speed / WIND_FULL)` (`WIND_FULL` ≈ 10 m/s, tunable):
- **Swing size:** `SWAY × (0.3 + 0.7 × w)`. A calm hole still "breathes" a little; it is never frozen.
- **Lean:** the trees and grass also lean **downwind** by `SWAY × 0.6 × w²`, and swing around that lean. A windy hole looks windy at a glance, and agrees with the wind arrow.
- **Speed:** the swing gets a little faster with the wind: `freq × (0.8 + 0.5 × w)`. Grass reacts more than trees.
- **Gusts:** a slow random gust (every 6–12 s, about 2 s long) adds up to +30 % on windy holes only (`w > 0.4`).
- **The flag:** already waves. Its wave speed and stretch follow the same `w`, so flag, trees, grass and clouds all agree.

Cost: the same as before. The wind is a few shared numbers per frame (the shader already gets the time).

### 2.2 Wind you can see (owner, 2026-12-18: "a subtle way to see wind, speed and direction")

This is a **world** cue, on top of the HUD wind arrow; the arrow itself is the UI designer's.
- It **grows with the wind:** nothing under 1 m/s (calm is calm), more and faster up to `WIND_FULL`.
- It **moves the way the wind blows**, at a speed you can feel (0.8–0.9 × the wind speed).

**Mock-ups:**
- `wind-A-B-C.jpg` (7 m/s, blowing away and to the right);
- `wind.html`, animated: `?opt=A|B|C`, `?wind=0..12`, `?dir=` (0 = away, 90 = right, 180 = towards you, 270 = left), with buttons on the page.

✅ **Owner pick (2026-12-18): a mix of B and C** (`wind-mix-BC.jpg` at 2 / 5 / 9 m/s; `wind.html?opt=BC`):
- **Fluff (B):** from 1 m/s, as below.
- **Grass gusts (C):** fade in from 3 m/s to full at 6 m/s, at 70 % of C's own strength. A light breeze shows only fluff; a windy hole shows both.
- **Tunables:** `WIND_FX` (overall), `WIND_FLUFF` and `WIND_GUSTS` (each 0–1, so the owner can rebalance the two), `WIND_GUSTS_FROM` (m/s, default 3).

The three options shown:

| | Look | Cost |
|---|---|---|
| **A · Wisps** | 3 → 10 thin, soft white streaks with a little curl, sliding with the wind (Zelda-like "wind lines", kept very faint) | Cheap: ~10 thin ribbons |
| **B · Fluff** (recommended) | 14 → 44 tiny soft specks drifting and bobbing with the wind. The kind changes by biome: dandelion seeds (Meadows), pale pollen / tiny snow-like seeds (Alpine), little pink-white petals (Island) | Cheap: one instanced draw of small quads |
| **C · Grass gusts** | Wide, soft, lighter bands rolling across the rough and long grass, like wind over a wheat field | Cheap to medium: a sheen term in the ground / grass shader (no extra objects) |

I recommend **B**:
- the direction and the speed read at a glance;
- it is the most "cozy" of the three;
- it gives each biome its own touch.

C pairs well with it on windy holes later.
- **Rule for B and C:** they never sit on the ball or the aim line (B's specks fade out within about 1 m of the line of play) and never hide the ball in flight.


This needs one shared "wind time" for every effect, so they all sway together. Look-only: physics is never touched.

---

## 3. Reward moments (look only; owner session 2026-12-18)

**Mock-ups:**
- `trails-A-B-C.jpg`: today, the soft trail and three rainbow styles.
- `trail.html`: animated (`?opt=today|soft|A|B|C`, `?still=0.75` to freeze).

### 3.1 Soft ball trail (every shot): replaces today's line

Today's trail is a thin 1-pixel white line (`props.js`, a `THREE.Line`: WebGL lines are always 1 px). The new one is a **ribbon**:
- **Shape:** a strip of triangles facing the camera along the flight samples it already records.
- **Width:** about 2 × the ball's diameter at the head, tapering to nothing at the tail.
- **Colour:** cream `#fff8ea`, with opacity 0.85 at the head fading to 0 at the tail (√ of the position along the trail).
- **Length:** the whole flight.
- **End:** it fades out over 0.6 s after the ball lands (today it just stays until the next shot).

**Cost: cheap.** One draw call, about 2 triangles per sample (today's `sc.trail` samples).

Tunables:
- `TRAIL_STYLE` (`line` = today, `ribbon`);
- `TRAIL_WIDTH` (× ball diameter, default 2);
- `TRAIL_FADE` (s, 0.6).

### 3.2 Rainbow trail on an absolutely perfect shot (owner idea, 2026-12-18)

**When:**
- only when the shot's label is **"Perfect!"**: accuracy exactly on the sweet spot **and** power above `PERFECT_POWER` (`shotLabel()` in `src/core/swing.js`);
- **never on "Nice shot!"** (the sweet spot at lower power), so it stays rare and special;
- **putts never show it** (they have no label). Chips with a "Perfect!" label do.

**Look:** the same ribbon as §3.1, but in a soft pastel rainbow, never neon:
- red `#ff8a8a`, orange `#ffb870`, yellow `#ffe27a`, green `#9be08a`, blue `#8cc4ff`, violet `#c4a0ff`;
- a little warm glow around the ball while it flies.

Three styles were shown. ✅ **Owner pick (2026-12-18): B, flowing colour.**
- **A: Bands.** Six thin colour stripes side by side along the ribbon, like a real rainbow. Cost: the same as the soft trail (colour from the ribbon's width coordinate in the shader).
- **B: Flowing colour (owner pick).** One ribbon whose colour runs through the rainbow along its length and slowly shifts over time. Cost: the same.
- **C: Bands + sparkles.** A, plus small rainbow star sparkles that drop off the trail and twinkle out (about 20 alive at once). Cost: cheap, about 40 triangles more, only during a Perfect! shot.

Tunables: `RAINBOW` (0 = off, 1 = on), `RAINBOW_STYLE` (default `B`; `A|C` kept for comparison only if cheap to keep, else drop them).

B's numbers (`trail.html`, `k === 'B'`):
- the colour is a hue that runs through the rainbow about 1.4 times along the trail;
- it drifts at about 200° per second;
- saturation 95 %, lightness 74 % (pastel);
- width 1.1 × the soft trail.

### 3.3 Flag wiggle on a holed putt (proposal)

When the ball drops:
- the flag gives a happy wobble (about 0.6 s, damped);
- the glow (§1.3) briefly rises a little.

Cost: cheap.

Sounds, scorecard and text belong to other sessions.

---

## For the dev and tech lead

- **Main new cost:** the full-screen pass. The grade and vignette are cheap; bloom is the one to measure. The haze via fog and the painted shadows are free per frame.
- **Please confirm the cost guesses above** with `tools/perf-check.mjs` on an XR-class profile before turning anything on by default.
- **Engine code is the dev's.** This folder is reference only (mock-up page, pictures, numbers).
