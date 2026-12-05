// GB8: print every hole's triangle estimate (src/core/triEstimate.js) against PERF_BUDGET, plain Node.
//   node tools/tri-estimate.mjs            print (works every hole out: ~15 s)
//   node tools/tri-estimate.mjs --write    also refresh tests/fixtures/tri-estimate.json (the fast node --test reads it)
//   node tools/tri-estimate.mjs --hole mdw-09 --parts   one hole, with its parts
//   node tools/tri-estimate.mjs --rungs    L4: also every quality rung's estimate (max of tee and flyover)
import { HOLES } from '../src/holes/sets.js';
import { estimateHole, pickedRung, entryOf, writeCache, readCache, CACHE_FILE } from '../tests/tri-estimate-cache.js';
import { QUALITY_RUNGS } from '../src/core/config.js';

const args = process.argv.slice(2), write = args.includes('--write'), parts = args.includes('--parts'), rungs = args.includes('--rungs');
const only = args.flatMap((a, i) => (a === '--hole' ? [args[i + 1]] : []));
const ids = only.length ? only : Object.keys(HOLES);
const cache = write ? readCache() : null;
console.log(`hole    |    tee | flyover | budget | margin (tee, flyover) | rung (L4, Auto)${rungs ? ` | ${QUALITY_RUNGS.map((_, r) => `rung ${r}`).join(' | ')}` : ''}`);
for (const id of ids) {
  const e = estimateHole(id), m = v => `${(((e.budget - v) / e.budget) * 100).toFixed(1)} %`, picked = pickedRung(id, e);
  const each = rungs ? ` | ${QUALITY_RUNGS.map((_, r) => { const x = r ? estimateHole(id, r) : e; return String(Math.max(x.tee, x.flyover)).padStart(6); }).join(' | ')}` : '';
  console.log(`${id.padEnd(7)} | ${String(e.tee).padStart(6)} | ${String(e.flyover).padStart(7)} | ${e.budget} | ${m(e.tee)}, ${m(e.flyover)}${e.over.length ? `  OVER (${e.over.join(', ')})` : ''} | ${picked.rung}${picked.fits ? '' : ' (still over)'}${each}`);
  if (parts) console.log('   ', JSON.stringify(e.parts));
  if (cache) cache[id] = entryOf(id, e, picked);
}
if (cache) {
  for (const id of Object.keys(cache)) if (!HOLES[id]) delete cache[id];
  writeCache(cache);
  console.log(`wrote ${CACHE_FILE}`);
}
