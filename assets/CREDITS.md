# Asset credits

Every file under `assets/` is listed here with where it comes from and its licence (`reviews/art-tech-lead.md`, DESIGN §8b).

| File | Made by | Licence | Notes |
|---|---|---|---|
| `assets/models/test-cube.glb` | Pocket Links, generated in code by `tools/make-test-glb.mjs` (AP2) | Same as the repository | A copy of `tests/fixtures/models/cube.glb` (a 1 m cube, 12 triangles). AP3's proof model piece (library `testCubeMarkers`, dev-only set `test-models`); not real art. |

## Sounds (SND0, `assets/sounds/`)

All from OpenGameArt, author rubberduck, **CC0 1.0** (public domain, no credit needed; credited anyway). Each id has `.ogg` and `.mp3` (iPhone fallback), mono 32 kHz, trimmed / filtered / loudness-normalised with ffmpeg. Used by the game since TL5 (`src/game/audio.js`, the event → sound rules in `src/core/config/audio.js`), and by `tools/sound-compare/`.

| File (`.ogg` + `.mp3`) | Made from | Source URL | Author | Licence |
|---|---|---|---|---|
| `hit-good` | `bfh1_wood_hit_02.ogg`, high-passed | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx | rubberduck | CC0 1.0 |
| `hit-perfect` | same wood hit + `bell_01.ogg` (high-passed, quiet) from the 100 CC0 SFX pack | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx and https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |
| `land-grass` | `hit_01.ogg`, low-passed | https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |
| `land-sand` | `noise_01.ogg`, band-passed | https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |
| `cup` | `glass_02.ogg` (short, quiet tick) + `plop_01.ogg` | https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |
| `splash` | `splash_02.ogg` | https://opengameart.org/content/40-cc0-water-splash-slime-sfx | rubberduck | CC0 1.0 |
| `click` | `switch_01.ogg`, first 0.12 s | https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |

Total 14 files, 63 KB. Picked by name and level, not by ear: swap any that sounds wrong. kenney.nl answered 403, so no Kenney files.

## Fonts (CZ1, `assets/fonts/`)

The UI designer's font pair A (`docs/ui/cozy/SPEC.md` §2), self-hosted (no font service is called). From the Fontsource npm packages v5.3.1 (the same files as Google Fonts), latin subset only. **SIL Open Font License 1.1**: free to use, bundle and self-host; the licence files ship next to the fonts. Used by the menus and cards (`@font-face` in `index.html`, `font-display: swap`, so the game never waits for them).

| File | Font | Weight | Licence |
|---|---|---|---|
| `fredoka-latin-500-normal.woff2` | Fredoka (The Fredoka Project Authors) | 500 | OFL 1.1, `LICENSE-fredoka.txt` |
| `fredoka-latin-600-normal.woff2` | Fredoka | 600 (preloaded: logo, buttons, titles) | OFL 1.1, `LICENSE-fredoka.txt` |
| `nunito-latin-400-normal.woff2` | Nunito (The Nunito Project Authors) | 400 | OFL 1.1, `LICENSE-nunito.txt` |
| `nunito-latin-600-normal.woff2` | Nunito | 600 (preloaded: body text) | OFL 1.1, `LICENSE-nunito.txt` |
| `nunito-latin-800-normal.woff2` | Nunito | 800 | OFL 1.1, `LICENSE-nunito.txt` |
| `LICENSE-fredoka.txt`, `LICENSE-nunito.txt` | the licence texts | | |

Total 5 font files, 82 KB.
