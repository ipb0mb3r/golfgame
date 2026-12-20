// J1a / J2a / J7a: Juice, the pure part (UI spec docs/ui/cozy/bar/SPEC.md §4). No DOM, no Three.js.
// Which small effect plays on which session event (core/events.js: launch, cup, holeEnd), how many confetti bits, and
// how each moves with Reduce motion. src/game/juice.js draws them. Looks only: nothing here touches a shot or a score.
import { JUICE } from './config.js';
import { trailKind } from './trail.js';
import { TOP_RUNG } from './quality.js';

// J1a: the rainbow PERFECT word replaces the "Perfect!" stamp on exactly the shots that get the rainbow trail (TRL1:
// a Perfect! label, no late MAX! grace click, |acc| within RAINBOW_SWEET of the sweet half-width). Any other
// "Perfect!" keeps the normal sun stamp. `launch` = the 'launch' event payload.
export const perfectWord = (launch, tune) => trailKind(launch, tune) === 'rainbow';

// J2a: the plonk! word, on a ball that drops in the cup (not a lip-out)
export const plonkOn = cup => cup?.result === 'in';

// J7a: how many confetti bits a hole end earns: 0 for a par or worse, a pick-up, Reduce motion or the lowest quality
// rung; JUICE.confetti.birdie for a birdie; JUICE.confetti.eagle for an eagle or better and a hole in one
export function confettiCount(end, { reduced = false, rung = 0 } = {}) {
  if (reduced || rung >= TOP_RUNG || !end || end.pickedUp || end.holed === false) return 0;
  if (end.strokes === 1 || end.strokes - end.par <= -2) return JUICE.confetti.eagle;
  return end.strokes - end.par === -1 ? JUICE.confetti.birdie : 0;
}

// The three effects with Reduce motion: 'move' (the full effect) or 'fade' (no movement: it fades in, stays, fades out)
export const juiceMode = reduced => (reduced ? 'fade' : 'move');

// The hue of the i-th letter of the PERFECT word
export const letterHue = i => JUICE.perfectHues[i % JUICE.perfectHues.length];

// J10: a "+1" rises from the stroke counter on a penalty (water, OB) and on a pick-up. A penalty that also ends the hole
// in a pick-up shows it once. `shot` = { penalty: bool } kept by the caller for the shot in hand; `rest` = the 'rest' payload.
export const plusOnePenalty = penalty => !!penalty && (penalty.kind === 'water' || penalty.kind === 'ob');
export const plusOnePickUp = (rest, hadPenalty) => !hadPenalty && rest?.next === 'pickedUp';

// J10: the whole numbers the round chip shows on its way from `from` to `to` in `steps` steps (the last is always `to`;
// an unchanged value, or Reduce motion = steps 0, gives just [to]: it changes at once, no motion)
export function tickValues(from, to, steps) {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from === to || !(steps > 1)) return [to];
  const out = [];
  for (let i = 1; i <= steps; i++) { const v = Math.round(from + ((to - from) * i) / steps); if (out[out.length - 1] !== v) out.push(v); }
  out[out.length - 1] = to;
  return out;
}
