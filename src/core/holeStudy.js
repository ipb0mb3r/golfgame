// TL2: the hole study. A "good, not perfect" player plays a hole many times (pure core, no browser) and the result
// says how the hole plays against its par and what difficulty label it deserves. Used by tools/hole-study.mjs and
// tests/hole-study.test.js. The player model and the limits are in config/study.js (HOLE_STUDY). Reads the game's own
// rules (createHolePlay) and never changes them.
import { createHolePlay } from './play.js';
import { createRng } from './rng.js';
import { HOLE_STUDY } from './config.js';

// One round of one hole with seed `seed`: { strokes, penalties, pickedUp, holed }
export function playRound(hole, seed, S = HOLE_STUDY) {
  const err = createRng(seed * S.seedMix); // swing errors only; the wind and lip-outs use the play's own seeded stream
  const p = createHolePlay(hole, { seed });
  p.reset(S.wind ? { seed } : { seed, wind: { x: 0, z: 0 } });
  for (let k = 0; k < S.shotCap && !p.finished; k++) {
    const bell = (err() + err() + err() - 1.5) * 2; // bell-shaped, standard deviation 1 (mostly within ±2)
    const want = p.pinPower() * (1 + bell * S.powerErr); // the game's own aim and club, the ⚑ power
    const power = Math.min(Math.max(want, 0.02), p.lieOf().maxPower);
    p.hit(power, (err() * 2 - 1) * S.timingErr);
    for (let n = 0; p.ball.moving && n < S.stepCap; n++) p.step();
    p.proceed();
  }
  const f = p.finished;
  return { strokes: f ? f.strokes : hole.maxStrokes, penalties: p.penalties, pickedUp: !!f?.pickedUp, holed: !!f?.holed };
}

// The suggested difficulty (1..5) from the average vs par and the penalties per round (see HOLE_STUDY)
export function suggestDifficulty(vsPar, penalties, S = HOLE_STUDY) {
  const trouble = vsPar + penalties * S.penaltyWeight;
  const i = S.difficultyBounds.findIndex(b => trouble <= b);
  return i < 0 ? S.difficultyBounds.length + 1 : i + 1;
}

// A hole's study: { id, par, difficulty (the label), seeds, avg, vsPar, birdieRate (birdie or better), parRate
// (par or better), penalties (per round), pickups (rounds picked up), suggested }
export function studyHole(hole, { seeds = HOLE_STUDY.seeds } = {}, S = HOLE_STUDY) {
  let strokes = 0, pens = 0, picks = 0, birdies = 0, pars = 0;
  for (let s = 1; s <= seeds; s++) {
    const r = playRound(hole, s, S);
    strokes += r.strokes; pens += r.penalties;
    if (r.pickedUp) picks++;
    if (r.strokes <= hole.par - 1) birdies++;
    if (r.strokes <= hole.par) pars++;
  }
  const avg = strokes / seeds, vsPar = avg - hole.par, penalties = pens / seeds;
  return { id: hole.id, par: hole.par, difficulty: hole.difficulty, seeds, avg, vsPar, birdieRate: birdies / seeds, parRate: pars / seeds, penalties, pickups: picks, suggested: suggestDifficulty(vsPar, penalties, S) };
}
