# Cozy UI: spec (draft 2: font A and the Meadow palette picked)

Owner's goal: a game that feels **more premium and cozy**: warm, calm, rounded, tactile.
Mock-up: [`index.html`](index.html) (open it on a phone: <https://raw.githack.com/ipb0mb3r/golfgame/ui/cozy-ui/docs/ui/cozy/index.html>).
It has a Before / After switch, a font switch (A / B / C), a colour switch (4 palettes) and four screens: main menu (+ Play), hole-end card, scorecard, Settings.

Scope: the **menus and cards** (main menu and sub-menus, intro / hole card, hole-end summary, final scorecard, pause, Settings). The in-game HUD gets the same fonts and tokens in a later pass (see §8). The 3D course look belongs to the artist and is out of scope.

## 1. Owner's picks
| # | Question | Pick | Date |
|---|---|---|---|
| 1 | What "premium and cozy" means | **"Clean type, but with flavour"** | 2026-12-18 |
| 2 | Where to start | **A: fonts + paper scorecard first** (transitions, vibration and softer colours come with it, kept light) | 2026-12-18 |
| 3 | Font pair | ✅ **A: Fredoka titles + Nunito text** | 2026-12-18 |
| 4 | Colour palette | ✅ **Meadow** (the §3 tokens). Y2K Aqua, Golden hour and Evening were tried and not picked; §3.1 keeps them for reference (Evening could come back later as a dark mode) | 2026-12-18 |

## 2. Fonts
All three fonts are under the **SIL Open Font License 1.1**: free for any use, including a free or paid game, and they may be bundled and self-hosted. The licence file must ship next to the fonts. Source: Fontsource npm packages v5.3.1 (the same files as Google Fonts), **latin subset only**.

| Option | Titles (logo, card titles, buttons, big result words) | Text (everything else, numbers) | Feel |
|---|---|---|---|
| **A ⭐** | **Fredoka** 500 / 600 | **Nunito** 400 / 600 / 800 | Round, friendly titles; clean, very readable text. "Clean with flavour." |
| B | Baloo 2 600 / 800 | Nunito | Chunkier, more playful titles. |
| C | Nunito 800 | Nunito | The calmest and plainest. Least flavour. |

Files (in `docs/ui/cozy/fonts/`, each ~16–19 KB): `nunito-latin-{400,600,800}-normal.woff2`, `fredoka-latin-{500,600}-normal.woff2`, `baloo-2-latin-{600,800}-normal.woff2`, plus `LICENSE-nunito.txt`, `LICENSE-fredoka.txt`, `LICENSE-baloo-2.txt`.
Option A ships **5 files, about 82 KB in total**. Only the picked option's files go into the game.

Dev notes (AP10):
- Copy the picked files to the game's assets folder (for example `assets/fonts/`) with their licences, and add `@font-face` with `font-display: swap`. Preload only the two files the main menu needs (title 600, text 600).
- Stacks: `--font-head: "Fredoka", "Nunito", system-ui, sans-serif;` `--font-body: "Nunito", system-ui, sans-serif;`.
- Numbers on cards and in the HUD use `font-variant-numeric: tabular-nums` (Nunito has tabular figures).
- The fonts load in the background; the game must never wait for them.

Type scale (phone, 390 px wide; at ≤ 360 px wide the logo drops to 34 px and tables to 13 px):
| Use | Font | Size / weight |
|---|---|---|
| Logo | head | 40 / 600, colour `--forest` |
| Result stamp ("Birdie!") | head | 38 / 600 |
| Card title | head | 24 / 600 |
| Button | head | 19 / 600, letter-spacing .3px |
| Section label ("FEEL", "HOLE 7 OF 9") | head | 14 / 500, uppercase, letter-spacing .6px, `--ink-soft` |
| Body, list item title | body | 17 / 800 (item title), 15–16 / 600 (text) |
| Small help text | body | 13 / 400, `--ink-soft`, line-height 1.35 |
| Scorecard numbers | body | 14 / 700, tabular |

## 3. Tokens
Put these on `:root` in `index.html` (they replace today's `--panel`, `--text`, `--muted`, `--accent`, `--good` for the menus and cards).

**Colours**
| Token | Value | Use |
|---|---|---|
| `--paper` | `#fbf6ea` | Card background |
| `--paper-2` | `#f3ead3` | Inset areas (total box, subtotal column, segmented control track) |
| `--paper-line` | `#e6d9b8` | Ruled lines, button bottom edges, switch off |
| `--cream` | `#fffaf0` | Secondary buttons, list items, setting groups; text on green |
| `--ink` | `#3b3a33` | Main text (warm dark, never pure black) |
| `--ink-soft` | `#6f6858` | Secondary text |
| `--ink-faint` | `#a89f8a` | Hole numbers, holes not played yet |
| `--forest` / `--forest-deep` / `--forest-soft` | `#2f6b4f` / `#22503a` / `#e3efe4` | Main button, birdie, "on", good results |
| `--sun` / `--sun-deep` / `--sun-soft` | `#f0b23e` / `#93600f` / `#fdf0cf` | Eagle, "New best!", "New" tags, current-hole ring |
| `--clay` / `--clay-soft` | `#b4532b` / `#f8e1d4` | Bogey and worse (soft, not alarming red) |
| `--sky-soft` | `#dff1f8` (text `#23607a`) | Info actions ("Try it") |
| `--glass` | `rgba(34, 46, 38, .78)` | Reserved for HUD panels over the 3D view (later) |

Contrast (checked, WCAG AA ≥ 4.5:1 for text): `--ink` on `--paper` 10.6:1, `--ink-soft` on `--paper` 5.1:1, `--cream` on `--forest` 6.1:1, `--clay` on `--paper` 4.6:1, `--sun-deep` on `--sun-soft` 4.7:1, eagle number `#5a3d06` on `--sun` 5.3:1. Danger buttons (Quit round) keep a red: `#b5483a` with `--cream` text.

### 3.1 Palettes tried (owner picked **Meadow**; the dev builds Meadow only)
Every palette sets the **same tokens**, so a dev builds the look once and a palette is just a block of values (`#stage[data-pal=…]` in the mock-up → `:root[data-palette=…]` in the game). Meadow is the table above. All text pairs pass WCAG AA (≥ 4.5:1; button labels ≥ 3:1 as large bold text).

| Token | Meadow | Y2K Aqua | Golden hour | Evening |
|---|---|---|---|---|
| `--paper` | `#fbf6ea` | `#f4fbff` (card: white → `#e8f7ff` gradient) | `#fff4ea` | `#252a43` |
| `--paper-2` | `#f3ead3` | `#dcf1fb` | `#fde3d0` | `#30365a` |
| `--paper-line` | `#e6d9b8` | `#b9e2f5` | `#f2c9ad` | `#414872` |
| `--cream` | `#fffaf0` | `#ffffff` | `#fffaf4` | `#2f3556` |
| `--ink` / `--ink-soft` | `#3b3a33` / `#6f6858` | `#134a6b` / `#3d6a85` | `#4a2f2a` / `#7a5248` | `#f4ecda` / `#c2b9a6` |
| `--forest` (primary, birdie) | `#2f6b4f` | lime `#2f8a0a` (buttons: gloss `#86de4e → #3f9e12`) | teal `#2f7a6e` | gold `#e9b44c` |
| `--on-primary` | `#fffaf0` | `#fff` + dark text shadow | `#fffaf4` | `#2a2110` |
| `--sun` (eagle, best) | `#f0b23e` | `#ffcc2e` | `#f4a640` | `#f6d27a` |
| `--clay` (over par) | `#b4532b` | `#c8402a` | `#b5452a` | `#ff9a7a` |
| Menu background | sky, cream haze, green hills | pale aqua → blue, thin white stripes, big white swooshes | peach sky, low sun, olive hills | night sky with stars, dusk glow, dark teal hills |
| Grain | yes | no (clean gloss) | yes | no |

**Y2K Aqua extras** (beyond tokens): buttons, Back and list items are **glossy pills**: a 4-stop vertical gradient with a hard line in the middle, plus a white shine on the top half (`::after`, white 75 % → 8 %). Main buttons lime, secondary buttons aqua (`#7fd6fa → #2aa2dc | #1888c0 → #36abe2`) with white text, list items white-to-pale-aqua gloss with dark blue text, round icon chips with a white ring. The scorecard drops the torn edge and gets a 10 px aqua top band. The idea comes from 2000s console sports menus; no layout, shape, logo or art is copied from any game.

**Radii:** `--r-sm: 10px` (small chips), `--r-md: 16px` (list items, setting groups, total box), `--r-lg: 24px` (cards), `--r-pill: 999px` (buttons, tags, segmented controls, switches).

**Shadows** (warm brown, never black):
- `--sh-1: 0 1px 2px rgba(60,45,15,.10), 0 2px 6px rgba(60,45,15,.08)` (items, groups)
- `--sh-2: 0 2px 4px rgba(60,45,15,.10), 0 10px 28px rgba(60,45,15,.16)` (toasts)
- `--sh-3: 0 4px 10px rgba(30,25,10,.16), 0 22px 50px rgba(30,25,10,.24)` (cards)
- **Pressable edge:** buttons and list items have a 4 px solid bottom edge (`box-shadow: 0 4px 0 <darker>`): `--forest-deep` under green, `--paper-line` under cream. On press the button moves down 3 px and the edge shrinks to 1 px (140 ms). This is the main "tactile" cue.

**Paper grain:** cards carry a very faint noise texture (an inline SVG `feTurbulence`, 7 % opacity, in the mock-up's `--grain`). No image file needed.

## 4. Screens
Sizes are for 390 px wide; at 320 px the card padding drops from 20 to 14 px. Every tap target stays ≥ 44 × 44 px.

**Menu background:** a soft sky (`#8fd0ec` → `#cdebf3` → warm haze `#fbecc9`) with round hills and two puffy clouds, CSS gradients only (mock-up `.after .bg.menuBg`). When the artist has a menu backdrop image, it replaces this.

**Main menu card:** `--paper` card, radius 24, padding 24/20/20. Logo (with a small golf ball after it), tagline in `--ink-soft`, then **Play** (green, flag icon), **How to Play** and **Settings** (cream, icons). Buttons are 52 px tall pills, 12 px apart.

**Sub-menus (Play, Solo, vs AI, Practice, How to Play):** the header is a round 44 px cream Back button + the title. List items are cream cards (radius 16, min height 60) with a 40 px coloured icon chip on the left (Solo green, vs AI sun, Practice sky), a bold title and one line of help text. Course tags ("Prototype", par, best) become small pills in the `--paper-2` colour.

**Hole-end card (summary):** centred, max 400 px.
1. Label "HOLE 7 OF 9 · PAR 4" (section label style).
2. **Result stamp:** the result word in a pill tilted −3°, coloured by result: birdie and better green on `--forest-soft`, eagle / hole in one sun on `--sun-soft`, par `--ink` on `--paper-2`, bogey and worse clay on `--clay-soft`. Picked up: "Picked up" in clay.
3. "3 strokes on a par 4" (+ the penalty line when there is one, as today).
4. **Round dots:** one 22 px dot per hole of the round: played holes coloured by result (green under par, `--paper-line` par, clay over), holes to come faint, the hole just played has a sun ring. Rounds over 9 holes show only the current group of 9 (the same groups as the scorecard).
5. "Round: −1 after 7 holes" (the score in `--forest` under par, `--clay` over par).
6. **Next hole** (green) and a small "See scorecard" text link under it (new: opens the scorecard so far; Back returns here).
vs AI: the leaderboard sits between 5 and 6 as cream rows, your row highlighted in `--sun-soft`.

**Final scorecard (paper card):**
- A `--paper` card with a **perforated top edge** (half-circle bites 10 px wide every 14 px, a CSS mask) and the paper grain, drop shadow underneath (`filter: drop-shadow`, because the mask hides a box-shadow).
- Title: course name + a "New best!" sun pill when it is a personal best.
- Each group of 9 ("Out", "In", "Holes 19–27"…) is a table on **ruled lines** (`--paper-line`, 28 px rows): Hole, Par, Score rows, the subtotal column on a `--paper-2` strip with rounded ends.
- **Score marks, like a pencilled card:** birdie = green circle outline, eagle and better = filled sun circle with a dark brown number (`#5a3d06`), bogey = clay square outline, double bogey and worse = clay double square (2 outlines), picked up = clay italic with a dotted underline (as today), par = plain.
- Total box: "Total" on the left, "34 · −2" on the right in the title font, 26 px `--forest`.
- **Play again** (green) and **Menu** (cream) side by side.
- vs AI: the place line ("You won!") and the final standings sit above, in the same cream rows as the summary card.

**Settings:** rows grouped in cream cards under small section labels:
- **Feel:** Sound (segmented control), **Vibration (new)**, **Reduce motion (new)**.
- **Camera & view:** Hole flyover, Flight camera, Putt grid.
- **Device:** Graphics, Debug overlay.
- On/off settings use a **switch** (56 × 34, white knob, green when on, tap area ≥ 44 px). Choice settings use a **segmented control** (pill track `--paper-2`, the picked option a white pill with `--sh-1`).
- The "Settings are saved on this device…" line stays at the bottom in small text.

**Pause menu, intro card, compact hole card, loading / error cards:** the same paper card, title font and buttons. Nothing else changes in their layout.

## 5. Transitions
| What | Motion | Duration | Easing |
|---|---|---|---|
| A card appears (intro, hole card, summary, scorecard, pause) | fade in + rise 24 px + scale .97 → 1 | 360 ms | `cubic-bezier(.2,.8,.2,1)` (ease-out) |
| The dark scrim behind an in-game card | fade in, with a 3 px background blur | 240 ms | linear |
| Menu: going forward (Play → Solo) | the card's content fades in from 28 px to the right | 240 ms | ease-out |
| Menu: Back | from 28 px to the left | 240 ms | ease-out |
| Result stamp ("Birdie!") | pops from scale .6 to 1 with a small overshoot, 160 ms after the card | 420 ms | `cubic-bezier(.34,1.56,.64,1)` |
| Round dots | each dot pops in, 35 ms after the previous one, starting at 220 ms | 260 ms each | ease-out |
| Button / list item press | moves down 3 px, edge 4 → 1 px | 140 ms | ease-out |
| Switch knob | slides 22 px with a small overshoot | 240 ms | overshoot curve |
| Card closes | fade out + drop 12 px | 180 ms | ease-in |

Rules:
- Only `opacity` and `transform` are animated (smooth on mid-range phones). No layout changes during a transition.
- Taps work at once: a button can be pressed while its card is still animating in. Space / Enter keep working.
- **Reduce motion:** if the phone asks for it (`prefers-reduced-motion: reduce`) **or** the new Settings switch is on, every slide, rise and pop becomes a plain fade of 120–160 ms. The 2.5 s compact hole card timer is not changed.

## 6. Vibration (haptics)
- New setting **Vibration: On / Off**, default **On**, saved with the other settings.
- **Club contact** (the third click, the ball is struck): one short tap, `navigator.vibrate(18)`.
- **Holing out:** a double buzz, `navigator.vibrate([30, 60, 60])`.
- Maybe later (not now): a light tap on a perfect accuracy click; a long buzz on water. Keep vibration rare so it stays special.
- **iPhone:** Safari on iPhone has no web vibration at all (Apple doesn't allow it), so nothing happens there. The setting stays visible with the note "Not on iPhone: Safari doesn't allow it". Android Chrome supports it. If `navigator.vibrate` is missing, the "Try it" button says so.
- "Try it" plays the contact tap and then the holing-out buzz.

## 7. What the dev builds (proposed task list)
1. **CZ1 (S)** Fonts: self-host option A (owner's pick: Fredoka + Nunito, 5 files) with licences, `@font-face`, preload, font tokens; menus and cards switch to them. (Covers AP10's fonts part.)
2. **CZ2 (M)** Tokens + restyle of every menu and card (§3, §4): paper cards, pressable buttons, list items with icon chips, switches and segmented controls, grouped Settings. Small inline SVG icons (flag, question mark, sliders, trophy, target, back chevron).
3. **CZ3 (M)** Paper scorecard + hole-end card (§4): perforated edge, ruled lines, pencil marks, result stamp, round dots, "See scorecard" link.
4. **CZ4 (S)** Transitions (§5) with reduce motion (system + Settings switch).
5. **CZ5 (S)** Vibration (§6) + Settings row.
Tests: settings defaults and saving for `vibration` and `reduceMotion`; the result → stamp colour mapping; the dot colours per hole; checks at 320 × 568, 390 × 844, landscape 844 × 390 and desktop that nothing overflows.

## 8. Later (not in this pass)
- HUD: same fonts, warm `--glass` panels, rounded pills; it must stay readable over every biome (snow, sand, sunset). Needs its own mock-up over real screenshots.
- Sounds for UI (soft click, paper rustle when the scorecard opens): ask the PM for a sound task.
- A menu backdrop picture from the artist.

— Agent: ui-designer
