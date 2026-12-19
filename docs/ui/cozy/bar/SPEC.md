# Power bar (HUD9), impact ball (HUD10) and Juice (J1, J2 + PM ideas): spec (draft 1)

Mock-up: [`index.html`](index.html). Open it on a phone: <https://raw.githack.com/ipb0mb3r/golfgame/ui/cozy-bar/docs/ui/cozy/bar/index.html>
- It is drawn over **real frames of main** (878d917): Meadow mdw-01 and Snow alp-01, at **320 × 568** and **844 × 390**, in **Paper** and **Glass**, at four moments (aim, the marker going up, the marker coming back, a putt).
- **Before** = the real screenshot. **After** = the same frame with only the meter and the impact ball hidden, and the new part drawn in their place from the captured values. `tools/capture.mjs` remakes the frames.
- **▶ Play a swing** runs the marker up to 85 %, back, and stops on the perfect spot (with the J9 sparkle).
- **Looks only:** the swing timing, the meter's maths (`meterPct`, the sweet zone width, the cap) and the score are unchanged.

## 1. Owner's picks
| # | Question | Pick | Date |
|---|---|---|---|
| 1 | Power bar | ⏳ A Slim + target strip ⭐ / B Ruler with % / C Two lanes | |
| 2 | Impact ball | ⏳ A Dimpled ball ⭐ / B Target / C Spin preview | |
| 3 | J1 PERFECT | ⏳ a Letters pop + float ⭐ / b Arch + glow | |
| 4 | J2 plonk! | ⏳ yes / change | |
| 5 | PM ideas sketched (J7 confetti, J9 bar sparkle) | ⏳ | |

## 2. Power bar (HUD9)
Owner's brief (2026-12-19): parts of the bar are too thick (the big white pill marker); the accuracy part should be clearer, with a line on the perfect spot; a small section under the accuracy check, so the marker doesn't hide it on its way back. The ideas come from two commercial golf games the owner showed (ideas only, nothing copied): a long thin bar, small ticks at 25 / 50 / 75 %, the marker as a thin bright line, the accuracy target as a small strip under the bar with a triangle on the perfect spot, maybe % labels.

Every option keeps the panel **frame** (Paper or Glass), the dark track, the yellow → orange fill, the cap stripes, the ⚑ pin tick and the labels, all inside the frame. New tokens: `--bar-target #7fd89a` (target strip), `--bar-perfect #fff4c2` (perfect line), `--bar-mark #fff` (marker), `--bar-tick rgba(255,250,240,.45)`. `P` = the perfect spot = the middle of the sweet zone (power 0).

| | A Slim + target strip ⭐ | B Ruler with % | C Two lanes |
|---|---|---|---|
| Track | **12 px** (was 26), pill | **9 px** | power lane 12 px, in **4 segments** (3 px gaps at 25 / 50 / 75 %) |
| Sweet zone on the track | soft mint wash (`rgba(127,216,154,.32)`) + a 2 px `--bar-perfect` line at P | only the 2 px perfect line | none (moved to its own lane) |
| Accuracy target | a **5 px mint strip under the track** (sweet-zone width), 3 px below it, with a **6 px sun ▲** under it pointing at P | a **▼ sun triangle above** the track at P + a 4 px mint strip under it | a separate **7 px accuracy lane** under the power lane (from 0 to just past the sweet zone): `--hud-acc` with the mint window and a white line at P |
| Marker | a **3 px bright line**, 4 px above and below the track, 1 px dark outline + soft glow | a 3 px line with a 9 px round head on top | a 3 px line crossing both lanes |
| Ticks | 2 × 4 px notches at 25 / 50 / 75 % (bottom edge, inside) | a ruler under the track: a mark every 10 %, longer at 25 / 50 / 75 / 100, with **% labels** (9 px / 800) and a 0 | the segment gaps |
| Set power (on the way back) | a 2 px sun line through the track | same | same |
| Frame height at 390 px | ≈ 47 px (was 53) | ≈ 52 px | ≈ 46 px |

- Putt: no accuracy parts (strip, ▲, lanes hidden). The left label says "Putt". The ⚑ tick stays.
- The marker is never the only cue: the target strip / triangle stays visible while the marker passes over it, which was the owner's point.
- Landscape and 320 px use the same sizes (the track is already thin; drop the H1 rule that made it 22 px).
- Contrast: the white marker on the track is 13.6:1, on the fill ≥ 3:1 with its dark outline. The mint strip on the paper frame and on the glass frame is ≥ 3:1 as a graphic (it also has a 1 px dark ring).

## 3. Impact ball (HUD10)
Where you set the curve / spin (BC5). The size stays 64 px with the 44 px tap rules; the caption pill stays above it, right-aligned (it never reaches 🔍 at 320 px). Drag / tap / double tap work as today.

