// Gate B GB6 (maint M4): match baseline data by shot NAME, never by position, so inserting or reordering a shot can't
// shift a recorded result or an exception onto the wrong shot. Shared by tests/baseline*.test.js and tools/baseline.mjs.
// Not a test file itself.
import { EXCEPTIONS } from './baseline-exceptions.js';

// A v1 shot's unique name: its scenario and stroke (scenario names repeat: "h1 full then chip and putts" is 3 shots).
// The same names baseline v2 gives its copies of the v1 shots (before its RENAME).
export const v1Name = shot => `${shot.scenario} #${shot.start.strokes + 1}`;

// The v1 exceptions by unique shot name. tests/baseline-exceptions.js may key an exception by that name (preferred)
// or, as it was written, by shot number (#) with `name` = the scenario: a number is turned into the name of the shot
// at that position and must match `name`. Throws (fails loudly) on an exception that names no shot or the wrong one.
export function exceptionsByName(v1Shots, exceptions = EXCEPTIONS) {
  const names = v1Shots.map(v1Name), out = new Map();
  for (const [key, ex] of Object.entries(exceptions)) {
    let name = key;
    if (/^\d+$/.test(key)) {
      const shot = v1Shots[Number(key) - 1];
      if (!shot) throw new Error(`baseline exception #${key} (${ex.name}): there is no shot #${key}`);
      if (shot.scenario !== ex.name) throw new Error(`baseline exception #${key} is for "${ex.name}" but shot #${key} is "${shot.scenario}": key it by name ("${v1Name(shot)}")`);
      name = v1Name(shot);
    } else if (!names.includes(name)) throw new Error(`baseline exception "${name}" names no v1 shot (known: ${names.join(', ')})`);
    if (out.has(name)) throw new Error(`two baseline exceptions for "${name}"`);
    out.set(name, ex);
  }
  return out;
}

// Baseline v2: each shot's DEFINITION from tests/baseline-v2.shots.js, its recorded END from the JSON, matched by name.
// Throws on a name that is only on one side (a new shot needs a re-record, a removed one a re-record too) or twice.
export function pairV2(defs, recorded) {
  const byName = new Map();
  for (const r of recorded) {
    if (byName.has(r.name)) throw new Error(`baseline-v2.json has two shots named "${r.name}"`);
    byName.set(r.name, r);
  }
  const seen = new Set(), missing = [];
  const pairs = defs.map(def => {
    if (seen.has(def.name)) throw new Error(`baseline-v2.shots.js has two shots named "${def.name}"`);
    seen.add(def.name);
    const rec = byName.get(def.name);
    if (!rec) missing.push(def.name);
    return { def, end: rec?.end };
  });
  const extra = [...byName.keys()].filter(n => !seen.has(n));
  if (missing.length || extra.length) {
    throw new Error('baseline v2 shot names differ between tests/baseline-v2.shots.js and tests/fixtures/baseline-v2.json' +
      (missing.length ? `; not recorded: ${missing.join(', ')}` : '') + (extra.length ? `; recorded but not defined: ${extra.join(', ')}` : '') +
      ' (re-record with node tools/record-baseline-v2.mjs, AGENTS.md rule 8)');
  }
  return pairs;
}
