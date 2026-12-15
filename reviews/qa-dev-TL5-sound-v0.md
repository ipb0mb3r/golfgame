# QA report: dev/TL5-sound-v0 (PR #237)

- SHA: 12ebca599c5d859b7485806ba16de63df30cde26
- Environment: headless Chromium (Playwright, swiftshader), phone portrait 390x844 (touch) for all browser checks; local http.server; Node 22. A wrapped AudioContext logged which buffer played and at what gain.
- Level: LIGHT. Time: about 55 min (over the 40 min budget; the first meter-timing scripts were slow to get right).
- Real listening on a phone is the owner's job: NOT TESTED by QA.

| # | Item | Result |
|---|---|---|
| 1 | `FULL=1 node --test` 1069/1069; baseline check 19/19; session-check ok; menu-check 556/556 | PASS |
| 2 | Before first tap: 0 sound requests, 0 AudioContext, `audio()` backend false. Request count 152 vs main 149 (+3 modules). After one tap: 1 context, 7 files fetched once each (.ogg in Chromium), state running, no console errors | PASS |
| 3 | Sound map (below) | PASS (see gaps) |
| 4 | Settings Off/Low/Medium/High; saved choice; `?sound=0` | PASS |
| 5 | No leaks | PASS |
| 6 | Sameness mdw-01 / mdw-09, seed 7, 2 testHit shots each: identical rest positions to main (0.243,-180.011 / -9.728,-277.391; 24.757,-203.659 / -0.549,-318.194) | PASS |
| 7 | Tab hidden -> context suspended, visible -> running (emulated visibilitychange) | PASS |
| - | Sound on a real phone / by ear, iPhone .mp3 path | NOT TESTED |

## Details
- 3: testHit on mdw-01: perfect (acc 0) -> hit-perfect@0.7, then land-grass@0.63, bounces land-grass@0.245; acc 0.05 -> hit-good@0.7, land-grass@0.63, bounce 0.245 (quieter). Water (`h1-pond-carry`, weak shot): hit then splash@0.63, no landing sound. Putt: hit-good@0.315 (quieter than 0.7). Holing out (2 m putt): hit-good@0.315 then cup@0.7. An out-of-bounds shot (real Space x3, power 0.92, mistimed): hit only, no land sound, as designed. A real Space x3 shot played exactly one hit sound at gain 0.7.
- Gaps: I did not get a landing in sand (a 0.1 power shot from the `h1-bunker` lie landed on the green, so land-sand was not heard); the sand rule is covered by the unit tests only. HUD "Perfect!" text vs hit-perfect was checked through testHit acc only, not read off the HUD. Clicking a menu button: the first menu tap starts the context and loads the files (expected); click-sound playback itself was not logged.
- 4: levels measured: Low 0.35 / Medium 0.7 / High 1.0 (hit gain). Off (saved) fresh load: no context, 0 sound requests. `?sound=0`: no context, 0 requests, tapping and Space change nothing. Saved setting `sound` survives a new page load.
- 5: `?set=meadows`: events listener count 1 on hole 1, 1 on hole 2 (after `loadHole`), `audio().attached` false after quit; one context for the whole visit; one hit sound per shot (no doubling).

## Bugs
None found.

## Notes for the game designer
1. The hit sound is at the same loudness for perfect and good (0.7); the only difference is the recording itself. If you want timing to feel rewarded, that is a tuning choice.
2. A normal drive plays the landing at 0.63 and then two bounce taps at 0.245: a quiet "thud, tick, tick". Use `?tune=SOUND_BOUNCE:0` to compare.
3. Putts are about 45% as loud as full shots (0.315 vs 0.7); the cup sound is full loudness, so holing out is the loudest putt moment.
4. Missed or OB shots are almost silent after the hit (no landing sound), which may feel flat; lip-outs are silent too.
5. Nothing plays until the first tap or key, so a player who only watches the flyover hears nothing until they tap Tee off.

## Verdict: READY TO MERGE
No failures; the owner must still listen on a phone (volume, iPhone mp3 path).

— Agent: qa
