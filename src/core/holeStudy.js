// TL2: the hole study. A "good, not perfect" player plays a hole many times (pure core, no browser) and the result
// says how the hole plays against its par and what difficulty label it deserves. Used by tools/hole-study.mjs and
// tests/hole-study.test.js. The player model and the limits are HOLE_STUDY below. Reads the game's own
// rules (createHolePlay) and never changes them.
import { createHolePlay } from './play.js';
import { createRng } from './rng.js';

// TOOLS-ONLY CONFIG (an exception to AGENTS rule 2, PM on #220): the study's player and limits live here, not in
// src/core/config/, so the game page never loads test tooling. Nothing in the game imports this file. Changing any
// number changes every hole's study result (the test cache key covers this file).
export const HOLE_STUDY = Object.freeze({
  // The player: aims where the game aims (default aim, auto club) and hits the power the game's ⚑ shows, with
  // a small error on the swing meter. Putts are played the same way (the putter's ⚑ = the game's putt reading).
  seeds: 24,           // rounds per hole (seed n = 1..24: its own wind, lip-outs and swing errors)
  timingErr: 0.06,     // the accuracy click is off by a uniform ±0.06 of the meter (0 = perfect, ±1 = the ends)
  powerErr: 0.04,      // the power is off by ±4 % of the intended power (one standard deviation, bell-shaped: three uniform draws summed; never above the lie's maximum)
  wind: true,          // each seed's own random wind, as in a real round (false = calm)
  shotCap: 14,         // safety stop per round (the 10-stroke pick-up ends a hole long before it)
  stepCap: 200000,     // physics steps one shot may take
  seedMix: 7919,       // the swing-error random stream of seed n starts at n * seedMix (independent of the wind's)
  // What a real-course hole must meet (tests/hole-study.test.js)
  limits: Object.freeze({
    minVsPar: -0.7,    // average strokes vs par, at least (below: too easy for a good player)
    maxVsPar: 0.5,     // at most (above: too hard for a good player)
    maxPenalties: 0.5, // penalty strokes (water, out of bounds) per round, at most
  }),
  // The suggested difficulty label (1 easiest .. 5 hardest): the hole's "trouble" = average vs par + penalties per
  // round x penaltyWeight (a ball in the water also costs the walk back and the nerves), cut at these upper bounds:
  // trouble <= bounds[0] -> 1, <= bounds[1] -> 2, ... above bounds[3] -> 5.
  penaltyWeight: 0.5,
  difficultyBounds: Object.freeze([-0.3, -0.05, 0.2, 0.5]),
});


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
