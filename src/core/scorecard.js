// CZ3 (UI spec docs/ui/cozy/SPEC.md §4): how the hole-end card and the paper scorecard draw a hole's
// result. Pure: no DOM, no Three.js. The game layer (src/game/roundUi.js) turns these kinds into CSS
// classes; the colours are spec §3 tokens, named here once so a test can check the mapping.
//
// A "row" is a scorecard row from core/round.js: { number, par, strokes (null = not played yet),
// toPar, pickedUp, result }.
import { SCORECARD_GROUP } from './config.js';

const played = row => row && row.strokes != null;

// The result stamp on the hole-end card: 'pu' (picked up), 'sun' (eagle or better, a hole in one),
// 'good' (birdie), 'par', 'over' (bogey and worse).
export function stampKind(row) {
  if (row.pickedUp) return 'pu';
  if (row.strokes === 1 || row.toPar <= -2) return 'sun';
  if (row.toPar === -1) return 'good';
  if (row.toPar === 0) return 'par';
  return 'over';
}

// Stamp colours (spec §4: birdie and better green on forest-soft, eagle / hole in one sun, par ink on
// paper-2, bogey and worse clay on clay-soft; "Picked up" in clay). [text, background] token names.
export const STAMP_COLORS = Object.freeze({
  sun: Object.freeze(['--sun-deep', '--sun-soft']),
  good: Object.freeze(['--forest', '--forest-soft']),
  par: Object.freeze(['--ink', '--paper-2']),
  over: Object.freeze(['--clay', '--clay-soft']),
  pu: Object.freeze(['--clay', '--clay-soft']),
});

// A round dot (one per hole on the hole-end card): 'todo' (not played yet), 'under', 'par', 'over'
// (picked up counts as over: it is always at least the stroke limit).
export function dotKind(row) {
  if (!played(row)) return 'todo';
  if (row.pickedUp || row.toPar > 0) return 'over';
  return row.toPar < 0 ? 'under' : 'par';
}

// The pencil mark on the paper scorecard: 'none' (not played), 'pu' (picked up: clay italic, dotted
// underline), 'eagle' (eagle or better, a hole in one: a filled sun circle), 'birdie' (circle), 'par'
// (plain), 'bogey' (square), 'double' (double bogey and worse: a double square).
export function markKind(row) {
  if (!played(row)) return 'none';
  if (row.pickedUp) return 'pu';
  if (row.strokes === 1 || row.toPar <= -2) return 'eagle';
  if (row.toPar === -1) return 'birdie';
  if (row.toPar === 0) return 'par';
  return row.toPar === 1 ? 'bogey' : 'double';
}

// The holes the round dots show after hole `number` (1-based) of a round of `length` holes: rounds
// over one group show only the group of `size` holding that hole (the same groups as the scorecard).
// Returns { from, to }, 1-based and inclusive.
export function dotRange(length, number, size = SCORECARD_GROUP) {
  if (length <= size) return { from: 1, to: length };
  const from = Math.floor((number - 1) / size) * size + 1;
  return { from, to: Math.min(from + size - 1, length) };
}
