// S24: dev-only test spots on dev-only holes (sets.js DEV_HOLES): ?scenario=<id> only, no menu lists them.
// Merged by src/holes/scenarios.js (DEV_SCENARIOS).
// The deep-rough practice spot: the same distance (≈ 147 m) from the fairway, the rough and the deep rough.
import { DEV_DEEP_ROUGH_ID, DEV_DEEP_ROUGH_SPOTS } from './dev-deep-rough.js';

const drSpot = (lie, seed, name) => ({
  hole: DEV_DEEP_ROUGH_ID, ball: { ...DEV_DEEP_ROUGH_SPOTS[lie] }, strokes: 1, seed, wind: { x: 0, z: 0 }, lie,
  name: `Deep rough test: ${name}`, text: 'About 160 yd to the flag, no wind. Fairway, rough (left) and deep rough (right) side by side.',
});
export default {
  'dr-fairway': drSpot('fairway', 2401, 'from the fairway'),
  'dr-rough': drSpot('rough', 2402, 'from the rough'),
  'dr-deep': drSpot('deepRough', 2403, 'from the deep rough'),
};
