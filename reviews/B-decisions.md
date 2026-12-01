# Gate B: decisions (owner, 2026-12-01)

Reviews of main at 1dae851: security #192, scalability #193, maintainability #191, compatibility #194, testing #195. The owner answered **"all recommended"** to the PM's triage below.

## Fix now: one dev fix pass (`dev/gateB-fix-pass`), all APPROVED
| ID | What | From |
|---|---|---|
| G1 | Sketch tool safety: sketch / import / autosave / picture strings as text only, one shared escape helper (also `'`), `fromFile` whitelist + caps; own-property lookups for `?hole=` etc. | sec S1, S3, S4/S5, S7 |
| G2 | Faster tests: default `node --test` under ~60 s (sample the flagpole sweep, gate the slow files behind a full mode); full suite before every PR / merge | test T1, T2 |
| G3 | Touch targets ≥ 44 px; a tap on / near a button never swings | compat B2 (Gate A C7) |
| G4 | WebGL context-loss message; clamp the painted ground to `maxTextureSize` | compat B3, B4 |
| G5 | `modulepreload` for the start-up graph (generated + tested), a loading label | compat B1 |
| G6 | One source for recorded v2 shots (definition from `.shots.js`, end from the JSON, matched by name); v1 exceptions by name if possible | maint M4 |
| G7 | Edge-case tests: cup edge, power 0 / 1, minimal biome set, bad `layups` | test T4, T5, T6 |
| G8 | Core triangle estimate per hole vs `PERF_BUDGET` in `node --test` | scal S1, S2 |
| G9 | One `clamp`, one golden-angle constant, dev / test biome sets out of the production index | maint M8, M9; scal S7 |

## Later: backlog
| ID | What | When |
|---|---|---|
| L1 | Trim DESIGN.md (170 KB) / TASKS.md (100 KB) / AGENTS.md "Current state": a short rules digest + module map, history moved out (saves tokens on every agent start) | Soon (PM docs job) |
| L2 | Split `createHoleSession` (session.js ~510 lines), a ctx object for scene helpers, split `config.js` by concern | Before the next big system (rain, golfers) |
| L3 | One folder + index per course; one surface registry; `mtn-course.js` → a neutral course kit with bounding-box early-outs | Before the Alpine / Island courses |
| L4 | Run-time quality ladder (far trees, small props, terrain detail, MSAA / DPR step-down) | When a hole nears the phone limit again |
| L5 | CSP with script hashes, rules for online scores (ignore tuned / scenario / biome sessions), iOS < 16.4 import maps | Only with online features |

## Set aside (checked by the PM)
- compat B5 (meter frame-rate dependent): fixed since Gate A fix pass 2 (`pressMeterAt` reads the click time).
- test T8 (no v2 shots on mtn / mdw): wrong, 39 v2 shots are on mtn-01..09 and mdw-01..09.
- test T3 (last-stroke penalty untested): covered by X62's test in tests/flow.test.js.
- test T7 (course tests hard-code design numbers): by design (the plan's par / length table).

— PM
