// S24: dev-only test spots on dev-only holes (sets.js DEV_HOLES): ?scenario=<id> only, no menu lists them.
// Merged by src/holes/scenarios.js (DEV_SCENARIOS).
// The deep-rough practice spot: the same distance (≈ 147 m) from the fairway, the rough and the deep rough.
import { DEV_DEEP_ROUGH_ID, DEV_DEEP_ROUGH_SPOTS } from './dev-deep-rough.js';
import { DEV_SIDE_PROPS_ID } from './dev-side-props.js';
import { DEV_NATURALS_ID } from './dev-naturals.js';
import { DEV_MOUNTAIN_PROPS_ID, DEV_OPEN_LINE_ID } from './dev-mountain-props.js';
import { DEV_ROCKS_ID } from './dev-rocks.js';
import { DEV_STEEP_TEE_ID, DEV_STEEP_TEE_25_ID } from './dev-steep-tee.js';

const drSpot = (lie, seed, name) => ({
  hole: DEV_DEEP_ROUGH_ID, ball: { ...DEV_DEEP_ROUGH_SPOTS[lie] }, strokes: 1, seed, wind: { x: 0, z: 0 }, lie,
  name: `Deep rough test: ${name}`, text: 'About 160 yd to the flag, no wind. Fairway, rough (left) and deep rough (right) side by side.',
});
// VP2: the great oak, the stump and the hollow log in play (DESIGN §4)
const npSpot = (seed, ball, aimAt, lie, name, text) => ({ hole: DEV_NATURALS_ID, ball, strokes: 1, seed, wind: { x: 0, z: 0 }, lie, aimAt, name: `Oak, stump and log test: ${name}`, text });
// MP1: the mountain huts and the cableway (DESIGN §8b)
const mpSpot = (seed, ball, aimAt, lie, name, text) => ({ hole: DEV_MOUNTAIN_PROPS_ID, ball, strokes: 1, seed, wind: { x: 0, z: 0 }, lie, aimAt, name: `Mountain props test: ${name}`, text });
// MP2: the mountain's rocks in play (DESIGN §4)
const rkSpot = (seed, ball, aimAt, lie, name, text) => ({ hole: DEV_ROCKS_ID, ball, strokes: 1, seed, wind: { x: 0, z: 0 }, lie, aimAt, name: `Rocks test: ${name}`, text });
// MP4: the camera above a steep edge (DESIGN §4 "Camera"), the same four spots for the 19 m and the 25 m drop
const stSpots = (pre, hole, drop, seed) => {
  const spot = (n, ball, aimAt, lie, strokes, name, text) => ({ hole, ball, strokes, seed: seed + n, wind: { x: 0, z: 0 }, lie, aimAt, name: `Steep edge test (${drop} m): ${name}`, text });
  const cup = { x: 8, z: -194 };
  return {
    [`${pre}-tee`]: spot(0, { x: 0, z: 0 }, cup, 'tee', 0, 'the tee', 'Your ball above the buttons, the green far below, the peaks and the sky behind. Turn the aim all the way round and change the club: the view stays calm.'),
    [`${pre}-edge`]: spot(1, { x: 3, z: -12 }, cup, 'rough', 1, 'at the edge', 'The ball lies where the ground starts to fall. The view looks out over the edge, not down into it.'),
    [`${pre}-foot-up`]: spot(2, { x: 12, z: -72 }, { x: 0, z: 0 }, 'rough', 1, 'the foot, looking up', 'At the foot of the cliff, playing back up at the tee.'),
    [`${pre}-foot-green`]: spot(3, { x: 12, z: -60 }, cup, 'rough', 1, 'the foot, to the green', 'At the foot of the cliff with the rock behind you: the ball stays in view.'),
  };
};
export default {
  ...stSpots('st', DEV_STEEP_TEE_ID, 19, 2461),
  ...stSpots('st25', DEV_STEEP_TEE_25_ID, 25, 2465),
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
  // MP1
  'mp-huts': mpSpot(2431, { x: -4, z: -62 }, { x: -6, z: -164 }, 'fairway', 'the huts and the church', 'An A-frame, a log hut, stacked firewood and the church, beyond the green and out of bounds.'),
  'mp-cable': mpSpot(2432, { x: 22, z: -62 }, { x: 48, z: -165 }, 'fairway', 'the cable car', 'The cabins go round on one loop, up one cable and down the other. They hang still with Reduce motion on.'),
  'mp-station': mpSpot(2433, { x: 36, z: -80 }, { x: 62, z: -28 }, 'rough', 'the mountain station', 'Looking back at the station: the cabins go in and out through the dark doorway and turn round inside, out of sight.'),
  'mp-open': { ...mpSpot(2435, { x: 10, z: -34 }, { x: 40, z: -230 }, 'fairway', 'a line passing by', 'No station here: past its last pylon the line runs on into the distance and fades out, at both ends.'), hole: DEV_OPEN_LINE_ID },
  'mp-valley': mpSpot(2434, { x: -38, z: -108 }, { x: -60, z: -232 }, 'rough', 'the valley station', 'The other end of the line, behind the huts.'),
  // MP2
  'rk-boulder': rkSpot(2441, { x: -20, z: -50 }, { x: -28, z: -92 }, 'rough', 'into the boulder', 'Take the driver at about a third of the power: the low ball hits the boulder and comes back off its drawn faces.'),
  'rk-slab': rkSpot(2442, { x: 12, z: -40 }, { x: 28, z: -96 }, 'rough', 'onto the slab', 'Play the wedge the game picks at the power it shows: the ball lands on the flat rock, runs over it and rolls off. It never stays up there.'),
  'rk-crag': rkSpot(2443, { x: -22.6, z: -140.6 }, { x: -38.8, z: -248 }, 'rough', 'over the rocky peak', 'An iron or a wedge flies over the peak. Take the driver and the warning says it hits the rocky peak. Try both.'),
  'rk-cliff': rkSpot(2444, { x: 14, z: -130 }, { x: 31, z: -194 }, 'rough', 'against the cliff', 'Play the club the game picks: the ball hits the cliff, falls and rolls back.'),
  // X74: the camera that follows the ball goes over the peak, not through it
  'rk-over-crag': rkSpot(2449, { x: -30, z: -148 }, { x: -30, z: -190 }, 'rough', 'the camera over the rocky peak', 'Take the S Wedge (‹ › beside the club name) and click the power as far up as the bar is lit. The ball flies over the peak and the camera follows it up and over: the rock passes below, never through the picture.'),
  'rk-behind-boulder': rkSpot(2445, { x: -28, z: -96.4 }, { x: 0, z: -10 }, 'rough', 'behind the boulder', 'The ball lies on the far side of the boulder. Turn the aim all the way round it: the ball stays in view and the boulder goes half see-through where it would hide it.'),
  'rk-behind-slab': rkSpot(2446, { x: 28, z: -102.1 }, { x: 0, z: -10 }, 'rough', 'behind the slab', 'The ball lies behind the flat rock. It is low, but no club gets over it from this close. Turn the aim round to find the way out.'),
  'rk-behind-crag': rkSpot(2447, { x: -31, z: -195.5 }, { x: 0, z: -100 }, 'rough', 'behind the rocky peak', 'The ball lies behind the peak. Turn the aim round to find the way out.'),
  'rk-behind-cliff': rkSpot(2448, { x: 31, z: -200.1 }, { x: 0, z: -100 }, 'rough', 'behind the cliff', 'The ball lies behind the cliff. Turn the aim round to find the way out.'),
  // VP2
  'np-under': npSpot(2411, { x: -16, z: -62 }, { x: -18, z: -280 }, 'fairway', 'under the oak', 'Take the driver: a low shot flies under the leaves, past the trunk. A full wedge goes into the leaves.'),
  'np-leaves': npSpot(2412, { x: -16, z: -62 }, { x: -19, z: -190 }, 'fairway', 'into the leaves', 'Play the 9 iron the game picks at full power: the oak\'s leaves slow the ball and it drops under the tree.'),
  'np-log': npSpot(2413, { x: 10, z: -60 }, { x: 8, z: -260 }, 'fairway', 'into the log', 'Take the driver at about a third of the power: the low ball hits the fallen log and glances off.'),
  'np-over': npSpot(2414, { x: 10, z: -60 }, { x: 8, z: -160 }, 'fairway', 'over the log', 'Play the wedge the game picks at half power or more: the ball clears the log.'),
  'np-stump': npSpot(2415, { x: -9, z: -61 }, { x: -9, z: -66 }, 'fairway', 'rolling into the stump', 'Take the putter at full power: the ball rolls into the stump and comes back a little.'),
  'np-roll': npSpot(2416, { x: 11, z: -74 }, { x: 8, z: -79 }, 'fairway', 'rolling into the log', 'Take the putter at full power: the ball rolls against the log and stops beside it, never under it.'),
  'np-behind': npSpot(2417, { x: 9, z: -75.3 }, { x: 14, z: -150 }, 'fairway', 'close behind the log', 'The ball lies against the log, the flag beyond it. Turn the aim round: the log goes half see-through where it would hide the ball or the aim mark.'),
  'np-far': npSpot(2418, { x: 10, z: -80.6 }, { x: 4, z: -30 }, 'rough', 'the far side of the log', 'The ball lies on the far side of the log. Turn the aim all the way round it: the ball stays in view.'),
  'np-root': npSpot(2420, { x: -22.7, z: -110.1 }, { x: 6, z: -180 }, 'rough', 'among the oak\'s roots', 'The ball lies at the oak\'s foot, between two roots. The roots stop a ball just like the trunk.'),
  'np-end': npSpot(2421, { x: 15.6, z: -74.4 }, { x: 15.4, z: -85 }, 'fairway', 'at the end of the log', 'Take the putter at full power: the ball runs at the open end of the log and stops against the drawn wood, not inside it.'),
  'np-trunk': npSpot(2419, { x: -22.5, z: -109 }, { x: -24, z: -190 }, 'rough', 'behind the oak\'s trunk', 'The ball lies against the great oak\'s trunk. Turn the aim to find a way out; the tree goes half see-through where it would hide the ball.'),
};
