# QA report: dev/CZ4-transitions (PR #277)

- **SHA:** 5a446f78a177a6ad29a3e664227950415f7da5fd
- **Environment:** headless Chromium (Playwright), Linux, python http.server; 390x844 and 844x390 (touch off, keyboard + mouse clicks); `reducedMotion` emulated where noted
- **Level:** LIGHT (PM-requested list). **Time:** about 40 min
- Not re-run (PM already has them): `FULL=1 node --test` 1194 pass. I did re-run `baseline.mjs check`: 19/19 match.

## Results
| # | Item | Result |
|---|---|---|
| 1a | Full `node tools/menu-check.mjs` to the end | **FAIL (tool only)**: 645 of 647 checks pass, 2 BAD, both `settings saved` (QA-1, stale expectation in the tool, not a game bug). All 137 menu paths, quits, pause, rounds, vs AI passed. |
| 1b | `node tools/session-check.mjs` | PASS ("ok: 12 load/dispose cycles ...") |
| 1c | `node tools/baseline.mjs check` | PASS, 19/19 |
| 2 | Input never blocked | PASS (details below) |
| 3 | Each §5 transition | PASS (measured from computed styles, both viewports; one look at screenshots) |
| 4 | Reduce motion | PASS |
| 5 | Blur on rungs 0-1 only | PASS |
| 6 | No console errors | PASS (0 console errors / page errors in every run). Seeded mdw-01 compare vs main: NOT TESTED directly (my ball read-out did not move, inconclusive); covered by baseline 19/19 |

### 2. Input (390x844 and 844x390)
- Intro: Space, Space, Enter in a row: one tee-off, no stuck card, 0 ghosts left after ~0.3 s. (The 2nd/3rd key then act as swing keys, as before.)
- Pause: Esc, Esc, then 4x Esc: toggles exactly once per press, ghost count never above 2, focus lands on Resume when the card opens and on the body (game) when it closes. Pause button then Resume right away: works.
- Result card: "Play again" then Space immediately: one new attempt (strokes back to 1), no double.
- Hole-end: "Next hole" click + Space + Enter within 100 ms: advances to hole 2 only once (round index 1).
- See scorecard, Back right away, See scorecard + Esc: always lands on the summary card; focus on "See scorecard"; Back focus right.
- Menu Play / Back 6 times fast: ends on main, one section visible.
- Ghost copy (closing card) is `inert`, `aria-hidden`, closed shadow root, removed after ~240 ms. No tap caught by it.

### 3. Transitions (computed animation values)
- Card: `czCardIn 0.36 s` cubic-bezier(.2,.8,.2,1). Scrim: 240 ms fade, `blur(3px)` on rung 0-1.
- Menu forward `czFwd` 0.24 s, Back `czBack` 0.24 s (menu has no scrim).
- Summary: stamp `czStamp 0.42 s`, delay 0.16 s; dots `czDot 0.26 s`, delays 0.22 s, 0.325 s for dot 4 (35 ms steps), 9 dots.
- Back from "See scorecard": stamp and dots `animation: none` (no replay); the card itself rises again (fine).
- Layout looks right at 390x844 (screenshot `reviews/qa-screenshots/qa-cz4-summary-390.png`) and 844x390 (`qa-cz4-intro-844.png`).

### 4. Reduce motion
- Settings row default Off, `data-motion=full`; tap: On, `data-motion=reduce` at once, menu animation becomes `czFade 0.14 s`; saved (`reduceMotion:true`) and still On after reload; toggling off saves `false`.
- Stored `"yes"`, `1`, `null`, or garbage JSON: Off.
- Emulated `prefers-reduced-motion: reduce`: reduce at once, switch still shows Off, the "Your phone already asks..." line shows (hidden in all other runs). Menu forward, intro card, hole-end card, stamp and dots all `czFade 0.14 s`. HUD message animation none. Flag wiggle: `trail().wiggling` true normally, never true with reduce.

### 5. Blur
`?quality=0` and `1`: `data-blur=on`, `blur(3px)`. `2` and `3`: off, `none`.

## Bugs
| ID | Sev | Steps | Expected / actual |
|---|---|---|---|
| QA-1 | Low (tool) | `node tools/menu-check.mjs`, section 6 | The two `settings saved` checks (tools/menu-check.mjs lines 299 and 304) compare to a JSON without `reduceMotion`; the game now saves `"reduceMotion":false` at the end, so the tool exits 1. Expected: tool updated with the new key, exit 0. No game impact. Needs a one-line fix by the dev before merge so the tool is green again. |

## Feel notes for the game designer
1. The card rise (24 px + soft scale) is gentle and reads as polish; it never feels like waiting because the buttons work at once.
2. Close-drop is quick (180 ms); it feels clean, specially from pause to resume.
3. The stamp pop then dots one by one gives a nice little beat at hole end; Back from the scorecard correctly stays calm.
4. Menu slide right and left makes Back feel like "going back"; fine at 28 px.
5. Reduce motion fades are short and calm; with it On the flag is still and nothing pops.

## Verdict
**READY TO MERGE**, as soon as the one-line tool fix for QA-1 is added (menu-check expectation); the game itself has no defect found. If the PM accepts the tool fix as a follow-up, nothing in the game blocks the merge.

— Agent: qa
