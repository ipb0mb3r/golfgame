// J1a / J2a / J7a: Juice, the DOM part (rules in core/juice.js; CSS in index.html's "JUICE" block). Looks only.
// Small effects drawn in the DOM above the canvas (no 3D cost), each removed after its time. createJuice(reduced) gets
// the Reduce motion switch (transitions.js reducedMotion): with it every effect only fades in, stays and fades out.
import { JUICE } from '../core/config.js';
import { letterHue, juiceMode } from '../core/juice.js';

export function createJuice(reduced = () => false) {
  let root = null;
  const live = new Set();
  const layer = () => {
    if (!root || !root.isConnected) { root = document.createElement('div'); root.id = 'juice'; root.setAttribute('aria-hidden', 'true'); document.body.append(root); }
    return root;
  };
  const el = (cls, text = '', vars = {}) => {
    const e = document.createElement('div');
    e.className = cls; e.textContent = text;
    for (const [k, v] of Object.entries(vars)) e.style.setProperty(k, v);
    return e;
  };
  const show = (node, ms) => {
    layer().append(node); live.add(node);
    const t = setTimeout(() => { node.remove(); live.delete(node); }, ms);
    node.addEventListener('juice-clear', () => clearTimeout(t));
  };
  const fadeVars = () => ({ '--j-dur': `${JUICE.fadeMs * 2 + JUICE.holdMs}ms` });

  return {
    // The rainbow PERFECT word: letters pop in one by one, then the word floats up and fades (J1a)
    perfect() {
      const fade = juiceMode(reduced()) === 'fade';
      const w = el(`jPerfect${fade ? ' fade' : ''}`, '', fade ? fadeVars() : {});
      [...'PERFECT'].forEach((c, i) => w.append(el('jL', c, { '--h': letterHue(i), '--i': i, '--r': `${i % 2 ? 6 : -6}deg` })));
      if (!fade) for (let i = 0; i < JUICE.sparkles; i++) {
        const a = (i / JUICE.sparkles) * 2 * Math.PI + 0.3;
        w.append(el('jSpark', '✦', { '--dx': `${Math.round(Math.cos(a) * 90)}px`, '--dy': `${Math.round(Math.sin(a) * 40)}px`, '--d': `${300 + i * 40}ms` }));
      }
      show(w, JUICE.perfectMs);
    },
    // "plonk!" just above-right of the cup's screen point (x, y px) (J2a)
    plonk(x, y) {
      const fade = juiceMode(reduced()) === 'fade';
      show(el(`jPlonk${fade ? ' fade' : ''}`, 'plonk!', { left: `${Math.round(x + JUICE.plonkOffset.x)}px`, top: `${Math.round(y + JUICE.plonkOffset.y)}px`, ...(fade ? fadeVars() : {}) }), JUICE.plonkMs);
    },
    // n paper confetti bits fall from the top (J7a; the caller passes 0 with Reduce motion or the lowest rung)
    confetti(n) {
      for (let i = 0; i < n; i++) {
        const u = (i * 0.6180339887) % 1, v = (i * 0.7548776662) % 1; // a spread without Math.random: the same each time
        const col = JUICE.cols[i % JUICE.cols.length];
        show(el('jBit', '', {
          '--x': `${Math.round(u * 100)}%`, '--c': col.startsWith('--') ? `var(${col})` : col, '--dl': `${Math.round(v * 500)}ms`,
          '--fall': `${1500 + Math.round(((i * 53) % 100) * 6)}ms`, '--dx': `${Math.round((v - 0.5) * 120)}px`, '--rot': `${Math.round(v * 720 - 360)}deg`,
        }), JUICE.confettiMs);
      }
    },
    // J10: a clay "+1" rises from the stroke counter (rect = its screen box). Reduce motion: no rising, a plain fade
    plusOne(rect) {
      if (!rect) return;
      const fade = juiceMode(reduced()) === 'fade';
      show(el(`jPlus${fade ? ' fade' : ''}`, '+1', { left: `${Math.round(rect.left + rect.width / 2)}px`, top: `${Math.round(rect.top)}px`, ...(fade ? fadeVars() : {}) }), JUICE.plusOneMs + 100);
    },
    clear() { for (const n of live) { n.dispatchEvent(new Event('juice-clear')); n.remove(); } live.clear(); },
  };
}
