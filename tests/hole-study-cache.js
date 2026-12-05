// TL2: the hole study's results (tools/hole-study.mjs) for tests, with a cache so the fast `node --test` stays fast.
// Studying one hole takes 1-13 s (24 rounds of the game's own aim and power search), so tests/fixtures/hole-study.json
// keeps each hole's result under a key: the sha256 of every source file the result can depend on (the engine, config,
// the study code and the hole's own file with what it imports; same scheme as tests/tri-estimate-cache.js). A key that
// matches means the code would give exactly that result again (the study is deterministic); any edit to one of those
// files changes the key and the hole is simply studied afresh (slower, never wrong).
// `node tools/hole-study.mjs --write` refreshes the file.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, closure, hashFiles, holeFile } from './tri-estimate-cache.js';
import { COURSES } from '../src/holes/sets.js';
import { studyHole } from '../src/core/holeStudy.js';

export const CACHE_FILE = join(ROOT, 'tests/fixtures/hole-study.json');
const ENTRIES = ['src/core/holeStudy.js', 'src/holes/sets.js'].map(f => join(ROOT, f));
let engineKey = null;

// The cache key of a hole's study
export function keyOf(id) {
  holeFile(id); // fills the hole-file map
  if (!engineKey) {
    const own = new Set(COURSES.flatMap(c => c.holes).map(h => holeFile(h.id)));
    engineKey = hashFiles(closure(ENTRIES).filter(f => !own.has(f)));
  }
  return `${engineKey}:${hashFiles(closure([holeFile(id)]))}`;
}
const read = () => (existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, 'utf8')) : {});
// [[id, key, result], ...] to the file
export function writeCache(entries) {
  writeFileSync(CACHE_FILE, `${JSON.stringify(Object.fromEntries(entries.map(([id, key, result]) => [id, { key, result }])), null, 1)}\n`);
}
// A hole's study: the cached result when its key still matches, else worked out now
export function studyOf(hole, { fresh = false } = {}) {
  const e = read()[hole.id];
  if (!fresh && e && e.key === keyOf(hole.id)) return e.result;
  return studyHole(hole);
}
export const cachedStudy = hole => { const e = read()[hole.id]; return e && e.key === keyOf(hole.id) ? e.result : null; };
