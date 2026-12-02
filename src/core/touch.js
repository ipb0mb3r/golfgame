// GB3 (Gate B compat B2, Gate A C7): a press on the course canvas that lands on or near a HUD button is a missed
// button tap, not a swing. Pure (no DOM): input.js passes the buttons' boxes (getBoundingClientRect, CSS px).
import { TOUCH } from './config.js';

// A button's tap area: its box grown to at least TOUCH.target × TOUCH.target around its centre
export function hitBox(r, target = TOUCH.target) {
  const w = Math.max(r.right - r.left, target), h = Math.max(r.bottom - r.top, target);
  const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
  return { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 };
}
// false when (x, y) is inside any shown button's tap area grown by TOUCH.guard px. A box of size 0 (a hidden button)
// never blocks.
export function swingAllowedAt(x, y, boxes, { target = TOUCH.target, guard = TOUCH.guard } = {}) {
  for (const r of boxes) {
    if (!r || !(r.right > r.left) || !(r.bottom > r.top)) continue;
    const b = hitBox(r, target);
    if (x >= b.left - guard && x <= b.right + guard && y >= b.top - guard && y <= b.bottom + guard) return false;
  }
  return true;
}
