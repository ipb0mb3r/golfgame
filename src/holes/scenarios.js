// Designer test spots (X8): ?scenario=<id> starts the ball at a named spot with a fixed seed, so a
// situation can be replayed on a phone without a keyboard. Data only; the engine reads `hole`, `aimAt` (optional, K9: where the aim starts),
// `ball`, `strokes`, `seed` and the optional `wind` (m/s, overrides the seeded wind).
// `lie` is what the ball should sit on; tests/scenarios.test.js checks it, so a hole edit that
// moves a bunker can't silently break a scenario.
// TL4: the spots live in each course folder (src/holes/<course>/scenarios.js, listed by its index.js); this file only
// merges them. A new course's spots come in with its COURSES entry (sets.js): nothing to edit here.
import { HOLES, DEV_HOLES, COURSES } from './sets.js';
import { PROTOTYPE_HOLES, PROTOTYPE_SCENARIOS } from './prototype/index.js';
import { DEV_SCENARIO_LIST } from './dev/index.js';
import { validateScenario } from '../core/validate.js';

// Where each list of spots comes from: the prototype holes, then the courses. The Practice menu groups the spots by
// hole in this order (core/menu.js), so the courses go oldest first (COURSES lists the newest first): Mountain 9, then
// Meadows, as before TL4.
export const SCENARIO_SOURCES = [
  { id: 'prototype', holes: PROTOTYPE_HOLES.map(h => h.id), scenarios: PROTOTYPE_SCENARIOS },
  ...[...COURSES].reverse().map(c => ({ id: c.id, holes: c.holes.map(h => h.id), scenarios: c.scenarios ?? {} })),
];
// One id, one spot: a clash between two courses fails at load, naming both
function merge(sources) {
  const out = {}, from = {};
  for (const s of sources) for (const [id, sc] of Object.entries(s.scenarios)) {
    if (Object.hasOwn(out, id)) throw new Error(`scenario "${id}" is in both ${from[id]} and ${s.id}: ids must be unique across courses`);
    out[id] = sc; from[id] = s.id;
  }
  return out;
}
export const SCENARIOS = merge(SCENARIO_SOURCES);
// S24: dev-only test spots on dev-only holes (src/holes/dev/scenarios.js): ?scenario=<id> only, no menu lists them
export const DEV_SCENARIOS = merge([{ id: 'dev', holes: Object.keys(DEV_HOLES), scenarios: DEV_SCENARIO_LIST }]);

// Checked (Gate A T7) when one is first played: a bad spot fails there, naming the scenario and the
// field. X12: not all at load, since checking a spot builds its hole; tests/validate.test.js checks them all.
const checked = new Set();

// ?scenario= value → { scenario, unknown }. Ids are matched case-insensitively.
export function resolveScenario(id) {
  const key = (id ?? '').trim().toLowerCase();
  if (!key) return { scenario: null, unknown: false };
  const list = Object.hasOwn(SCENARIOS, key) ? SCENARIOS : Object.hasOwn(DEV_SCENARIOS, key) ? DEV_SCENARIOS : null;
  if (!list) return { scenario: null, unknown: true };
  if (!checked.has(key)) { validateScenario(key, list[key], list === SCENARIOS ? HOLES : { ...HOLES, ...DEV_HOLES }); checked.add(key); }
  return { scenario: { id: key, ...list[key] }, unknown: false };
}
