// src/core/config/study.js: The hole study (TL2): the "good, not perfect" player and the limits a real-course hole must meet.
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Not read by the game: tools/hole-study.mjs and tests/hole-study.test.js (through src/core/holeStudy.js) only,
// so it never moves a shot. Changing any number here changes every hole's study result (the test's cache key covers it).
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
