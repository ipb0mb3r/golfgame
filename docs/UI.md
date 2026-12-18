# UI: menus and cards

The look of the menus and cards follows the cozy UI spec, [`docs/ui/cozy/SPEC.md`](ui/cozy/SPEC.md) (owner's picks: font pair A, Meadow palette), with its mock-up [`docs/ui/cozy/index.html`](ui/cozy/index.html).

## Where things live (CZ1 + CZ2)
- **Tokens:** on `:root` in `index.html` (spec §3): colours (`--paper`, `--paper-2`, `--paper-line`, `--cream`, `--ink*`, `--forest*`, `--sun*`, `--clay*`, `--sky-soft` / `--sky-ink`, `--eagle-ink`, `--glass` reserved for the HUD), radii (`--r-sm/md/lg/pill`), warm shadows (`--sh-1/2/3`), easings and durations, `--grain` (inline SVG noise). Change a colour there, not in a rule.
- **Fonts:** `assets/fonts/` (Fredoka 500/600, Nunito 400/600/800, OFL licences next to them, credited in `assets/CREDITS.md`); `@font-face` with `font-display: swap` in `index.html`; `--font-head` (titles, buttons, section labels) and `--font-body` (text). Only Fredoka 600 and Nunito 600 are preloaded (`tests/fonts.test.js`).
- **Pieces:** `.card` (paper card), `.big` / `.big.alt` / `.big.danger` (pill buttons with the pressable edge), `.backBtn` (round Back with a chevron), `.item` (cream list item; `.item.mode` with a `.chip` icon on the Play menu, icons in `src/game/menus.js` `MODE_ICON`), `.tag` (pill), `.setGroup` + `.setRow` (Settings groups), `.switch` (knob drawn in CSS; menus.js still writes On / Off in it for screen readers and tools), `.seg` (segmented control), `.icon` (inline 24 × 24 stroke SVG).
- **Not yet:** the in-game HUD (spec §8), the paper scorecard and hole-end card layout (CZ3), transitions and Reduce motion (CZ4), vibration (CZ5).
