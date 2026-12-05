// TL2: the hole study (plain Node, no browser). A "good, not perfect" player plays every hole of the real courses
// (Buttercup Meadows, Mountain 9; not the prototype or dev holes) and the tool prints how each hole plays.
//
// The player (config/study.js HOLE_STUDY, src/core/holeStudy.js): aims where the game aims (default aim, auto club,
// the hole's `layups`), hits the power the game's flag mark shows (putts too), with a swing-meter error: timing off by
// a uniform ±0.06, power off by ±4 % (one standard deviation, bell-shaped), each round with its own random wind,
// 24 rounds (seeds 1..24) per hole, the 10-stroke pick-up counted as 10. Deterministic: the same output every run.
//
// Columns: avg = average strokes; vs par = avg - par; birdie / par = share of rounds at par-1 or better / at par or
// better; pen = penalty strokes per round (water, out of bounds); pick = rounds picked up; label = the hole's
// current `difficulty`; sug = the suggested difficulty (1 easiest .. 5 hardest).
//
// Suggested difficulty: trouble = (avg vs par) + 0.5 x (penalties per round), then cut at -0.30 / -0.05 / +0.20 / +0.50:
//   1 trouble <= -0.30 (a good player is usually under par)    2 <= -0.05    3 <= +0.20 (par on average)
//   4 <= +0.50 (a bogey-ish hole; +0.50 is the most the test allows)    5 above +0.50 (too hard: the test fails it)
// The bounds are HOLE_STUDY.difficultyBounds. The label is a hint for the owner and the course designer: the rivals'
// scores follow `difficulty`, so a label far from the suggestion makes the AI's scores feel arbitrary.
//
// Usage: node tools/hole-study.mjs [--hole <id>]... [--seeds N] [--json] [--write]
//   --hole   only this hole (repeatable)       --seeds  rounds per hole (default 24)
//   --json   machine-readable output           --write  refresh tests/fixtures/hole-study.json (what the fast
//            `node --test` reads; stale entries are only slower, never wrong; see tests/hole-study-cache.js)
// The full run takes about two minutes (the hardest holes, with water, take ~10 s each).
import { fileURLToPath } from 'node:url';
import { COURSES } from '../src/holes/sets.js';
import { studyHole } from '../src/core/holeStudy.js';
import { HOLE_STUDY } from '../src/core/config.js';

// Every hole of the real courses, in playing order
export const realHoles = () => COURSES.flatMap(c => c.holes);

export function formatTable(rows) {
  const f = (x, d = 2) => x.toFixed(d), pct = x => `${Math.round(x * 100)}%`, sgn = x => (x >= 0 ? '+' : '') + f(x);
  const head = ['hole', 'par', 'avg', 'vs par', 'birdie', 'par', 'pen', 'pick', 'label', 'sug', ''];
  const body = rows.map(r => [r.id, r.par, f(r.avg), sgn(r.vsPar), pct(r.birdieRate), pct(r.parRate), f(r.penalties), r.pickups, r.difficulty, r.suggested,
    r.suggested === r.difficulty ? '' : r.suggested > r.difficulty ? 'harder' : 'easier']);
  const w = head.map((h, i) => Math.max(h.length, ...body.map(b => String(b[i]).length)));
  const line = cells => cells.map((c, i) => String(c).padStart(w[i])).join('  ').trimEnd();
  return [line(head), ...body.map(line)].join('\n');
}

function main(argv) {
  const ids = [], opt = { json: false, write: false, seeds: HOLE_STUDY.seeds };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--hole') ids.push(argv[++i]);
    else if (argv[i] === '--seeds') opt.seeds = Number(argv[++i]);
    else if (argv[i] === '--json') opt.json = true;
    else if (argv[i] === '--write') opt.write = true;
    else { console.error(`unknown option ${argv[i]}\nusage: node tools/hole-study.mjs [--hole <id>]... [--seeds N] [--json] [--write]`); process.exit(2); }
  }
  const all = realHoles(), holes = ids.length ? ids.map(id => all.find(h => h.id === id) ?? (console.error(`not a real-course hole: ${id}`), process.exit(2))) : all;
  if (!(opt.seeds >= 1)) { console.error('--seeds needs a number >= 1'); process.exit(2); }
  const rows = holes.map(h => studyHole(h, { seeds: opt.seeds }));
  if (opt.json) console.log(JSON.stringify(rows, null, 1));
  else {
    console.log(`Hole study: good-not-perfect player, timing ±${HOLE_STUDY.timingErr}, power ±${HOLE_STUDY.powerErr * 100}%, wind ${HOLE_STUDY.wind ? 'on' : 'off'}, ${opt.seeds} rounds per hole`);
    console.log(formatTable(rows));
    const { minVsPar, maxVsPar, maxPenalties } = HOLE_STUDY.limits;
    const bad = rows.filter(r => r.vsPar < minVsPar || r.vsPar > maxVsPar || r.penalties > maxPenalties);
    console.log(`\nLimits: avg vs par ${minVsPar}..+${maxVsPar}, at most ${maxPenalties} penalties a round. ${bad.length ? `Outside: ${bad.map(r => r.id).join(', ')}` : 'All holes inside.'}`);
  }
  if (opt.write) {
    if (opt.seeds !== HOLE_STUDY.seeds || ids.length) { console.error('--write needs the full run (no --hole, default --seeds)'); process.exit(2); }
    import('../tests/hole-study-cache.js').then(c => { c.writeCache(rows.map(r => [r.id, c.keyOf(r.id), r])); console.error(`wrote ${c.CACHE_FILE}`); });
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
