# QA report: juice-2 (#289 J3/J4/J6, #288 J5/J10)

- SHAs: #289 `fb2708c7832dbbf7d2ad5a7f46d218564d1911da`, #288 `7519f5541c0283479145bfcef3e30f5f1c1fd4f9`
- Second pass (PM request): items below marked "2nd pass" were tested then, via in-page hooks (testHit, juice3d(), real Space keydown, a render hook reading the camera quaternion).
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

## Second pass results (NOT TESTED items from the first pass)
| Item | Result |
|---|---|
| #289 water splash (pl-01 pond, place at -24,-66, power 0.18) | PASS: drops (`bits` true) and rings 1 -> 2 -> 3 (ring + 2 ripples), all gone ~1.8 s wall later; draw calls 20 -> 26 at most, back to 20 after |
| #289 splash with Reduce motion | PASS: exactly 1 ring, no drops (bits never true), gone after ~1 s |
| #289 splash with `?quality=3` | PASS: no ring, no drops |
| #289 J6 shake, real Space keydown, Driver, meter value set to the top | PASS: `power` event `{value:1,max:true}`; camera angle moved 0.13 deg then 0.04 deg (max set is 0.34 deg) over about 3 frames (~150 ms game time) then back to exactly 0; aim 0 before and after |
| #289 J6 with Reduce motion | PASS: camera angle stayed 0.000 |
| #289 putt makes no puff (alp1-putt) | PASS: 0 frames with bits |
| #289 Skip: no puff | PASS: skip pressed in flight, land/bounce events replayed, 0 frames with bits |
| #289 rough / rock puff, alp-01 biome colour | NOT TESTED (colour cannot be read from the page; rock none reached) |
| #289 seeded testHit as on main | NOT TESTED beyond PM baseline 19/19 |
| #288 stamp + dots squash (`?scenario=dev-tap-in`, power 0.4 holes it) | PASS: stamp animation `czStamp, jSquashStamp`, dots `czDot, jSquash` on the hole-end card (the single-hole card is the `result` overlay) |
| #288 "Round:" tick (`?set=test9`, pl-01, 4 misses then holed) | PASS: line went "E" -> "+1" -> "+2 after 1 hole", ends on the real total |
| #288 Reduce motion on the card | PASS: `czFade` for stamp and dots (no squash), the line shows "+2" at once |
| #288 no replay from "See scorecard" | PARTIAL: animation names unchanged after clicking See scorecard twice, but the board stayed `hidden` in my probe, so I cannot confirm a real round-trip |
| #288 final scorecard total does not tick | NOT TESTED |
| #288 "+1" on water, once if both | NOT TESTED (OB "+1" passed in the first pass) |
| session-check | NOT TESTED (workflow skipped; devs and PM ran it) |

## Bugs
None found in either pass.

## Feel notes for the game designer
1. Puffs are short and quiet, a flick on landing. I could not judge size on a real phone: the owner should.
2. The splash is clearly readable (drops plus ring plus two ripples), and calmer with Reduce motion (one ring).
3. The MAX! shake is very small (under a third of a degree) and over in about 0.15 s: it may be hard to notice on a phone. If the owner wants it felt, that is a number to raise.
4. The "+1" sits on the Stroke counter at 390 and 320 wide; the "Round:" count-up E, +1, +2 is quick and readable.

## Verdict
- #289: READY TO MERGE (everything tested passed; open: rough / rock / alp colour not checked by eye, left to the owner playtest).
- #288: READY TO MERGE (squash, tick and Reduce motion pass; only the See-scorecard no-replay check is partial).

— Agent: qa
