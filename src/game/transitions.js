// CZ4: transitions and Reduce motion (UI spec docs/ui/cozy/SPEC.md §5, DESIGN §8 "Transitions"). DOM only; the rules
// are in core/reduceMotion.js and the motion itself in index.html's CSS (opacity and transform only).
//
//   setReduceMotion(on)      Settings → Reduce motion (true / false); applies at once
//   reducedMotion()          true when motion is reduced (the setting OR the phone's prefers-reduced-motion): the one
//                            switch JS effects read (the flag wiggle today; Juice, the moving world, camera moves later)
//   setScrimBlur(rung)       the card scrim's 3 px background blur for this hole's quality rung (off on light rungs)
//   bindCardTransitions()    once: a card that closes leaves a "ghost" that fades out and drops 12 px
//
// No input ever waits for an animation: a card is usable the moment it is shown (its rise-in is CSS on the live
// card), and a closing card is hidden at once; what animates out is a copy (the ghost) that takes no taps, keys or
// focus, lives in a closed shadow root (so no id, text or button of it can be found by the game or a test tool) and
// removes itself after UI_MOTION.cardCloseMs.
import { reduceMotionOn, motionAttr, scrimBlurOn } from '../core/reduceMotion.js';
import { UI_MOTION } from '../core/config.js';

const html = document.documentElement;
const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
let setting = false;
const state = () => ({ setting, system: !!mq?.matches });
const apply = () => { html.dataset.motion = motionAttr(state()); };
mq?.addEventListener?.('change', apply);
apply();

export function setReduceMotion(on) { setting = on === true; apply(); }
export const reducedMotion = () => reduceMotionOn(state());
// The phone itself asks for less motion (Settings shows it next to the switch)
export const systemReducesMotion = () => !!mq?.matches;

export function setScrimBlur(rung) { html.dataset.blur = scrimBlurOn(rung) ? 'on' : 'off'; }

// The in-game cards that close with a ghost (not the menu: it is a full screen, and not the "graphics stopped" card)
const CARDS = ['intro', 'result', 'holeCard', 'summary', 'scorecard', 'pause'];

let sheet = null; // the page's stylesheet, shared by every ghost's shadow root (made on the first ghost)
function ghostStyles(root) {
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n');
  if ('adoptedStyleSheets' in Document.prototype && typeof CSSStyleSheet === 'function') {
    try {
      if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(css); }
      root.adoptedStyleSheets = [sheet];
      return;
    } catch { sheet = null; }
  }
  const st = document.createElement('style'); st.textContent = css; root.append(st);
}

export function bindCardTransitions() {
  const els = CARDS.map(id => document.getElementById(id)).filter(Boolean);
  const scroll = new WeakMap(); // the last scroll position of each card (a hidden card reads 0)
  for (const el of els) el.addEventListener('scroll', () => scroll.set(el, el.scrollTop), { passive: true });
  const open = () => els.some(el => !el.classList.contains('hidden')) || !document.getElementById('menu')?.classList.contains('hidden');

  function ghost(el) {
    if (document.hidden) return;
    const host = document.createElement('div');
    host.className = 'cardGhost';
    host.setAttribute('aria-hidden', 'true');
    host.inert = true;
    const root = host.attachShadow({ mode: 'closed' });
    ghostStyles(root);
    const copy = el.cloneNode(true);
    copy.classList.remove('hidden');
    copy.classList.add('ghost');
    if (reducedMotion()) copy.classList.add('rm');
    if (html.dataset.blur !== 'off') copy.classList.add('blur');
    if (open()) copy.classList.add('noScrim'); // another card (or the menu) is already up: its scrim stays, no double dark
    root.append(copy);
    document.body.append(host);
    copy.scrollTop = scroll.get(el) ?? 0;
    setTimeout(() => host.remove(), UI_MOTION.cardCloseMs + 60);
  }

  // A card closes when its overlay gets the 'hidden' class (every place that closes one does that)
  const mo = new MutationObserver(recs => {
    for (const r of recs) {
      const was = (r.oldValue ?? '').split(/\s+/).includes('hidden');
      if (!was && r.target.classList.contains('hidden')) ghost(r.target);
    }
  });
  for (const el of els) mo.observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  for (const el of els) if (!el.classList.contains('hidden')) scroll.set(el, el.scrollTop);
}
