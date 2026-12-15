# Pocket Links

An original, simple 3D arcade golf game that runs in the browser, with a three-click swing. Built with [Three.js](https://threejs.org/) and plain JavaScript modules: no build step and nothing to install. Made to play on a phone as well as on a computer.

## Play

**https://ipb0mb3r.github.io/golfgame/** opens on the main menu:

- **Play**
  - **Solo**: pick a course and play it as a round, with a scorecard and your personal best.
  - **vs AI**: the same, against five rivals (Easy / Normal / Hard), with a leaderboard.
  - **Practice**: one hole, or a test spot.
- **How to Play**: the swing, the wind and the keys.
- **Settings** (saved on your device): debug overlay, graphics (Auto / High / Medium / Low: Auto lowers far-away detail by itself on a hole that would be too heavy for a phone), putt grid, flight camera (Varied / Classic), hole flyover (On / Off), sound (Off / Low / Medium / High, default Medium; `?sound=0` turns it off for a visit).
- While you play, the **II** button (or Esc) pauses: Resume, Restart hole, Quit to menu.

### Courses

| Course | Holes | Link | What it is |
| --- | --- | --- | --- |
| **Buttercup Meadows** | 18, par 72 | [`?set=meadows`](https://ipb0mb3r.github.io/golfgame/?set=meadows) | The first real course: sunny meadows, ponds, windmills, fences and cows |
| Mountain 9 | 9, par 36 | [`?set=mountain9`](https://ipb0mb3r.github.io/golfgame/?set=mountain9) | Prototype course used to test the level-design workflow |
| Prototype 3 | 3 | [`?set=prototype3`](https://ipb0mb3r.github.io/golfgame/?set=prototype3) | The first three test holes (pl-01 to pl-03) |

Compare the graphics levels with `&quality=0` … `3` (0 = full detail). One hole straight away: `?hole=mdw-01` … `mdw-09`, `mtn-01` … `mtn-09`, `pl-01` … `pl-03`. Add `&seed=42` to replay the same wind every time. Old links to `hole2.html` still work (they forward to `?hole=pl-02`).

## How to play

| Action | Keyboard | Mouse / touch |
| --- | --- | --- |
| Aim | ◀ ▶ arrow keys (or A / D); Shift + A / D for fine aim | Hold the ◀ ▶ buttons |
| Change club | ▲ ▼ arrow keys (or W / S) | ‹ › buttons |
| Swing | Space (three presses; two on the green) | Click / tap the course or the SWING button |
| Ball control (where you hit the ball) | Shift + arrow keys | Tap or drag on the ball icon (bottom right); double tap = centre |
| Look at the landing spot / read the green | | 🔍 Landing / 👁 Read buttons |
| Slope grid | H | ▦ Slopes button |
| Skip the ball's flight | Space or Enter | ⏩ Skip |
| Pause | Esc | II button |
| Debug overlay | ` (backtick) | Settings → Debug overlay, or `?debug=1` |

**The three-click swing**

1. The first click starts the meter.
2. The second click sets **power**. The bar is in quarters (25 / 50 / 75 / 100 %), and the aim line shows where each quarter lands, with a marker where full power lands.
3. The marker keeps going to the end of the bar (your power stays marked), then comes back. The third click sets **accuracy**: stop it on the green line for a straight shot. Too early curves the ball left (hook), too late curves it right (slice).

**Putts take two clicks** (start, power) and always go straight along your aim: the slope does the breaking, so read it with 👁 Read or the ▦ slope grid.

**Ball control:** before a full shot, move the red dot on the ball icon to hit the ball higher or lower, or to curve it. A caption above the icon says what the dot does, and it goes back to the centre after every shot.

**Good to know**
- **Missed a click?** If the meter reaches the top, a quick click still gives full power ("MAX!"). After that the meter turns red ("NO POWER"): a click then is only a mini shot, and no click cancels the swing without costing a stroke. Forgetting the third click is a big slice ("Shanked!").
- **Wind** (top right) pushes the ball while it flies.
- **Lies:** rough, deep rough and bunkers cap your power (the grey part of the meter is out of reach) and narrow the timing zone. The Lie line says so, e.g. "Rough · max 85% · harder timing".
- **Penalties:** water and out of bounds cost a penalty stroke.
- **Stroke limit:** a hole stops at **10 strokes** ("picked up") and counts 10.

## Designer test links (no keyboard needed)

**Scenarios** start the ball at a named spot with a fixed wind, so you can replay one situation on a phone ("Play again" brings you back to it). Every Meadows and Mountain hole has a few, also listed in the **Practice** menu. The spots are data in `src/holes/scenarios.js`. A few examples:

| Link | Where you start |
| --- | --- |
| [`?scenario=mdw9-layup`](https://ipb0mb3r.github.io/golfgame/?scenario=mdw9-layup) | Meadows 9, the lay-up short of the lake |
| [`?scenario=mdw5-carry-the-pond`](https://ipb0mb3r.github.io/golfgame/?scenario=mdw5-carry-the-pond) | Meadows 5, carry the pond |
| [`?scenario=mdw2-downhill-putt`](https://ipb0mb3r.github.io/golfgame/?scenario=mdw2-downhill-putt) | Meadows 2, a downhill putt |
| [`?scenario=mtn4-go-for-it`](https://ipb0mb3r.github.io/golfgame/?scenario=mtn4-go-for-it) | Mountain 4, go for the green in two? |
| [`?scenario=h1-bunker`](https://ipb0mb3r.github.io/golfgame/?scenario=h1-bunker) | Prototype hole 1, greenside bunker |
| [`?scenario=h3-rock-bounce`](https://ipb0mb3r.github.io/golfgame/?scenario=h3-rock-bounce) | Prototype hole 3, a shot at the rock: watch it bounce |

**Tune links** change a feel setting for that visit only, e.g. [`?tune=SWEET:0.08`](https://ipb0mb3r.github.io/golfgame/?tune=SWEET:0.08) (a wider perfect zone). A pink **TUNED** badge above the meter shows a tuned game is running. Only the names listed in `TUNABLES` (`src/core/config/tunables.js`) work, numbers only, each clamped to a safe range. That includes the lie values `<surface>.maxPower` / `<surface>.sweetScale`, e.g. [`?scenario=h1-bunker&tune=sand.sweetScale:0.6`](https://ipb0mb3r.github.io/golfgame/?scenario=h1-bunker&tune=sand.sweetScale:0.6). Scenarios and tunes combine.

**Course sketch tool:** https://ipb0mb3r.github.io/golfgame/tools/sketch/ lets you draw a hole (fairway, green, bunkers, water, trees, props, slopes), check club reach, trace a background picture and open any existing hole. It exports a JSON file the course designer builds from (format: `docs/course/SKETCH_FORMAT.md`).

## Run it on your own computer

The game is made of JavaScript modules, and browsers only load those from a web server (opening `index.html` straight from the folder will not work). Any small local server is fine. With Python:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 (the menu) or http://localhost:8000/?hole=mdw-01 (straight to a hole). No internet connection is needed: Three.js is included in the repo (`vendor/three-0.187.0/`).

If the game can't start (an old browser, WebGL switched off, opened from the folder instead of a server), the intro card says why in plain words.

## Run the tests

You need [Node.js](https://nodejs.org/) 20 or newer. Nothing to install.

```bash
node --test
```

The **fast run** (about 40 s) checks the heaviest per-hole tests on a sample of holes only.

```bash
FULL=1 node --test
```

The **full run** (about 2–3 min, 900 tests) is the one to run before a pull request.

Both replay the recorded baseline shots: `tests/fixtures/baseline.json` (from the old pages, within 0.5 m) and `tests/fixtures/baseline-v2.json` (from the current engine, within 0.01 m). The rules for changing them are in `AGENTS.md` (rules 8–9).

Developer tools in a real (headless) browser need [Playwright](https://playwright.dev/):

| Tool | What it does |
| --- | --- |
| `node tools/baseline.mjs check` | Re-checks the baseline shots in the browser |
| `node tools/session-check.mjs` | Loads and unloads holes to check nothing is left behind |
| `node tools/menu-check.mjs` | Clicks through every menu path (slow: 15–25 min) |
| `node tools/perf-check.mjs` | Draw calls and triangles per hole against the phone budget |
| `node tools/hole-study.mjs` | A "good, not perfect" robot player on every real hole: average vs par, birdies, penalties, suggested difficulty (plain Node) |
| `node tools/rival-study.mjs` | The AI rivals' expected 18-hole totals at Easy / Normal / Hard (plain Node) |

## How the code is organised

```
index.html            the only page: HUD, cards; loads src/game/main.js
src/core/             the game rules in plain JavaScript (no Three.js, no page code), tested with node --test
  config.js           every tunable number; one import point for the files in config/ (physics, swing, camera, UI, art, …)
  clubs.js, surfaces.js   club table; SURFACE_REGISTRY = how each surface plays and looks
  swing.js, ball.js, play.js, round.js   the meter, the ball's flight / bounce / roll, one hole's rules, a round
  …                   views, rivals, menus, biome sets, trees, ground, water, props (DESIGN.md §9 lists every file)
src/holes/            hole data, one folder per course
  kit/                the shared course builder (terrain, forest, pieces) every course uses
  meadows/, mountain/, prototype/, dev/   the holes + an index.js per course
  sets.js, scenarios.js   the course list / rounds, and the test spots
src/biomes/           biome sets: the colours and pieces of each place (meadow-day, alpine-day, island-day, …)
src/game/             Three.js and the page: scene, camera, HUD, input; session.js = one hole, loaded and unloaded
vendor/three-0.187.0/ Three.js itself and its loader add-ons (unmodified, MIT license)
assets/               model files the game loads (CREDITS.md lists each one)
tests/                node --test files and the baseline shots
tools/                browser check tools, the course sketch tool (tools/sketch/)
docs/                 DESIGN.md (how the game must behave: the source of truth), TASKS.md, the art and course guides
```

**Adding a hole** means adding a file to its course folder (e.g. `src/holes/meadows/`) and one line in that folder's `index.js`. A new course is a new folder plus one entry in `COURSES` in `src/holes/sets.js`. The engine itself is never copied. See `docs/course/HANDBOOK.md` for the course designer's guide and `docs/DESIGN.md` for the full plan.

## How this project is made

The owner designs the game and approves every change. A team of Claude agents builds it: a dev writes the code, QA plays every change, reviewers check it at review gates, and a course designer, an artist and a UI designer work with the owner. `AGENTS.md` is the starting point for anyone working on the code.