| | A Dimpled ball ⭐ | B Target | C Spin preview |
|---|---|---|---|
| Ball | an SVG golf ball: cream radial shade, **dimples** (small dots, stronger near the middle), a soft white shine top-left, a thin warm rim | the same ball, 48 px, on a 70 px **paper disc with rings** (`--p-ring`, `--p-ring2`) | the ball (58 px) |
| Guides | dashed cross lines + a small centre ring (`rgba(59,58,51,.22–.3)`) | same | same |
| Dot | 13 px `--clay` dot, 2 px white ring, small shadow | a **sun** dot at the end of a short clay line from the centre (how far off-centre) | clay dot |
| Extra | 3 px panel ring (`--p-map`) + panel shadow | the disc is a panel (Paper / Glass) | a **curved sun arrow** round the ball showing the curve (from the caption: curves ◀ / ▶), and a small `--sky-ink` ▲ / ▼ for high / low |

HUD8 (568 × 320, the ball over the minimap corner) is fixed in the same pass: C is 92 px wide with its arrow, so at 568 × 320 it uses A's footprint (no arrow).

## 4. Juice
Looks only. Each effect has a **Reduce motion** version (`src/core/reduceMotion.js`, `html[data-motion="reduce"]`): no movement, it just fades in (150 ms), stays, and fades out. Each effect is drawn in the DOM above the canvas (no 3D cost) unless noted.

- **J1 PERFECT (owner)**, on a "Perfect!" shot (the same rule as the rainbow trail). It replaces the "Perfect!" stamp.
  - **a ⭐ Letters pop + float:** "PERFECT" in Fredoka 600, 46 px at 320 / 58 px wider, letters in the rainbow trail's run (hues 18 / 42 / 95 / 160 / 200 / 265 / 320, `hsl(h, 85%, 58%)`), a 5 px cream outline (`-webkit-text-stroke` + `paint-order: stroke fill`) and a soft shadow. Each letter pops (y +16 → 0, scale .3 → 1, tilt ±6°, 520 ms overshoot, 55 ms apart). Then the word floats up 46 px and fades (1.5 s, from 650 ms). Eight ✦ sparkles burst out.
  - **b Arch + glow:** the letters sit on a gentle arch with a warm radial glow behind. The word swells in (scale .5 → 1.08 → 1) and drifts up.
  - Position: 29 % from the top (in the sky, above the aim label), centred.
- **J2 plonk! (owner):** when the ball drops, a comic bubble "plonk!" (Fredoka 24, ink on `#fffdf6`, 2.5 px ink outline, a hard 3 px offset shadow, a tail pointing down at the cup, tilted −8°) pops up just above-right of the cup's screen point (scale 0 → 1.12 → 1 with a small wobble). Four little motion lines flick out from the cup. It floats up 10 px and fades by 1.7 s. The game knows the cup's screen point from the camera (project `HOLE`).
- **J7 confetti (PM):** 36 paper bits (forest, sun, clay, sky, cream, pink; 8 × 12 px) fall from the top over ~2 s behind the birdie / eagle stamp. None with Reduce motion. 60 on an eagle / hole in one.
- **J9 bar sparkle (PM, with HUD9):** a third click in the sweet zone flashes the target strip (brightness 1.6 + a mint glow, 500 ms) and sends 6 ✦ sparkles up from the perfect spot. At 100 % power the frame gets a 4 px sun ring pulse (420 ms). Reduce motion: only the flash.
- Not sketched yet: J3 landing puff, J4 water splash, J5 stamp squash, J6 screen shake, J8 glowing putt line, J10 number pops (next round, with the artist for J3 / J4).

## 5. Dev tasks (after the owner's picks)
- **HUD9a (S)** The picked bar: track, marker, ticks / ruler, target strip / ▲ / lanes, set-power line. `src/game/hud.js` places them with the existing `meterPct`. Remove the 22 px landscape override. Tests: the target and the ▲ sit on the sweet zone at every lie (`sweetScale`); the putt hides them; 320 × 568, 568 × 320, 390 × 844, 844 × 390.
- **HUD10a (S)** The picked impact ball as an inline SVG (no image file), Paper + Glass, same input code. With HUD8.
- **J1a (S)** PERFECT word (DOM, CSS keyframes) on the rainbow-trail rule, replacing the stamp. Reduce motion version.
- **J2a (S)** plonk! bubble at the cup's screen point when the ball drops. Reduce motion version.
- **J9a (XS)** Sparkle / pulse on the bar (with HUD9a).
- **J7a (XS)** Confetti behind the birdie-or-better stamp (off with Reduce motion and on the lowest quality rung).
Coordinate with HUD6 (drops `HUD.accFrame`: the old frame lines are gone in every option anyway), HUD7 (the pause menu Settings button) and HUD8 (the 568 × 320 ball overlap; HUD10a's size rules above).

— Agent: ui-designer
