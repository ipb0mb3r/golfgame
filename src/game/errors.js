// X82: one error must never freeze the game. What is caught (main.js frame(), camera.js's planning) is still told:
// console.error, and once more to the page as an uncaught error (reportError), so tools/ and tests still see it.
// Each kind of error is told once, not on every frame. No DOM here, so it runs in Node tests.
import { FRAME_ERROR } from '../core/config.js';

const told = new Set();
export function reportOnce(where, e) {
  const kind = `${where}: ${e?.message ?? e}`;
  if (told.has(kind) || told.size >= FRAME_ERROR.maxKinds) return;
  told.add(kind);
  console.error(`Pocket Links: error in the ${where}`, e);
  if (typeof globalThis.reportError === 'function') globalThis.reportError(e);
  else setTimeout(() => { throw e; }); // Chrome 89-94, Safari below 15.4, Node
}

// How long frames have been failing without a good one in between. fail(now ms) → true once that is giveUp s.
// A step counts maxStep s at most, so a tab that was asleep between two failed frames doesn't count as failing.
export function createFailStreak({ giveUp = FRAME_ERROR.giveUp, maxStep = FRAME_ERROR.maxStep } = {}) {
  let last = null, failing = 0;
  return {
    ok() { last = null; failing = 0; },
    fail(now) {
      if (last != null) failing += Math.min((now - last) / 1000, maxStep);
      last = now;
      return failing >= giveUp;
    },
  };
}
