# Asset credits

Every file under `assets/` is listed here with where it comes from and its licence (`reviews/art-tech-lead.md`, DESIGN §8b).

| File | Made by | Licence | Notes |
|---|---|---|---|
| `assets/models/test-cube.glb` | Pocket Links, generated in code by `tools/make-test-glb.mjs` (AP2) | Same as the repository | A copy of `tests/fixtures/models/cube.glb` (a 1 m cube, 12 triangles). AP3's proof model piece (library `testCubeMarkers`, dev-only set `test-models`); not real art. |

## Sounds (SND0, SND1, `assets/sounds/`)

All **CC0 1.0** (public domain, no credit needed; credited anyway), from OpenGameArt (author = the uploader; Kenney's packs from Kenney's own OpenGameArt uploads). Each id has `.ogg` and `.mp3` (iPhone fallback), mono. Short sounds: 32 kHz, trimmed, short fade out, loudness-matched, peak at most -1 dBFS. Background loops (`amb-*`): 22.05 kHz, 20 s, seamless (the last 2 s cross-faded over the start), stored quiet (about -30 dB RMS). Made with ffmpeg + a small numpy script. Used by the game (`src/game/audio.js`, the rules in `src/core/config/audio.js`) and by `tools/sound-compare/` (its "Now" column).

SND1 (owner's picks by ear on `tools/sound-compare/`, 2026-12-21): the files below marked SND1 replace set A's file of the same id or are new. `land-grass` and `click` are still set A (SND0).

| File (`.ogg` + `.mp3`) | Made from | Source URL | Author | Licence |
|---|---|---|---|---|
| `hit-good` (SND1, pick b) | `thwack-06.wav` | https://opengameart.org/content/thwack-sounds | antumdeluge | CC0 1.0 |
| `hit-perfect` (SND1, pick b) | `thwack-04.wav` | https://opengameart.org/content/thwack-sounds | antumdeluge | CC0 1.0 |
| `putt-tap` (SND1, pick c) | Kenney `chip-lay-3.ogg` | https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips | Kenney | CC0 1.0 |
| `swing` (SND1, pick b) | `sfx100v2_air_03.ogg` | https://opengameart.org/content/100-cc0-sfx-2 | rubberduck | CC0 1.0 |
| `land-grass` (SND0) | `hit_01.ogg`, low-passed | https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |
| `land-sand` (SND1, pick c) | `sfx100v2_footstep_02.ogg` | https://opengameart.org/content/100-cc0-sfx-2 | rubberduck | CC0 1.0 |
| `cup` (SND1, pick c) | `clink1_0.wav` + `plop_02.ogg` | https://opengameart.org/content/metal-impact-sounds and https://opengameart.org/content/100-cc0-sfx | bmaczero, rubberduck | CC0 1.0 |
| `splash` (SND1, pick b) | `splash_04.ogg` | https://opengameart.org/content/40-cc0-water-splash-slime-sfx | rubberduck | CC0 1.0 |
| `click` (SND0) | `switch_01.ogg`, first 0.12 s | https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 1.0 |
| `amb-meadow` (SND1, pick c) | `birds-isaiah658_0.ogg`, 22 s | https://opengameart.org/content/ambient-bird-sounds | isaiah658 | CC0 1.0 |
| `amb-alpine` (SND1, pick c) | `wind.ogg` + `birds-isaiah658_0.ogg` (high-passed, faint) | https://opengameart.org/content/icy-heights and https://opengameart.org/content/ambient-bird-sounds | écrivain, isaiah658 | CC0 1.0 |
| `amb-water` (SND1, pick a) | `park_ambience_river.wav`, first 22 s | https://opengameart.org/content/park-ambiences | thimras | CC0 1.0 |

Total 24 files, about 660 KB (the 3 loops are about 540 KB; they are fetched only when a hole needs them, after the first tap).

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
