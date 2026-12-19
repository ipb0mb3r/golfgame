# Cozy HUD: spec (draft 2: compact top, Paper + Glass as a setting)

Goal: the in-game HUD matches the cozy paper cards (QA #261 and #268: "the old dark HUD next to the new paper cards is a visible jump"). It uses the same fonts (Fredoka titles, Nunito text) and the same Meadow tokens as `docs/ui/cozy/SPEC.md`, stays readable over every biome, and never hides the ball or the aim line.

Mock-up: [`index.html`](index.html). Open it on a phone: <https://raw.githack.com/ipb0mb3r/golfgame/ui/cozy-hud/docs/ui/cozy/hud/index.html>
- **Before** is a real screenshot of main.
- **After** draws the new HUD in HTML over the **same frame with the HUD hidden**, using the HUD's real values from that moment (texts, meter positions, wind angle, minimap image).
- Switches: style A / B / C, top panel Full / Compact, portrait / landscape, 5 holes (Meadow mdw-01, Water mdw-05, Snow alp-01, Mountain mtn-07, Island = mdw-01 with `?biome=island-day`), and 4 moments (aim, swing meter, a "Perfect!" shot, a putt with the slope grid). Landscape has the meter and putt moments.
- The captures come from `shots/` (JPEG, made with a Playwright script on main 4e86dfa) and `shots/data.js` (the HUD values).

## 1. Owner's picks
| # | Question | Pick | Date |
|---|---|---|---|
| 1 | HUD style | ✅ **Both A Paper and B Warm glass, as a Settings switch, default Paper** (C dropped) | 2026-12-19 |
| 2 | Top panel | ✅ **Compact** | 2026-12-19 |

## 2. Styles and tokens
Every HUD part uses one set of **panel tokens**, so a style is just a block of values: `body[data-hud="paper"]` (default) or `body[data-hud="glass"]`, picked by the new **HUD style** setting (§3.1).

| Token | A Paper ⭐ | B Warm glass |
|---|---|---|
| `--p-bg` panel | `rgba(251,246,234,.94)` (`--paper`) | `rgba(46,38,27,.80)` + `backdrop-filter: blur(6px)` |
| `--p-ink` text | `--ink #3b3a33` | `#fff6e4` |
| `--p-soft` labels | `--ink-soft #6f6858` | `#e0d3ba` |
| `--p-title` | `--forest #2f6b4f` | `#f6c75a` |
| `--p-edge` 1 px border | `rgba(230,217,184,.95)` | `rgba(255,240,210,.22)` |
| `--p-sh` shadow | `0 1px 2px rgba(60,45,15,.18), 0 4px 14px rgba(60,45,15,.22)` | `0 2px 10px rgba(20,14,5,.3)` |
| `--p-btn` button face | `--cream` | glass |
| `--p-press` button bottom edge (3–4 px) | `--paper-line` | `rgba(10,8,4,.45)` |
| `--p-on-bg` / `--p-on-ink` (a toggle that is on) | `--forest` / `--cream` | `#f0b23e` / `#2a2110` |

**C Mix** (A on top, B at the bottom) was tried and dropped.

The same in every style:
- **Meter:** `--hud-track #26302b`, `--hud-acc #3d4f63` (accuracy side), fill `#f6c453 → #e8743b`, sweet zone `rgba(127,216,154,.6)` with 2 px `#7fd89a` inside edges, marker a white 8 px pill with a 2 px dark ring.
- **SWING:** `--forest` with `--cream` text and the `--forest-deep` 4 px edge, like the menu's Play button.
- **Aim label:** a `--sun` pill (`#3a2a06` text) with a little pointer. Water or out of bounds `#7cc6ef`, tree warning `#f2a58c`, capped `#d9d4c7`.
- **Radii:** panels 16, pills and buttons `999px`, minimap 12.

### Contrast (WCAG AA ≥ 4.5:1 for text), panel over the worst ground
| Text | white / snow | sky | grass | sand |
|---|---|---|---|---|
| A ink | 10.6 | 10.3 | 9.9 | 10.5 |
| A soft labels | 5.1 | 5.0 | 4.8 | 5.1 |
| A title (forest) | 5.8 | 5.7 | 5.4 | 5.8 |
| B text | 7.3 | 8+ | 10+ | 7+ |
| B soft labels | 5.3 | 5.2+ | 7.5 | 5+ |
| B title (gold) | 4.9 | 4.8+ | 7.0 | 4.5+ |

B needs the `.80` glass: at `.72` its labels drop to 4.0 on snow.
Meter: the yellow fill on the dark track is 8.4:1, the white marker on the track 13.6:1, and the marker's dark ring keeps it clear on the orange fill.
A paper panel on snow has no edge contrast (1.0:1), so the 1 px `--p-edge` border and the warm shadow outline it. The text inside is always fine.

## 3. Element by element (phone portrait 390 px; landscape uses the same parts, tighter)
| Element | Today | New |
|---|---|---|
| **Info panel** (top left) | Dark green box, yellow caps title, white text | Panel radius 16, padding 9/13. Title "Hole 1 · Par 4" in Fredoka 16/600 `--p-title` (not caps). Rows Nunito 13 / 1.45: label `--p-soft`, value **800** `--p-ink`. Long values end with "…" instead of growing the panel. |
| **Compact top** (option) | – | One pill: "Hole 5 · Par 4  Stroke 1". Under it, small chips in a column: "355 yd (↑2) to pin" (bold), the lie ("Tee box · easier timing"), and on the green the slope ("Slope: breaks left"). Drops the "Aim:" row (the aim label on the course already says it). About 45 % less screen than the full panel. |
| **Pause** | Square dark button | Round 44 px button face, 3 px bottom edge, two rounded bars (SVG). Sits 8 px under the info panel (or the chips). |
| **Wind** (top right) | Dark box, blue arrow in a ring | A pill: a 34 px `--sky-soft` dial with a `--sky-ink` arrow (white outline), "WIND" in Fredoka 10 caps, "1 mph" Nunito 14/800. The arrow turns as today. |
| **Minimap** | 2 px white-ish border, radius 8 | 3 px `--p-bg` border, radius 12, `--p-sh` shadow. Same size and placement rules as today (S22). |
| **🔍 Landing / Read, ▦ Slopes** | Small dark buttons | Pills 36 px tall (44 px tap area kept), SVG icon (magnifier, grid) + label 13/800. On = `--p-on-bg` fill. 14 px gap between them (GB rule kept). |
| **Impact ball** | Grey ball, dark border | Same ball, 3 px `--p-bg` ring + shadow. |
| **⏩ Skip** | Dark button, yellow border | A pill like 🔍, same place. |
| **Hint line** | White text with a shadow, straight on the course | A small pill (`--hint` = panel colours), 13/700, centred above the meter. Readable on snow and sand. Hidden when empty. A warning (K4) uses `--clay-soft` with `--clay` text. |
| **Meter** | Dark bar, 2 px white border, labels on the course | A panel "frame" (4 px padding, radius 20) holding the 26 px track **and** the "◀ accuracy / power ▶" labels (11/800 `--p-soft`), so nothing is drawn straight on the grass. Section lines are soft rounded 2 px lines. Cap shade: warm diagonal stripes. Pin tick and ⚑ as today. Putt: the left label says "Putt". The accuracy frame lines (S22, `HUD.accFrame`) become the sweet zone's 2 px inside edges. |
| **Aim ◀ ▶** | Dark squares "◀ Aim" | Round 48 px buttons with curved-arrow icons, 4 px bottom edge. |
| **Club picker** | Dark box, ‹ › | Panel pill 52 px tall: ‹ › as 32 px round chips (`--paper-2`), the club name in Fredoka 17/600, "max 222 yd" 12/700 `--p-soft`, no wrapping. |
| **SWING** | Green box with a light border | Forest pill 52 px, Fredoka 19/600, 4 px `--forest-deep` edge, presses down 3 px (140 ms). |
| **Shot flashes** ("Perfect!", "Nice shot!", "Topped!", "Hook!"…) | Big white text with a dark shadow | A **stamp like the hole-end card**: a pill tilted −3°, Fredoka 34/600. Perfect = sun (`--sun-soft` / `--sun-deep`), good shots = forest (`--forest-soft` / `--forest`), mishits = clay (`--clay-soft` / `--clay`). Pops in (scale .6 → 1, 420 ms overshoot; a fade with reduce motion). Same spot (22 % from the top) and the same 2-line rule (X18). |
| **TUNED / BIOME dev badges** | Pink / green | Unchanged (dev only). |

Never hide the ball or the aim line: the HUD keeps today's footprint, and the bottom block is the same height or lower (the meter labels move inside the frame). The compact top frees about 50 px of sky on phones.

### 3.1 New setting: HUD style
- In **Settings → Camera & view** (after Flight camera): **HUD style**, a segmented control **Paper | Glass**, default **Paper**, saved with the other settings (`hudStyle: 'paper' | 'glass'`, a bad stored value falls back to Paper).
- Help text: "Paper: light cream panels like the cards. Glass: dark see-through panels."
- It applies at once, also from the pause menu's Settings (only the `data-hud` attribute changes, nothing reloads).

## 4. Dev tasks (proposed)
1. **HUD1 (M)** Panel tokens + restyle: info panel, pause, wind, minimap frame, 🔍 / ▦ / Skip pills, impact ball ring, hint pill, aim label colours. Both styles as token blocks (`data-hud="paper"` / `"glass"`); keep `#info`, `#side`, `#bottom` ids and every layout rule (H1, S22, X24, GB, M3).
2. **HUD2 (M)** Meter frame + controls: framed track with the labels inside, new fill / sweet / marker colours, round Aim buttons, club pill, SWING pill with the press. Re-check the 320 × 568 and short-landscape rules (M5, H1).
3. **HUD3 (S)** Shot flashes as stamps (colour by kind), with reduce motion.
4. **HUD4 (S)** Compact top panel + chips (owner pick).
5. **HUD5 (S)** The HUD style setting (§3.1) + tests: default Paper, saved and restored, bad value → Paper, switching changes `data-hud` at once.
Tests and QA: screenshots at 320 × 568, 390 × 844, 844 × 390, 568 × 320 and desktop on mdw-01, mdw-05, alp-01, mtn-07 and `?biome=island-day`. Nothing overlaps (the X18 / X24 checks), and the ball and aim line are not covered.

— Agent: ui-designer
