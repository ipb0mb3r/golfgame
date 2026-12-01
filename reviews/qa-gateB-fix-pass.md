# QA: Gate B fix pass (PR #196)

- Branch `dev/gateB-fix-pass`, SHA 06a886c. Level: LIGHT + menu-check. Headless Chromium (Playwright, SwiftShader), static server on localhost. Main compared from `origin/main`.
- Touch tested with touch emulation (`page.touchscreen.tap`) at 320x568 (every spot: inside edge, 4-6 px outside, centre) and 390x844 (4-6 px outside the edge).

| # | Item | Result |
|---|---|---|
| 1 | G3 touch targets / no swing on a button tap | PASS (see notes) |
| 2 | G4 context loss message | PASS |
| 3 | G5 modulepreload / Loading label | PASS |
| 4 | G1 sketch XSS, oversize, `__proto__` / `constructor` | PASS |
| 5 | G9 dev sets only for `?biome=` | PASS |
| 6 | Regression: baseline, session-check, FULL tests, menu-check | PASS |

## 1. G3
- Visible buttons at 320 and 390: club ‹ ›, 🔍, ▦ Slopes, pause, ◀ ▶. No overlaps, no horizontal scroll. Pause is 44x44, aim buttons 39x44, club arrows 23x32 drawn (tap area grows to at least 44).
- Every tap (inside edge, 4-6 px outside the drawn edge, centre) stayed in `aim`: no swing click, no meter. Club ‹ › changed the club on all three spots, 🔍 opened the landing view, ▦ toggled the slopes, pause opened the pause menu.
- Note: a tap 4 px right of 🔍 hit ▦ Slopes (the two buttons are 6 px apart): it acted as a ▦ tap, not a swing. Fine, but two toggles sit close.
- ◀ ▶ aim: a quick tap does not change the aim (the aim moves while held, as designed). No swing either.
- A tap in the open course (top middle) starts the swing (`power`) at both sizes.
- NOT TESTED by touch: ⏩ Skip. It is hidden right after `testHit` (state `flight`), so I could not tap it. The `skipBtn` has `.hit44` in the markup and `tests/touch.test.js` passes.

## 2. G4
`WEBGL_lose_context.loseContext()`: "Graphics stopped, tap to reload" shows. `restoreContext()`: it hides, state is still `aim`, no page error.

## 3. G5 (one run each, localhost, 390x844)
| | PR | main |
|---|---|---|
| `/` requests | 104 | 112 |
| `/` to usable Tee off | 237 ms | 250 ms |
| `?hole=mdw-01` requests | 104 | 112 |
| `?hole=mdw-01` to usable Tee off | 4961 ms | 5687 ms |

No console errors, no 4xx / 5xx in the network log on any load. The preload links resolve. Tee off is reached on the first check as enabled "Tee off" (the "Loading…" state is too short on localhost to catch; the markup has it disabled). Localhost has no real network latency, so the time gain says little: the request count is the real change.

## 4. G1
- Sketch tool, a file whose hole name, `meta.name` and picture name are `<img src=x onerror=window.__pwned=1>`: loaded ("Loaded evil.json"), the name shows as literal text, no `<img>` created, `window.__pwned` undefined. Same after a reload (the autosave).
- A file with 100000 points in the land shape: "Loaded big.json (trimmed: land points: kept the first 4000 of 100000)", 411 ms, the page stays responsive, no errors.
- `?hole=__proto__`: "There is no hole "__proto__", so you're playing Hole 1." `?set=constructor`: "There is no course "constructor"…" `?hole=toString`: same notice. No errors.

## 5. G9
`?hole=mtn-07&biome=test-alpine-look`: biome applied (`__golf.biome` = test-alpine-look), `dev-index.js` fetched (115 requests). A normal `/` and `?hole=mtn-07`: `dev-index.js` not requested, no `test-*` file requested.

## 6. Regression
- `node tools/baseline.mjs check`: all 19 shots match (56 s).
- `node tools/session-check.mjs`: ok (2 m 12 s).
- `FULL=1 node --test`: 871 tests, 871 pass, 0 fail, 0 skipped, 2 m 29 s.
- `node tools/menu-check.mjs` (run alone): "All 445 checks passed", 88 menu paths, renderer memory back to 0 after every quit, 14 m 03 s.
- I did not run the fast `node --test` (the dev reports 71 s, over the ~60 s G2 target; known, listed in the PR).

## Bugs
None found.

## Feel notes for the game designer
- The bigger tap areas feel right: the club ‹ › arrows are now easy targets, and I got no mis-taps that started a swing, even 4-6 px outside a button.
- The only crowding is 🔍 Landing and ▦ Slopes side by side: a tap between them goes to one of them. Harmless, but it is where a thumb could pick the wrong toggle.
- No screenshots were saved (no bugs; the dev's `reviews/dev-screenshots/gateB-fix-pass/hud-320.png` shows the layout).

## Verdict: READY TO MERGE
G2 (test time 71 s fast) and G8 are left open by the dev, as stated in the PR. Not a QA blocker.

— Agent: qa
