# Gate B: tech lead review ("Could this be better?")

Main at a572e40 (after GB1–GB9, L1–L4, mdw-10…15). Read: AGENTS, docs/ (DESIGN §1, §3, §8b budget, §9, §11; TASKS; HOLE_GUIDELINES; GENRE_NOTES §6d), the 5 Gate B reviews, B-decisions, the QA reports for the fix pass, L2, L3 and L4, and the code. No code changed. One read-only study was run from a scratch script (below).

**Overall:** the shape is good. Rules in `src/core/` are pure and tested, a hole is data, a course is a folder, the hole session is disposable, and L2 / L3 / L4 landed with no shot moving (QA confirms it to the decimal). The weak spots now are (a) the docs no longer match the code after L3 / L4, (b) nothing in the game layer is ready yet for the golfer and sound, and (c) we test that *perfect* play makes par, while the pillar is about *good* play.

## Findings

**F1 (High, docs vs code) L4 changed behaviour but DESIGN was not updated.**
DESIGN has no word about the quality ladder: not the Graphics setting (Auto / High / Medium / Low), not `?quality=`, not `FPS_NET`, not `QUALITY_RUNGS`. The §9 module map lists neither `core/quality.js` nor `config/quality.js`, and AGENTS' dev links leave out `?quality=`. That breaks the "update DESIGN in the same PR" rule. The next agent who touches §8b or perf will not know that a rung exists.

**F2 (Med, docs vs code) Stale paths and counts after L3 and mdw-10…15.**
- AGENTS "Courses" and the DESIGN §9 map say `mdw-01..09`, but 15 holes exist.
- `HOLE_GUIDELINES.md` §5 and the course-designer prompt (`AGENT_PROMPTS.md` l.161) still say "`src/holes/<hole-id>.js` … the hole in the Mountain 9 set". The HANDBOOK is correct. A fresh course designer gets the folder rule wrong for Alpine / Island.

**F3 (High, architecture) Nothing is ready yet for the golfer and sound.**
- `session.js` handles ball events in one `onEvent` function (flash, camera). Meter clicks, the swing and the hole end are wired one by one.
- `play.swing()` launches the ball on the 3rd click, but a golfer needs the launch at the animation's contact frame (AP9a).
- Handedness is a global tunable (`TUNE.BC_LEFTY`), not a player property.

Today this is cheap to fix: one small listener list in the session (meter, swing, ball events, hole end) that the HUD, camera, audio and golfer all subscribe to, plus a "contact hold" between the swing result and `play.swing()`, plus a `player` object (handedness, golfer, ball skin; X61) passed from main → session → play. If audio and the golfer each get hand-wired into `session.js`, the 370-line file L2 just split grows back.

**F4 (Med, architecture) A course is a folder, but its data is not all in it yet.**
- `src/holes/scenarios.js` (28 KB, all courses) and the `PLAN` table in `tests/meadow.test.js` are still shared files that every course PR edits (scal S8, L3b).
- All hole modules are imported at page start (fine for 3–4 courses).

Move the scenarios and the par / length / difficulty plan into each course folder before Alpine and Island start, so two course designers never edit the same file. Lazy `import()` per course can wait until there are about 4 courses.

**F5 (Med, feel) The course tests prove that perfect play makes par. They don't check the pillar.**
`meadow.test.js` "the safe line makes par or better" plays every shot at accuracy 0, with the exact rest power (`pinPower`) and no wind. HOLE_GUIDELINES asks that "a normal player can reach par with good, not perfect, shots".

I scripted a "good, not perfect" player:
- timing uniform within ±0.06 (SWEET is 0.045);
- power ±4 % around the exact rest power;
- the default aim, wind on;
- 24 seeds per hole.

