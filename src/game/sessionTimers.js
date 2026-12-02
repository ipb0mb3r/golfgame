// L2: a hole session's timers (what happens after a shot, the compact card closing), split out of session.js.
// They stop while the game is paused (M3) and carry on with the time they had left; clear() drops them all
// (a reset, a placed ball, dispose), so nothing from one hole fires on the next.
export function createTimers() {
  let timers = [];
  let paused = false;
  return {
    later(fn, ms) {
      const tm = { fn, due: performance.now() + ms, left: ms, id: 0 };
      const run = () => { timers = timers.filter(x => x !== tm); fn(); };
      tm.run = run;
      if (!paused) tm.id = setTimeout(run, ms);
      timers.push(tm);
    },
    clear() { timers.forEach(tm => clearTimeout(tm.id)); timers = []; },
    pause() {
      paused = true;
      const now = performance.now();
      for (const tm of timers) { clearTimeout(tm.id); tm.left = Math.max(0, tm.due - now); }
    },
    resume() {
      paused = false;
      const now = performance.now();
      for (const tm of timers) { tm.due = now + tm.left; tm.id = setTimeout(tm.run, tm.left); }
    },
    get count() { return timers.length; },
  };
}
