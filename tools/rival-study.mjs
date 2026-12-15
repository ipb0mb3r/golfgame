// RV1: how strong are the AI rivals? Plain Node, no browser. For each rival at Easy / Normal / Hard on each course
// it prints the EXPECTED 18-hole total to par (the sum of every hole's expected score from rivals.js holeOdds) and the
// SIMULATED mean over seeded rounds, next to the hole-study player's total (the sum of its per-hole averages, read
// from tests/fixtures/hole-study.json; `node tools/hole-study.mjs --write` refreshes it).
// Usage: node tools/rival-study.mjs [--set meadows]... [--rounds N] [--tune K:v,K:v] [--json]
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { RIVALS, DIFFICULTIES, rivalSkill, holeOdds, rivalScores } from '../src/core/rivals.js';
import { holeSeed } from '../src/core/round.js';
import { HOLES, COURSES, resolveSet } from '../src/holes/sets.js';
import { applyTune } from '../src/core/tune.js';

export const STUDY_SETS = COURSES.map(c => c.id); // every real course (TL4: a new course needs no edit here)
const sum = a => a.reduce((s, x) => s + x, 0);

// Expected total to par of one rival over the holes (exact, from the score odds)
export const expectedToPar = (skill, holes) => sum(holes.map(h => sum(holeOdds(skill, h).map(o => o.toPar * o.p))));

// The hole-study player's total to par on a course (sum of the per-hole averages), or null with no fixture entry
export function studyTotal(holes, file = new URL('../tests/fixtures/hole-study.json', import.meta.url)) {
  const fx = JSON.parse(readFileSync(file, 'utf8'));
  return holes.every(h => fx[h.id]) ? sum(holes.map(h => fx[h.id].result.vsPar)) : null;
}

// One course: { par, player, rows: [{ difficulty, rival, expected, simulated, birdies }] }
export function studyCourse(setId, rounds = 400) {
  const holes = resolveSet(setId).holes.map(id => HOLES[id]), par = sum(holes.map(h => h.par));
  const rows = [];
  for (const d of DIFFICULTIES) {
    const sim = RIVALS.map(() => ({ tp: 0, birdies: 0 }));
    for (let s = 1; s <= rounds; s++) {
      rivalScores(holes, holes.map((_, i) => holeSeed(s * 7919, i)), d.id).forEach((r, i) => {
        sim[i].tp += (sum(r.strokes) - par) / rounds;
        sim[i].birdies += r.strokes.filter((st, k) => st < holes[k].par).length / rounds;
      });
    }
    RIVALS.forEach((r, i) => rows.push({ difficulty: d.id, rival: r.id, expected: expectedToPar(rivalSkill(r, d.id), holes), simulated: sim[i].tp, birdies: sim[i].birdies }));
  }
  return { setId, par, holes: holes.length, player: studyTotal(holes), rows };
}

const sgn = x => (x >= 0 ? '+' : '') + x.toFixed(1);
export function formatCourse(c) {
  const out = [`${c.setId}: ${c.holes} holes, par ${c.par}; hole-study player ${c.player === null ? 'n/a' : sgn(c.player)}`, 'rival     easy exp/sim   normal exp/sim   hard exp/sim   birdies/round (normal)'];
  for (const r of RIVALS) {
    const cell = d => { const x = c.rows.find(w => w.difficulty === d && w.rival === r.id); return `${sgn(x.expected).padStart(5)} /${sgn(x.simulated).padStart(5)}`; };
    out.push(`${r.id.padEnd(8)}  ${cell('easy')}    ${cell('normal')}    ${cell('hard')}     ${c.rows.find(w => w.difficulty === 'normal' && w.rival === r.id).birdies.toFixed(1)}`);
  }
  return out.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), sets = [], opt = { rounds: 400, json: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--set') sets.push(argv[++i]);
    else if (argv[i] === '--rounds') opt.rounds = Number(argv[++i]);
    else if (argv[i] === '--tune') { const r = applyTune(argv[++i]); if (r.rejected.length) { console.error('rejected tune:', r.rejected); process.exit(2); } }
    else if (argv[i] === '--json') opt.json = true;
    else { console.error('usage: node tools/rival-study.mjs [--set id]... [--rounds N] [--tune K:v,...] [--json]'); process.exit(2); }
  }
  const res = (sets.length ? sets : STUDY_SETS).map(s => studyCourse(s, opt.rounds));
  console.log(opt.json ? JSON.stringify(res, null, 1) : res.map(formatCourse).join('\n\n'));
}