Results:
- **Meadows 1–15:** every hole within +0.33 / −0.63 of par (mdw-06 +0.33, mdw-13 −0.63, mdw-01 −0.42). The safe line ≈ par holds.
- **mtn-04:** +2.1, 2.4 penalties a round, 11 of 24 picked up.
- **mtn-09:** +3.8, 3.5 penalties a round, 16 of 24 picked up. From the fairway the default aim (green centre) crosses water and these holes have no `layups`. Even a perfect player who trusts the default aim on mtn-09 goes in the water every time (the blue warning does show it, so it isn't blind, but the default is a trap).

Caveat: the bot knows the exact distance. Real players don't (there is no ⚑ on full shots), so real scores sit higher, and reading distance is where the game's difficulty really lives.

**F6 (Med, feel) The `difficulty` labels don't match how the holes play.**
In the study, mdw-13 (d2) plays easiest of the course and mdw-06 (d2) hardest. mdw-01 (d1) gives a birdie 11 of 24 times, mdw-02 (d1) once. The rivals score from `difficulty`, so a wrong label makes the AI's scores feel arbitrary. A study tool (task TL2) can suggest the label from data.

**F7 (Low, fix pass) Small leftovers.**
- `tests/course-kit.test.js:31` picks the kit holes by `features.course === 'mtn'`, the field L3b plans to drop. If it is dropped, the test asserts `outside > n*0.2` with n = 0 and fails loudly, which is safe. Still, change the filter in the same PR (use `COURSES`).
- The "G5: / G9:" test titles are already in L3b.
- QA L4 note: the fps net lowers the next hole's rung silently. Show it in the pause menu or debug overlay before players report "it looks worse".

No other regressions found: every QA report after the fix pass is shot-identical and perf-identical to main.

**F8 (Over-engineered) The quality ladder is bigger than today's need.**
- Four rungs, an fps net, per-rung estimates for every hole and a 216-line fixture.
- Auto picks rung 0 on every hole today (mdw-09 is the highest at 297k).
- No rung reduces draw calls, which is what most phones run out of first.

It is built and tested, so keep it, but freeze it. Don't add rungs. Reconsider only after a real-phone reading (X13 / L4 "not tested on a phone").

**F9 (Over-engineered) Three shot baselines.**
There are v1 (frozen, old pages) + per-shot exceptions + name lookup, v2 (0.01 m), and the Playwright `tools/baseline.mjs`. v1 did its job (proving the engine refactor matched the old pages). v2 covers swing feel and physics in plain Node.

Retiring v1 (the test, `baseline-exceptions.js`, `baseline-lookup.js`, coding rule 9's v1 half, and the QA step that takes about a minute) would cut a rule every physics PR must follow, and nothing would be lost that v2 doesn't catch. The same applies to the triangle estimate (`sceneLayout.js`), a second copy of where the renderer places things that must stay within +0.35 % of perf-check. That is useful, but it is a cost on every new piece type. Prefer counting pieces from data over copying placement.

**F10 (Answer to DESIGN §11) Is Three.js still the right choice? Yes.**
- **Art:** the toon / gradient look is custom shaders the team already writes (ground, water, trees). Three.js is not the limit. The phone's draw calls and fill rate are.
- **Characters:** a chibi golfer is a skinned glTF with `AnimationMixer`. `GLTFLoader`, `SkeletonUtils` (retargeting extra golfers onto one skeleton) and Meshopt are already vendored. One golfer adds about 2–5 draw calls.
- **Sound:** plain Web Audio (a small `src/game/audio.js`, unlocked on the first tap for iOS) is all a golf game needs. Three's `PositionalAudio` is optional.
- **The alternatives:** Babylon would bring an audio engine and an inspector, but would mean rewriting the game layer for no gain in look. Godot's web export means a 30–40 MB WASM download, a slow first load on phones and iOS quirks. It would also throw away the Node-tested core harness, and the agents know it less well.

The revisit trigger in §11 stays right: an app-store or console release, then a one-hole engine test.

Real risks to plan for instead:
- an asset pipeline (Blender → glTF → `tools/` compression, AP4);
- the draw-call budget once golfer, props and weather effects stack up;
- iOS audio unlock and memory.

## Tunables I would change first (compare links for the owner, not changes)
1. **`POWER_GRACE` 0.15 → 0.08** (`?tune=POWER_GRACE:0.08`). The owner says "hitting full power is fairly easy in our game" (L24) and answered with longer holes. A shorter grace makes 100 % a skill again without stretching every hole. Compare 0.15 / 0.10 / 0.08.
2. **`CUP_CAPTURE_SPEED` 3.2 → 2.8.** S20 is still open. Pick it before more greens are built, because it changes how firm a putt can be on every hole.
3. **Data, not tunables:** add `layups` to mtn-04 and mtn-09 (course designer). Then re-label `difficulty` from the study (mdw-13 → 1, mdw-06 → 3 if the owner agrees).
4. Leave `SWEET` / `CURVE_SHAPE` / `CURVE_K` alone. The study shows ±0.06 timing already lands near par. "Harder is much better" (§11) is working as intended.

## The 5 highest-value next tasks (TASKS.md format)
- [ ] **TL1** (S, PM docs) Sync docs with L3 / L4: DESIGN §8b + §9 (the quality ladder, the Graphics setting, `?quality=`, `core/quality.js`, `config/quality.js`); AGENTS (mdw-01..15, `?quality=`); HOLE_GUIDELINES §5 and the course-designer prompt (course folders, the course's own index). *When: now, before the next course or dev session.* **Why it matters:** every agent starts by reading these docs, so wrong docs lead to wrong holes and wrong code.
- [ ] **TL2** (S–M, dev) `tools/hole-study.mjs` + a test: a "good, not perfect" player (timing ±0.06, distance ±4 %, wind on, 24 seeds) per real-course hole. It prints the average vs par, the birdie rate, penalties and pickups, and suggests a `difficulty`. `node --test` fails a real-course hole averaging outside par −0.7…+0.5 or with more than 0.5 penalties a round. Then the course designer adds mtn-04 / mtn-09 `layups`. *When: before the rest of the back nine and Alpine.* **Why it matters:** it checks the "safe line ≈ par, hero line = birdie" promise on every hole automatically, instead of trusting that perfect shots make par.
- [ ] **TL3** (M, dev) Presentation hooks: one session event list (meter clicks, swing, ball events, hole end) that the HUD, camera, audio and golfer subscribe to; a contact hold before `play.swing()` (AP9a's launch at the contact frame; tests and Skip bypass it); a `player` object (handedness, golfer, ball skin) replacing `TUNE.BC_LEFTY`. No shot moves (v2 untouched). *When: before AP9a and any sound.* **Why it matters:** the golfer and the sounds can then be added without rewiring the hole code each time, so they arrive faster and break less.
- [ ] **TL4** (S–M, dev) Course-local data: each course folder gets its own `scenarios.js` and its par / length / difficulty plan (read by the course tests); `scenarios.js` and the course tests merge them. Drop `features.course` (fix `course-kit.test.js`'s filter) and finish the rest of L3b's tidy-ups. *When: before the first Alpine or Island hole.* **Why it matters:** two course designers can build two courses at the same time without editing the same files.
- [ ] **TL5** (S–M, dev, after TL3) Sound v0: `src/game/audio.js` on Web Audio. Swing whoosh, club contact (with a "perfect" variant), landing per surface, cup rattle, splash, a soft ambience per biome set, unlocked on the first tap (iOS), a Settings volume / mute, and files listed in `assets/CREDITS.md`. *When: after TL3, alongside Phase A art.* **Why it matters:** sound is the cheapest big jump in how good a shot feels, which is the prototype's first goal (DESIGN §1).

Runners-up: retire the v1 baseline (F9); show the fps net's rung drop (F7); the `POWER_GRACE` compare links (owner playtest, no code).

— Agent: tech-lead
