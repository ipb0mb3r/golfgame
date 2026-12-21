# QA: dev/SND1-sounds (PR #293), LIGHT

SHA 02a8566. Headless Chromium (Playwright 1.63), phone portrait 390x664, AudioContext / BufferSource wrapped in an init script to log start / stop / loop / gains. About 20 min. Headless cannot hear, so this checks the audio graph, not how it sounds.

| # | Check | Result |
|---|---|---|
| 1a | No audio context or fetch before first tap; loops start after it | PASS (backend false before tap, loops live after) |
| 1b | mdw-01 meadow only; mdw-05 meadow + water; alp-01 alpine + water (creek) | PASS (alp-01 has water too: the creek, as PR says for creek holes) |
| 1c | ~1 s fade in | PASS (gain 0 -> 0.527 at ~1.4 s sample, 0.80 / 0.40 at 2.9 s; targets SOUND_AMBIENCE 0.8, water 0.4) |
| 1d | loop=true, loopStart/End set | PASS (0.00-20.00 on all three) |
| 1e | Next hole: no doubled loops (mdw-01 -> mdw-05 -> alp-01 -> mdw-05 via loadHole) | PASS (1, 2, 2, 2 live loops; beds count matches) |
| 1f | Hole end stops loops | PASS (real hole-out: 0 live loops after holeEnd) |
| 1g | Quit to menu: zero loops | PASS (0 live, ambience [], attached false) |
| 1h | Pause silent, resume back | PASS (bus gain 0.000 while paused, 0.70 after resume) |
| 1i | Tab hidden suspends, visible resumes | PASS (suspended / running) |
| 1j | Settings Off / Low / Medium / High | PASS (Off: context suspended at once; Low bus 0.35, Medium 0.70, High 1.00) |
| 2a | Full shot: swing then hit-good | PASS (swing.ogg, hit-good.ogg, in that order) |
| 2b | hit-perfect | NOT TESTED in browser (real shot was not perfect; rule covered by dev's unit tests) |
| 2c | Putt: putt-tap, no swing; hole out: cup | PASS (putt-tap, cup; no swing) |
| 2d | Cancelled swing (Esc) and a meter that times out: no whoosh | PASS (no sounds) |
| 2e | Sand landing -> land-sand; water -> splash | NOT TESTED in browser (could not stage a shot into sand / water in budget; unit tests cover the rules) |
| 3 | 12 ids exist as .ogg and .mp3 and decode | PASS (all 24 decode; loops 20.00 s, shots 0.12-0.87 s) |
| 3b | CREDITS.md lists each with CC0 | PASS (12 rows, all CC0 1.0) |
| 3c | No 404s | PASS (none logged) |
| 4a | No console / page errors in the game | PASS (the only errors seen were from my own test wrapper of decodeAudioData, not the game) |
| 4b | Memory over 5+ cycles (mdw-05 <-> alp-01, 12 loads) | PASS (heap 29.6 MB base, 108.9 after first cycle, then 80.6 / 81.1 / 81.2 / 81.7: flat; first jump is the hole load; 26 sources created in total, 2 live) |

## Bugs
None found.

Minor observation (not a bug): turning Sound Off suspends the context at once (silent), but the bus gain ramp freezes mid-way (0.585), so on switching back on the beds ease up from there over a moment. Harmless.

## Feel notes for the game designer
Not heard (headless). From the numbers: ambience sits at 0.8 x Medium 0.7 = about 0.56 with water at half that; the whoosh comes just before the hit as intended; a putt is only the tap, then the cup sound when it drops. The fade in is short enough that the loop is audible within about a second of the hole starting, but the first tap is needed first, so on a phone the opening hole is silent until the player taps once.

Verdict: READY TO MERGE (2b and 2e not covered in the browser; owner ears on the phone still decide loudness).

— Agent: qa
