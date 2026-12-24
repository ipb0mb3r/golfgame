// S24: dev-only test spots on dev-only holes (sets.js DEV_HOLES): ?scenario=<id> only, no menu lists them.
// Merged by src/holes/scenarios.js (DEV_SCENARIOS).
// The deep-rough practice spot: the same distance (≈ 147 m) from the fairway, the rough and the deep rough.
import { DEV_DEEP_ROUGH_ID, DEV_DEEP_ROUGH_SPOTS } from './dev-deep-rough.js';
import { DEV_SIDE_PROPS_ID } from './dev-side-props.js';

const drSpot = (lie, seed, name) => ({
  hole: DEV_DEEP_ROUGH_ID, ball: { ...DEV_DEEP_ROUGH_SPOTS[lie] }, strokes: 1, seed, wind: { x: 0, z: 0 }, lie,
  name: `Deep rough test: ${name}`, text: 'About 160 yd to the flag, no wind. Fairway, rough (left) and deep rough (right) side by side.',
});
export default {
  'dr-fairway': drSpot('fairway', 2401, 'from the fairway'),
  'dr-rough': drSpot('rough', 2402, 'from the rough'),
  'dr-deep': drSpot('deepRough', 2403, 'from the deep rough'),
  // CZL3: a short flat putt to see the flag wiggle when the ball drops (DESIGN §8b "Reward moments")
  'dev-tap-in': {
    hole: DEV_DEEP_ROUGH_ID, ball: { x: 0, z: -262.5 }, strokes: 1, seed: 2404, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Tap-in test: the flag wiggle', text: 'A 2.5 m putt on a flat green, straight at the cup: a gentle putt drops and the flag wiggles.',
  },
  // VP1: the meadow's side props close up (DESIGN §8b "Side props")
  'sp-wall': {
    hole: DEV_SIDE_PROPS_ID, ball: { x: -4, z: -62 }, strokes: 1, seed: 2405, wind: { x: 0, z: 0 }, lie: 'fairway', aimAt: { x: -4, z: -147 },
    name: 'Side props test: the wall and the gate', text: 'A stone wall with a gate, a stile and a broken end along the out-of-bounds edge.',
  },
  'sp-hay': {
    hole: DEV_SIDE_PROPS_ID, ball: { x: -3, z: -110 }, strokes: 1, seed: 2406, wind: { x: 0, z: 0 }, lie: 'fairway', aimAt: { x: -3, z: -182 },
    name: 'Side props test: the hay', text: 'Over the gate: a bale stack, a hay cart, a round bale and a haycock.',
  },
  'sp-camera': { // the camera would stand inside the wall: that segment isn't drawn (core/nearProps.js)
    name: 'Side props test: the camera in the wall',
    hole: DEV_SIDE_PROPS_ID, ball: { x: 3, z: -140.2 }, strokes: 1, seed: 2407, wind: { x: 0, z: 0 }, lie: 'rough', aimAt: { x: 3, z: -62 },
    text: 'Rough beside the stone wall, playing back out. The camera stands where the wall is, so that piece of wall is not drawn and the ball is in full view. Turn the aim slowly both ways: pieces go and come back once, with no flicker.',
  },
};
