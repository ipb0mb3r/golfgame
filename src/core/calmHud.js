// HC2: a calm screen while playing. Pure rules (no DOM) for the two lines the HUD only shows when they are needed.
import { LEARNED } from './config.js';

// The lie pill shows only when the ground makes the shot harder: less power, or (not for a putt, which has no
// accuracy click) a narrower sweet zone. Tee box, fairway and green are never harder.
export const lieMatters = ({ maxPower, sweetScale }, putt = false) => maxPower < 1 || (!putt && sweetScale < 1);

// The hint states that are not teaching and always show: nothing seemed to happen (no power click), and how to skip
// the flyover. A red aim warning always shows too (teachingLearned's warn).
const ALWAYS = Object.freeze(['nopower', 'flyover']);

// Is this hint a lesson the player no longer needs? counts = { swingsLearned, puttsLearned } (the settings)
export function teachingLearned({ state, putt = false, warn = false }, counts) {
  if (warn || ALWAYS.includes(state)) return false;
  return putt ? counts.puttsLearned >= LEARNED.putts : counts.swingsLearned >= LEARNED.fullSwings;
}

// A shot was hit. Only a completed swing teaches: every click made (outcome 'normal', not shanked or topped).
export function countSwing(counts, { putt, outcome }) {
  if (outcome !== 'normal') return false;
  const [key, max] = putt ? ['puttsLearned', LEARNED.putts] : ['swingsLearned', LEARNED.fullSwings];
  if (counts[key] >= max) return false;
  counts[key] += 1;
  return true;
}
