// AP7j: the windmill's turning sails (DESIGN §8b "Big props", docs/art/big-props/SPEC.md §9). Pure (no Three.js, no DOM),
// tested in tests/windmill.test.js. The `sails` part (hub, spars, 4 sails) is built about the hub centre and turns
// about the hub's axis (the tower's front axis, +z) by an instance matrix; the tower, cap and gallery never move.
// Looks only: no collider, no physics.
import { hash01, cowSeed } from './cows.js';

export const WINDMILL_ID = 'windmill';
// the hub centre in piece space (m, before the piece's size and scale): 10.7 m up, 2.0 m out from the tower's axis
export const WINDMILL_HUB = Object.freeze([0, 10.7, 2.0]);
export const WINDMILL_TURN_MIN = 4, WINDMILL_TURN_MAX = 30;
const TAU = Math.PI * 2;

// The sails part moved so the hub centre is the origin (the turn is then about the z axis through the origin).
// part = { positions, ... } → a copy with new positions (same indices, colours, triangle count)
export function aboutHub(part, hub = WINDMILL_HUB) {
  const positions = part.positions.slice();
  for (let i = 0; i < positions.length; i += 3) { positions[i] -= hub[0]; positions[i + 1] -= hub[1]; positions[i + 2] -= hub[2]; }
  return { ...part, positions };
}
// A windmill's own start angle (rad, [0, 2π)) from its place in the list and its position, so a pair never turns in step
export const windmillStart = (i, p) => hash01(cowSeed(i, p), 11) * TAU;
// The seconds per turn the tunable asks for: 0 = still (null), else kept within 4–30
export function turnSeconds(v) { return v > 0 ? Math.min(WINDMILL_TURN_MAX, Math.max(WINDMILL_TURN_MIN, v)) : null; }
// The sails' extra angle at time t (s) for a windmill with start angle `start`, about +z, in rad. Clockwise seen from the
// front (from +z looking toward the tower) is a negative turn about +z. Steady (no easing); `turn` = WINDMILL_TURN (s per turn).
export function windmillAngle(t, start, turn) {
  const s = turnSeconds(turn);
  return s === null ? -start : -(start + TAU * t / s);
}
