// GB8: the per-hole triangle estimate (src/core/triEstimate.js) for tests and tools, with a cache so the fast
// `node --test` stays fast. Working out a hole's estimate builds its terrain and terrain mesh (~0.3-1.2 s per hole),
// so tests/fixtures/tri-estimate.json keeps each hole's result under a key: the sha256 of every source file the
// result can depend on (the static import closure of the hole's own file and of the estimate's code: the engine,
// the biome sets, config). A key that matches means the code would give exactly that result again; any edit to
// one of those files changes the key and the hole is simply worked out afresh (slower, never wrong).
// `node tools/tri-estimate.mjs --write` refreshes the file (also run by nobody automatically: a stale entry costs
// time only). FULL=1 always works every hole out and checks it against a matching cached entry.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLES, readyHole } from '../src/holes/sets.js';
import { resolveBiome } from '../src/biomes/index.js';
import { createHolePlay } from '../src/core/play.js';
import { estimateTriangles } from '../src/core/triEstimate.js';
import { pickRung } from '../src/core/quality.js';
import { PERF_BUDGET } from '../src/core/config.js';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE_FILE = join(ROOT, 'tests/fixtures/tri-estimate.json');
const ENGINE_ENTRIES = ['src/core/triEstimate.js', 'src/core/play.js', 'src/biomes/index.js', 'src/holes/sets.js'].map(f => join(ROOT, f));

// TL4: a course's test spots (src/holes/<course>/scenarios.js, imported by its index.js) change no estimate or study:
// left out of every key, so editing a spot keeps the cache
const DATA_ONLY = new Set(['scenarios.js']);
const isDataOnly = f => f.startsWith(join(ROOT, 'src/holes') + '/') && DATA_ONLY.has(f.slice(f.lastIndexOf('/') + 1)) && f !== join(ROOT, 'src/holes/scenarios.js');
// Every file reachable from `entries` through static `import ... from './x.js'` (relative paths only: the core,
// holes and biomes import nothing else)
export function closure(entries) {
  const seen = new Set(), todo = [...entries];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f) || isDataOnly(f)) continue;
    seen.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]/g)) todo.push(resolve(dirname(f), m[1]));
  }
  return [...seen].sort();
}
export const hashFiles = files => {
  const h = createHash('sha256');
  for (const f of files) h.update(f.slice(ROOT.length)).update('\0').update(readFileSync(f)).update('\0');
  return h.digest('hex').slice(0, 16);
};

let engineKey = null;
const holeFiles = new Map();
// The hole's own file: the one that names its id, in src/holes/ or a course folder src/holes/<course>/ (not the kit
// or dev overlays, not a course's index.js / course.js); else every hole (sets.js). Its key then covers that file's
// import closure only, so editing one hole re-works only that hole.
export function holeFile(id) {
  if (!holeFiles.size) {
    const root = join(ROOT, 'src/holes'), skipDirs = new Set(['kit', 'dev']), skipFiles = new Set(['index.js', 'course.js', 'sets.js', 'scenarios.js', 'plan.js']);
    const dirs = [root, ...readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && !skipDirs.has(d.name)).map(d => join(root, d.name))];
    for (const dir of dirs) for (const f of readdirSync(dir).filter(n => n.endsWith('.js') && !skipFiles.has(n)).sort()) {
      for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/\bid:\s*'([^']+)'/g)) if (!holeFiles.has(m[1])) holeFiles.set(m[1], join(dir, f));
    }
  }
  return holeFiles.get(id) ?? join(ROOT, 'src/holes/sets.js');
}

// The cache key of a hole's estimate
export function keyOf(id) {
  // the engine: everything the estimate and sets.js reach, except the holes' own files (each in its own hole's key)
  if (!engineKey) { holeFile(id); const own = new Set(holeFiles.values()); engineKey = hashFiles(closure(ENGINE_ENTRIES).filter(f => !own.has(f))); }
  return `${engineKey}:${hashFiles(closure([holeFile(id)]))}`;
}

// A hole's estimate, worked out now: { tee, flyover, parts, budget, over } (rung = L4's quality rung, default 0)
export function estimateHole(id, rung = 0) {
  const hole = readyHole(HOLES[id]), play = createHolePlay(hole, { seed: 7 });
  play.reset(); // the ball on the tee, the default aim (as the game starts a hole)
  return estimateTriangles(hole, play, resolveBiome(hole.biome), PERF_BUDGET, { rung });
}
// L4: the rung Auto picks for a hole (core/quality.js pickRung) given its rung-0 estimate e:
// { rung, fits, tee, flyover } (the picked rung's estimate)
export function pickedRung(id, e = estimateHole(id)) {
  const p = pickRung(r => (r === 0 ? e : estimateHole(id, r)));
  return { rung: p.rung, fits: p.fits, tee: p.estimate.tee, flyover: p.estimate.flyover };
}

export const readCache = () => (existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, 'utf8')) : {});
// The cached entry of a hole when its key still matches, else null
export function cached(id, cache = readCache()) {
  const e = cache[id];
  return e && e.key === keyOf(id) ? e : null;
}
export function writeCache(entries) {
  writeFileSync(CACHE_FILE, `${JSON.stringify(entries, null, 1)}\n`);
}
// The entry stored for a hole
// (picked = pickedRung: the rung Auto draws it at and that rung's estimate)
export const entryOf = (id, e, picked = pickedRung(id, e)) => ({ key: keyOf(id), tee: e.tee, flyover: e.flyover, parts: e.parts, picked });
