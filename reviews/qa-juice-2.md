# QA report: juice-2 (#289 J3/J4/J6, #288 J5/J10)

- SHAs: #289 `fb2708c7832dbbf7d2ad5a7f46d218564d1911da`, #288 `7519f5541c0283479145bfcef3e30f5f1c1fd4f9`
- Env: headless Chromium (Playwright, software WebGL, only 4-10 fps, so wall-clock timings are inflated), 390x844 / 320x568. Level LIGHT. The 35 min budget ran out: much is NOT TESTED.
- PM already ran FULL tests, baseline and menu-check (not re-run). No console / page errors in any run below.

## #289 (J3 / J4 / J6)
| Item | Result |
|---|---|
| Fairway landing puff (mdw-01) | PASS: puff at first land, again on a big bounce (13 m/s), none on the small bounce; draw calls 26-29 in flight, no spike |
| Bunker sand puff | PASS: first landing on `sand` (mdw1-bunker, ball placed at -40,-359, power 0.15) showed a puff that ended within ~1 s wall (about 0.6 s game time at this fps) |
| Puff with Reduce motion (sand) | PASS (puff shows and ends); the still / half-bits look NOT verified by eye |
| Putt makes no puff | NOT TESTED |
| Skip: no puff | INCONCLUSIVE: skip at 0.6 s wall, the shot had not landed yet |
| `?quality=3` no puffs | PASS: mdw-01 shot, 3 land/bounce events, bits never shown |
| Rough, rock, alp-01 colour | NOT TESTED |
| Water splash (ring, drops, 2 ripples), Reduce-motion ring, quality 3 | NOT TESTED: no water landing reached (pl-02 left went OB, mdw4 shot landed on the fairway) |
| J6 MAX! shake (real Space keydown) | NOT TESTED |
| Draw calls back to idle | PARTIAL: idle aim 28-37 after a puff vs 29-43 before; camera differs so not a clean comparison, no growth seen |
| Seeded testHit as on main | NOT TESTED beyond the PM's baseline 19/19 |
| `tools/session-check.mjs` | NOT TESTED: failed to start in the worktree (no Playwright module there), not a game result |

## #288 (J5 / J10)
| Item | Result |
|---|---|
| "+1" on an OB penalty, 390x844 | PASS: one `.jPlus` at the Stroke counter (left 174, top 15) |
| "+1" at 320x568 | PASS: at the counter (140, 15), inside the viewport |
| Reduce motion "+1" | PASS: `jPlus fade` with `jFade`, no rising |
| "+1" on water / pick-up / once if both | NOT TESTED |
| Stamp and dots squash (`?scenario=dev-tap-in`), no replay from See scorecard | NOT TESTED: tap-in powers 0.03-0.1 did not hole the putt, so no hole-end card was reached |
| "Round:" line tick (`?set=test9`), final total does not tick | NOT TESTED |
| Reduce motion: no squash | NOT TESTED |
| session-check | NOT TESTED |

## Bugs
None found in what I could run.

## Feel notes for the game designer
1. Puffs are short and quiet: a ground landing at about 40 m/s reads as a brief flick. I could not judge size on a real phone.
2. The small second bounce makes no puff; only the ~13 m/s bounce does, which feels right.
3. The "+1" sits on the Stroke counter at both phone sizes and does not clip at 320 wide.
4. Reduce motion "+1" is a plain fade as promised.

## Verdict
- #289: NOT READY by QA (water splash, shake, alp colour, Reduce-motion look untested). No defect found; the PM may accept the risk on the owner playtest.
- #288: NOT READY by QA (stamp / dot squash and the round-line tick untested). No defect found in the "+1" part.

— Agent: qa
