// Designer test spots (X8): ?scenario=<id> starts the ball at a named spot with a fixed seed, so a
// situation can be replayed on a phone without a keyboard. Data only; the engine reads `hole`, `aimAt` (optional, K9: where the aim starts),
// `ball`, `strokes`, `seed` and the optional `wind` (m/s, overrides the seeded wind).
// `lie` is what the ball should sit on; tests/scenarios.test.js checks it, so a hole edit that
// moves a bunker can't silently break a scenario.
import { HOLES, DEV_HOLES } from './sets.js';
import { DEV_DEEP_ROUGH_ID, DEV_DEEP_ROUGH_SPOTS } from './dev/dev-deep-rough.js';
import { validateScenario } from '../core/validate.js';

export const SCENARIOS = {
  'h1-bunker': {
    hole: 'pl-01', ball: { x: -15, z: -147 }, strokes: 1, seed: 101, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Hole 1: greenside bunker', text: 'Left bunker, about 20 m from the pin.',
  },
  'h1-green': {
    hole: 'pl-01', ball: { x: -6, z: -146 }, strokes: 1, seed: 102, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Hole 1: flat putt', text: 'A 12 m putt on a flat green.',
  },
  // FL1: the flagstick. Both aim at the cup with no wind; tests/flagpole.test.js checks the powers in the text.
  'h1-pin-chip': {
    hole: 'pl-01', ball: { x: 4, z: -132 }, strokes: 1, seed: 104, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Hole 1: chip at the pin', text: 'A 20 m chip straight at the flagstick. Around 27% it hits the pole low and drops in; around 30% it hits it high and stops by it.',
  },
  'h1-pin-approach': {
    hole: 'pl-01', ball: { x: 4, z: -62 }, aimAt: { x: 4, z: -152 }, strokes: 1, seed: 105, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Hole 1: approach at the pin', text: 'A 90 m P Wedge aimed at the flagstick. Around 85% it hops into the pole and drops in; around 88% it hits it and stops by it.',
  },
  'h1-pond-carry': {
    hole: 'pl-01', ball: { x: -28, z: -50 }, strokes: 1, seed: 103, lie: 'rough',
    name: 'Hole 1: carry the pond', text: 'Left rough, with the pond between you and the green.',
  },
  'h2-fairway-bunker': {
    hole: 'pl-02', ball: { x: 16, z: -237 }, strokes: 1, seed: 201, lie: 'sand',
    name: 'Hole 2: fairway bunker', text: 'Right of the drive zone, about 230 yd out.',
  },
  'h2-cross-bunker': {
    hole: 'pl-02', ball: { x: 12, z: -385 }, strokes: 2, seed: 202, lie: 'sand',
    name: 'Hole 2: cross bunker', text: 'About 70 yd short of the raised green.',
  },
  'h2-green-step': {
    hole: 'pl-02', ball: { x: 22, z: -432 }, strokes: 3, seed: 203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Hole 2: putt up the step', text: 'Lower tier: putt up over the ridge to the top tier.',
  },
  'h2-side-slope': {
    hole: 'pl-02', ball: { x: 14, z: -300 }, strokes: 2, seed: 204, lie: 'fairway',
    name: 'Hole 2: side slope', text: 'The ground falls left toward the pond.',
  },
  // K13 (owner bug): the two hollows where the old background ground plane poked through the course
  'h2-hollow-tee': {
    hole: 'pl-02', ball: { x: 0, z: -95 }, strokes: 1, seed: 205, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Hole 2: hollow past the tee', text: 'The lowest spot of the first fairway (1.8 m down). The ball and the course around it are visible.',
  },
  'h2-hollow-bunker': {
    hole: 'pl-02', ball: { x: 4, z: -259 }, strokes: 1, seed: 206, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Hole 2: hollow left of the bunker', text: 'The dip left of the fairway bunker (1.5 m down). The ball and the course around it are visible.',
  },
  // Phase K (K6): hole 3, the trees and the rock
  'h3-behind-tree': {
    hole: 'pl-03', ball: { x: -26, z: -203 }, strokes: 1, seed: 301, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Hole 3: behind the lone tree', text: 'Left of the lone tree, which is right in the line to the green. Go around it.',
  },
  'h3-cut-corner': {
    hole: 'pl-03', ball: { x: 0, z: 0 }, strokes: 0, seed: 302, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Hole 3: cut the corner', text: 'Aim right, over the trees in the corner (about 20° right of the default aim). A full Driver clears them; a weak or mishit one is caught by the leaves.',
  },
  'h3-rock': {
    hole: 'pl-03', ball: { x: -4, z: -254 }, strokes: 1, seed: 303, wind: { x: 0, z: 0 }, lie: 'rock',
    name: 'Hole 3: on the rock', text: 'Through the corner onto the rock outcrop, next to the boulders: a thin lie (max 90%, harder timing).',
  },
  // K9 (owner, PR #33): a rock bounce you can try on purpose. The aim starts at the middle of the
  // outcrop (`aimAt`), so the suggested 9 Iron at the ⚑ lands on the rock (not a boulder), bounces
  // high three times and runs off the far side. Compare ?tune=rock.rest:0.4,rock.keep:0.7.
  'h3-rock-bounce': {
    hole: 'pl-03', ball: { x: -5, z: -150 }, aimAt: { x: -4, z: -262 }, strokes: 1, seed: 304, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Hole 3: rock bounce', text: 'Aimed at the rock outcrop: land it on the rock (use the ticks on the aim line) and watch the ball bounce high and run on the hard rock.',
  },
  // Phase C: Mountain 9 prototype (course designer). The key shot, a recovery spot and a putt per hole.
  'mtn1-drive-right': {
    hole: 'mtn-01', ball: { x: 0, z: 0 }, aimAt: { x: 14, z: -250 }, strokes: 0, seed: 1101, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 1: drive down the right', text: 'Aimed down the right side, toward the creek: the best angle into the green.',
  },
  'mtn1-bunker': {
    hole: 'mtn-01', ball: { x: -19, z: -246 }, strokes: 1, seed: 1102, lie: 'sand',
    name: 'Mountain 1: fairway bunker', text: 'The shallow bunker left of the landing zone, about 110 m out.',
  },
  'mtn1-putt': {
    hole: 'mtn-01', ball: { x: -8, z: -366 }, strokes: 2, seed: 1103, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 1: flat putt', text: 'A 13 m putt across the big green: it breaks a little toward the front left.',
  },
  'mtn2-carry-pines': {
    hole: 'mtn-02', ball: { x: 0, z: 0 }, aimAt: { x: 60, z: -250 }, strokes: 0, seed: 1201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 2: carry the pines', text: 'The shortcut over the pines inside the corner. A full Driver lands on the fairway; a weaker one drops into the rough.',
  },
  'mtn2-under-pines': {
    hole: 'mtn-02', ball: { x: 33, z: -108 }, strokes: 1, seed: 1202, lie: 'rough',
    name: 'Mountain 2: under the pines', text: 'Caught by the pines: in the rough under them. Chip out to the fairway or find a gap.',
  },
  'mtn2-downhill-putt': {
    hole: 'mtn-02', ball: { x: 106, z: -288 }, strokes: 2, seed: 1203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 2: downhill putt', text: 'From the back of the green, downhill toward the fairway: easy does it.',
  },
  'mtn3-at-flag': {
    hole: 'mtn-03', ball: { x: 0, z: 0 }, aimAt: { x: -2, z: -165 }, strokes: 0, seed: 1301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 3: at the flag', text: 'Aimed straight at the flag near the creek. A hook finds the water.',
  },
  'mtn3-creek-side': {
    hole: 'mtn-03', ball: { x: -18, z: -126 }, strokes: 1, seed: 1302, lie: 'rough',
    name: 'Mountain 3: beside the creek', text: 'In the rough on the creek bank, short left of the green. Chip over the corner of the water.',
  },
  'mtn3-tilted-putt': {
    hole: 'mtn-03', ball: { x: 14, z: -172 }, strokes: 1, seed: 1303, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 3: putt toward the creek', text: 'The green tilts toward the creek: this putt breaks left and runs on.',
  },
  'mtn4-layup': {
    hole: 'mtn-04', ball: { x: 0.7, z: -240.2 }, aimAt: { x: -31, z: -408 }, strokes: 1, seed: 1401, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 4: lay up', text: 'After the drive, aimed at the lay-up zone short of the creek (a 3 Wood at about 75%). Leaves a wedge of about 60 m.',
  },
  'mtn4-go-for-it': {
    hole: 'mtn-04', ball: { x: 0.7, z: -240.2 }, aimAt: { x: -44, z: -470 }, strokes: 1, seed: 1402, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 4: go for it in two', text: 'Aimed at the green over the creek. A good 3 Wood gets there; a weak one is wet.',
  },
  'mtn4-pitch-over': {
    hole: 'mtn-04', ball: { x: -31, z: -408 }, strokes: 2, seed: 1403, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 4: pitch over the creek', text: 'From the lay-up zone, about 60 m: pitch over the creek (now a real one, 8–10 m wide). Even a short one stays dry on the apron.',
  },
  'mtn5-carry-pond': {
    hole: 'mtn-05', ball: { x: 0, z: 0 }, aimAt: { x: -60, z: -217 }, strokes: 0, seed: 1501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 5: carry the pond', text: 'Aimed over the pond at the small island of fairway beyond it, beside the trees. A 95% Driver lands on it; a bit more or less finds the rough around it; 85% is wet.',
  },
  'mtn5-bunker': {
    hole: 'mtn-05', ball: { x: 24, z: -236 }, strokes: 1, seed: 1502, lie: 'sand',
    name: 'Mountain 5: corner bunker', text: 'The bunker on the outside of the corner, where the safe drive finishes.',
  },
  'mtn5-two-tier': {
    hole: 'mtn-05', ball: { x: -106, z: -362 }, strokes: 2, seed: 1503, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 5: down a tier', text: 'From the top tier, putt down the step to the cup on the lower tier.',
  },
  'mtn6-feeder-bank': {
    hole: 'mtn-06', ball: { x: 0, z: 0 }, aimAt: { x: 21, z: -170 }, strokes: 0, seed: 1601, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 6: use the bank', text: 'Aimed at the grassy bank right of the green: a slight hook feeds down onto the green.',
  },
  'mtn6-deep-bunker': {
    hole: 'mtn-06', ball: { x: 12, z: -158 }, strokes: 1, seed: 1602, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Mountain 6: deep bunker', text: 'In the deep bunker (1.4 m), now inside the fairway in front of the green. The Sand Wedge gets out.',
  },
  'mtn6-creek-putt': {
    hole: 'mtn-06', ball: { x: -8, z: -180 }, strokes: 1, seed: 1603, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 6: putt toward the creek', text: 'Near the left edge: the green tilts toward the creek, so this putt breaks hard left.',
  },
  'mtn7-shelf': {
    hole: 'mtn-07', ball: { x: 0, z: 0 }, aimAt: { x: 27, z: -250 }, strokes: 0, seed: 1701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 7: the upper shelf', text: 'Aimed at the narrow shelf right of the creek: a short carry over the water, a rock edge below it.',
  },
  'mtn7-left-approach': {
    hole: 'mtn-07', ball: { x: -20, z: -222 }, strokes: 1, seed: 1702, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 7: the long way in', text: 'From the wide left fairway: a long approach over the front-left bunker.',
  },
  'mtn7-up-a-tier': {
    hole: 'mtn-07', ball: { x: 12, z: -417 }, strokes: 2, seed: 1703, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 7: putt up a tier', text: 'From the lower front tier, up the step to the cup on the back tier.',
  },
  'mtn8-drive-green': {
    hole: 'mtn-08', ball: { x: 0, z: 0 }, aimAt: { x: 0, z: -300 }, strokes: 0, seed: 1801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 8: drive the green', text: 'Aimed at the green, 300 m and 15 m down. Pick the Driver: a full, straight one gets there. Pond left, deep bunkers right.',
  },
  'mtn8-deep-bunker': {
    hole: 'mtn-08', ball: { x: 19, z: -284 }, strokes: 1, seed: 1802, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Mountain 8: deep bunker', text: 'In the deep bunker right of the green (1.4 m). The Sand Wedge gets out.',
  },
  'mtn8-ridge-putt': {
    hole: 'mtn-08', ball: { x: -4, z: -312 }, strokes: 2, seed: 1803, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Mountain 8: over the ridge', text: 'From the back of the green, down over the ridge to the cup: hard to read.',
  },
  'mtn9-big-drop': {
    hole: 'mtn-09', ball: { x: 0, z: 0 }, strokes: 0, seed: 1901, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Mountain 9: the big drop', text: 'The finale\'s tee, 20 m above the fairway. A full Driver runs a long way down the slope.',
  },
  'mtn9-over-the-lake': {
    hole: 'mtn-09', ball: { x: -4.4, z: -334.6 }, strokes: 1, seed: 1902, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 9: over the lake in two', text: 'After a big drive, about 210 m: a 3 Wood over the lake to the raised green. Short is wet.',
  },
  'mtn9-layup': {
    hole: 'mtn-09', ball: { x: -2.5, z: -278 }, aimAt: { x: 40, z: -458 }, strokes: 1, seed: 1903, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Mountain 9: lay up round the lake', text: 'The safe second shot, up the left along the lake edge. Leaves about 95 m.',
  },
  // Buttercup Meadows (course designer, docs/COURSE_PLAN_MEADOW.md): the key shot, a recovery spot and a putt per hole.
  'mdw1-drive-right': {
    hole: 'mdw-01', ball: { x: 0, z: 0 }, aimAt: { x: 9, z: -240 }, strokes: 0, seed: 2101, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 1: past the tree', text: 'A full Driver past the lone tree on the right of the landing zone: it leaves a wedge.',
  },
  'mdw1-bunker': {
    hole: 'mdw-01', ball: { x: -25, z: -359 }, strokes: 2, seed: 2102, lie: 'sand',
    name: 'Meadows 1: the bunker behind the green', text: 'In the big bowl wrapping the back left of the green: a splash out to the flag in the middle, about 30 m.',
  },
  'mdw1-putt': {
    hole: 'mdw-01', ball: { x: -8, z: -341 }, strokes: 2, seed: 2103, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 1: across the big green', text: 'A 13 m putt across the big green to the cup in its centre: it breaks a little toward the front left.',
  },
  'mdw2-cut-the-corner': {
    hole: 'mdw-02', ball: { x: 0, z: 0 }, aimAt: { x: -42, z: -250 }, strokes: 0, seed: 2201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 2: cut the corner', text: 'Aimed across the inside of the bend, between the two clumps of trees: a full Driver leaves a short wedge. Come up short and the bunker waits.',
  },
  'mdw2-outside-bunker': {
    hole: 'mdw-02', ball: { x: 30, z: -212 }, strokes: 1, seed: 2202, lie: 'sand',
    name: 'Meadows 2: outside the bend', text: 'In the shallow bunker on the outside of the bend, about 135 m from the green.',
  },
  'mdw2-downhill-putt': {
    hole: 'mdw-02', ball: { x: -95, z: -308 }, strokes: 2, seed: 2203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 2: across the bean', text: 'From the high back right of the green, across the slope to the cup in the left lobe.',
  },
  'mdw3-at-the-flag': {
    hole: 'mdw-03', ball: { x: 0, z: 0 }, strokes: 0, seed: 2301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 3: the tee shot', text: 'A simple par 3 to a wide, slightly raised green. Short rolls back down the bank.',
  },
  'mdw3-bunker': {
    hole: 'mdw-03', ball: { x: -17, z: -131 }, strokes: 1, seed: 2302, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 3: front-left bunker', text: 'In the bunker short left of the green, about 32 m from the flag on the right.',
  },
  'mdw3-putt': {
    hole: 'mdw-03', ball: { x: -9, z: -156 }, strokes: 1, seed: 2303, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 3: across the bean', text: 'A long putt from the left lobe across the green to the cup in the right lobe.',
  },
  'mdw4-reach-in-two': {
    hole: 'mdw-04', ball: { x: 0, z: -284 }, aimAt: { x: 30, z: -472 }, strokes: 1, seed: 2401, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 4: go for it in two', text: 'After a big drive into the valley: a full 3 Wood up the hill reaches the green. Short and right is the pond.',
  },
  'mdw4-rough-gap': {
    hole: 'mdw-04', ball: { x: 0, z: -332 }, strokes: 2, seed: 2402, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 4: the gap of rough', text: 'A short second shot finished in the rough between the two fairways, about 150 m from the green.',
  },
  'mdw4-uphill-pitch': {
    hole: 'mdw-04', ball: { x: -8, z: -400 }, strokes: 2, seed: 2403, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 4: the lay-up', text: 'Laid up left of the pond: a pitch up the hill to the raised green. Short rolls back down.',
  },
  'mdw5-carry-the-pond': {
    hole: 'mdw-05', ball: { x: 0, z: 0 }, aimAt: { x: 40, z: -225 }, strokes: 0, seed: 2501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 5: carry the lake', text: 'Aimed over the corner of the big lake: a full Driver carries it onto the second leg and leaves a short iron. A weak one is wet.',
  },
  'mdw5-outside-bunker': {
    hole: 'mdw-05', ball: { x: -27, z: -212 }, strokes: 1, seed: 2502, lie: 'sand',
    name: 'Meadows 5: outside the bend', text: 'In the big bunker on the outside of the corner, about 160 m from the green.',
  },
  'mdw5-up-a-tier': {
    hole: 'mdw-05', ball: { x: 114, z: -288 }, strokes: 2, seed: 2503, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 5: putt up a tier', text: 'From the lower front tier, up the step to the cup on the back tier.',
  },
  'mdw6-at-the-flag': {
    hole: 'mdw-06', ball: { x: 0, z: 0 }, aimAt: { x: 12, z: -188 }, strokes: 0, seed: 2601, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 6: at the flag', text: 'From the hilltop tee, about 18 m down, straight at the flag in the lobe nearest the water. Take the ⚑ power: the ball flies a long way. Short and right is wet.',
  },
  'mdw6-left-bank': {
    hole: 'mdw-06', ball: { x: -18, z: -170 }, strokes: 1, seed: 2602, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 6: the bail-out', text: 'On the patch of fairway short left of the green, the safe miss: a chip across the green toward the flag by the water.',
  },
  'mdw7-the-shelf': {
    hole: 'mdw-07', ball: { x: 0, z: 0 }, aimAt: { x: -15, z: -238 }, strokes: 0, seed: 2701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 7: up to the shelf', text: 'The brave drive, up the high left side to the flat shelf. Short or left is the bunker in the bank, and the trees above it.',
  },
  'mdw7-low-side-bunker': {
    hole: 'mdw-07', ball: { x: 27, z: -242 }, strokes: 1, seed: 2702, lie: 'sand',
    name: 'Meadows 7: fed into the bunker', text: 'The slope fed the drive right, into the long bunker on the low side: about 170 m uphill to the green, over its front bunker.',
  },
  'mdw7-tilted-putt': {
    hole: 'mdw-07', ball: { x: -30, z: -406 }, strokes: 2, seed: 2703, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Meadows 7: across the tilt', text: 'A 13 m putt across the tilting green: straight at the cup misses by about 2 m. Aim high.',
  },
  'mdw8-over-the-shoulder': {
    hole: 'mdw-08', ball: { x: 0, z: 0 }, aimAt: { x: -20, z: -222 }, strokes: 0, seed: 2801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 8: over the wood', text: 'Over the little wood on the hill\'s shoulder: a full, straight Driver reaches the second leg and leaves about 80 m. Short is in the trees or the bunker at the corner; long finds the bunker beyond.',
  },
  'mdw8-under-the-trees': {
    hole: 'mdw-08', ball: { x: -24, z: -177 }, strokes: 1, seed: 2802, wind: { x: 0, z: 0 }, lie: 'deepRough',
    name: 'Meadows 8: in the wood', text: 'The brave drive came up short, in the deep rough under the trees on the shoulder: about 110 m to the green, find a way out.',
  },
  'mdw8-pitch-up': {
    hole: 'mdw-08', ball: { x: 10, z: -195 }, strokes: 1, seed: 2803, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 8: up to the hilltop', text: 'The safe drive, at the corner: a pitch of about 120 m up the hill to the green on top, under the windmill.',
  },
  'mdw9-over-the-lake': {
    hole: 'mdw-09', ball: { x: 30, z: -252 }, aimAt: { x: -106, z: -405 }, strokes: 1, seed: 2901, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 9: over the lake in two', text: 'After a good drive, about 205 m: a full 3 Wood straight over the big lake reaches the green in two. Just short is the bunker in front of the green; well short is wet.',
  },
  'mdw9-second-shot': {
    hole: 'mdw-09', ball: { x: 30, z: -252 }, strokes: 1, seed: 2904, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 9: the second shot (default aim)', text: 'After a good drive: the default aim is the lay-up point in the big rounded end of the fairway, not the green over the lake (X63). Aim by hand to go for it.',
  },
  'mdw9-layup': {
    hole: 'mdw-09', ball: { x: 4, z: -400 }, strokes: 2, seed: 2902, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 9: the lay-up', text: 'Laid up in the big rounded end of the fairway: a pitch of about 110 m across to the green, the lake and the long bunker on the left.',
  },
  'mdw9-apron': {
    hole: 'mdw-09', ball: { x: -102, z: -393 }, strokes: 2, seed: 2903, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 9: the bunker by the water', text: 'A second shot that only just cleared the lake, in the bunker between the water and the green: about 14 m to the flag.',
  },
  'mdw10-approach': {
    hole: 'mdw-10', ball: { x: 32, z: -200 }, strokes: 1, seed: 3001, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 10: the long approach', text: 'A good drive in the landing zone on the right: about 205 m over the low crest to the green, the big bunker short left by the cup.',
  },
  'mdw10-fairway-bunker': {
    hole: 'mdw-10', ball: { x: 14, z: -210 }, strokes: 1, seed: 3002, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 10: the landing-zone bunker', text: 'A drive pulled left, into the bunkers on the left edge of the landing zone: get it back to the fairway, or go for the green.',
  },
  'mdw10-greenside': {
    hole: 'mdw-10', ball: { x: -11, z: -380 }, strokes: 2, seed: 3003, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 10: short left of the green', text: 'In the big bunker short left of the green, the cup just over its lip in the left lobe.',
  },
  'mdw11-front-bunker': {
    hole: 'mdw-11', ball: { x: -18, z: -195.5 }, strokes: 1, seed: 3101, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 11: in the front bunker', text: 'A tee shot that came up just short: in the big bunker front left, about 30 m to the flag over the green\'s bank.',
  },
  'mdw11-layup': {
    hole: 'mdw-11', ball: { x: 0, z: -155 }, strokes: 1, seed: 3102, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 11: the safe lay-up', text: 'Laid up on the fairway short of the bunkers: a pitch of about 75 m over the sand to the green.',
  },
  'mdw11-back-pot': {
    hole: 'mdw-11', ball: { x: 12.6, z: -238.4 }, strokes: 1, seed: 3103, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 11: the pot bunker', text: 'A big tee shot that ran long and right: in the pot bunker behind the green, a short splash back toward the cup.',
  },
  'mdw12-driver-over': {
    hole: 'mdw-12', ball: { x: 0, z: 0 }, aimAt: { x: -80, z: -290 }, strokes: 0, seed: 3201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 12: Driver over the lake', text: 'The brave drive: a full Driver from the high tee carries the whole lake onto the second fairway. A bit less is wet.',
  },
  'mdw12-over-the-water': {
    hole: 'mdw-12', ball: { x: -55, z: -165 }, strokes: 1, seed: 3202, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 12: over the lake', text: 'The safe drive on the first fairway: carry about 25 m of water onto the long second fairway (the default aim is the lay-up).',
  },
  'mdw12-approach': {
    hole: 'mdw-12', ball: { x: -60, z: -360 }, strokes: 2, seed: 3203, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 12: the approach', text: 'Laid up on the second fairway: about 170 m up to the green, the trees on the right and a bunker either side.',
  },
  'mdw13-cut-the-corner': {
    hole: 'mdw-13', ball: { x: 0, z: 0 }, aimAt: { x: -25, z: -235 }, strokes: 0, seed: 3301, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 13: cut the corner', text: 'The brave drive: a full Driver over the corner, past the clump, onto the second leg (about 95 m left). A bit less finds the bunker under the corner.',
  },
  'mdw13-from-the-corner': {
    hole: 'mdw-13', ball: { x: 10, z: -195 }, strokes: 1, seed: 3302, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 13: from the corner', text: 'The safe drive, at the corner: a short iron of about 135 m left to the big green.',
  },
  'mdw13-corner-bunker': {
    hole: 'mdw-13', ball: { x: -22, z: -205 }, strokes: 1, seed: 3303, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 13: in the corner bunker', text: 'A drive that only half cut the corner: in the bunker under the clump, about 110 m to the green.',
  },
  'mdw14-high-shelf': {
    hole: 'mdw-14', ball: { x: 0, z: 0 }, aimAt: { x: -22, z: -250 }, strokes: 0, seed: 3401, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 14: the high shelf', text: 'The brave drive: onto the high shelf on the left of the fairway, for a flat lie and a straight look at the green. Land on the bank and the ball rolls down to the right.',
  },
  'mdw14-from-below': {
    hole: 'mdw-14', ball: { x: 22, z: -240 }, strokes: 1, seed: 3402, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 14: up from the low side', text: 'The safe drive, on the low right side of the fairway: about 180 m uphill over the bank to a green that tilts away from you.',
  },
  'mdw14-bank-bunker': {
    hole: 'mdw-14', ball: { x: -3.5, z: -389 }, strokes: 2, seed: 3403, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 14: in the bank bunker', text: 'An approach from below that came up short and right: in the bunker on the shelf at the top of the bank, short right of the green.',
  },
  'mdw15-at-the-pin': {
    hole: 'mdw-15', ball: { x: 0, z: 0 }, aimAt: { x: -10, z: -175 }, strokes: 0, seed: 3501, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 15: at the pin', text: 'The brave tee shot: straight at the pin in the back-left lobe, the pond on two sides. A little short or left is wet.',
  },
  'mdw15-bail-out': {
    hole: 'mdw-15', ball: { x: 12, z: -135 }, strokes: 1, seed: 3502, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 15: from the bail-out', text: 'The safe miss, on the fairway short right: a chip of about 45 m across the green to the pin by the water.',
  },
  'mdw15-right-bunker': {
    hole: 'mdw-15', ball: { x: 20, z: -173 }, strokes: 1, seed: 3503, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 15: right of the green', text: 'A bail-out that went too far: in the bunker right of the green, splashing out toward the water.',
  },
  'mdw16-over-the-shoulder': {
    hole: 'mdw-16', ball: { x: 0, z: -255 }, aimAt: { x: 132, z: -443 }, strokes: 1, seed: 3601, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 16: over the shoulder', text: 'The brave second shot: a full 3 Wood straight at the green, up over the shoulder inside the bend, onto the fairway on the shoulder (about 45 m left); after the longest drive, only a 100 % Driver carries the bunker in front of the green. A little short is the bunker below the shoulder.',
  },
  'mdw16-round-the-outside': {
    hole: 'mdw-16', ball: { x: 25, z: -385 }, strokes: 2, seed: 3602, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 16: from the lay-up', text: 'Laid up round the outside of the bend: about 120 m up the hillside to the green on its shelf, which tilts hard toward you.',
  },
  'mdw16-the-pocket': {
    hole: 'mdw-16', ball: { x: 100, z: -400 }, strokes: 2, seed: 3603, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 16: in the pocket', text: 'The brave second shot came off: a pitch of about 50 m up to the shelf green, the bunker short of it.',
  },
  'mdw17-drive-the-green': {
    hole: 'mdw-17', ball: { x: 0, z: 0 }, aimAt: { x: 12, z: -272 }, strokes: 0, seed: 3701, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 17: drive the green', text: 'The brave drive: a full, straight Driver along the pond\'s left edge reaches the green. A little short is the rough; a push is wet.',
  },
  'mdw17-from-the-layup': {
    hole: 'mdw-17', ball: { x: -22, z: -180 }, strokes: 1, seed: 3702, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 17: from the lay-up', text: 'Laid up on the left: a wedge of about 105 m to the green, the pond off to its front right.',
  },
  'mdw17-short-of-the-green': {
    hole: 'mdw-17', ball: { x: 11, z: -247 }, strokes: 1, seed: 3703, wind: { x: 0, z: 0 }, lie: 'rough',
    name: 'Meadows 17: just short', text: 'A drive at the green that came up a little short: in the rough by the pond\'s edge, about 25 m to the flag.',
  },
  'mdw18-the-drive': {
    hole: 'mdw-18', ball: { x: 0, z: 0 }, aimAt: { x: 20, z: -260 }, strokes: 0, seed: 3801, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Meadows 18: the last drive', text: 'The brave drive: the right half of the landing zone, past the two bunkers on the inside of the corner. Too far right is in the sand.',
  },
  'mdw18-approach': {
    hole: 'mdw-18', ball: { x: -8, z: -256 }, strokes: 1, seed: 3802, wind: { x: 0, z: 0 }, lie: 'fairway',
    name: 'Meadows 18: the approach home', text: 'From the left of the landing zone: about 195 m up to the big green, the flags in an arc behind it.',
  },
  'mdw18-greenside': {
    hole: 'mdw-18', ball: { x: 78, z: -419 }, strokes: 2, seed: 3803, wind: { x: 0, z: 0 }, lie: 'sand',
    name: 'Meadows 18: front right of the green', text: 'In the bunker front right of the last green: a splash across the green to the cup in its back-right lobe.',
  },
};

// S24: dev-only test spots on dev-only holes (sets.js DEV_HOLES): ?scenario=<id> only, no menu lists them.
// The deep-rough practice spot: the same distance (≈ 147 m) from the fairway, the rough and the deep rough.
const drSpot = (lie, seed, name) => ({
  hole: DEV_DEEP_ROUGH_ID, ball: { ...DEV_DEEP_ROUGH_SPOTS[lie] }, strokes: 1, seed, wind: { x: 0, z: 0 }, lie,
  name: `Deep rough test: ${name}`, text: 'About 160 yd to the flag, no wind. Fairway, rough (left) and deep rough (right) side by side.',
});
export const DEV_SCENARIOS = {
  'dr-fairway': drSpot('fairway', 2401, 'from the fairway'),
  'dr-rough': drSpot('rough', 2402, 'from the rough'),
  'dr-deep': drSpot('deepRough', 2403, 'from the deep rough'),
};

// Checked (Gate A T7) when one is first played: a bad spot fails there, naming the scenario and the
// field. X12: not all at load, since checking a spot builds its hole; tests/validate.test.js checks them all.
const checked = new Set();

// ?scenario= value → { scenario, unknown }. Ids are matched case-insensitively.
export function resolveScenario(id) {
  const key = (id ?? '').trim().toLowerCase();
  if (!key) return { scenario: null, unknown: false };
  const list = Object.hasOwn(SCENARIOS, key) ? SCENARIOS : Object.hasOwn(DEV_SCENARIOS, key) ? DEV_SCENARIOS : null;
  if (!list) return { scenario: null, unknown: true };
  if (!checked.has(key)) { validateScenario(key, list[key], list === SCENARIOS ? HOLES : { ...HOLES, ...DEV_HOLES }); checked.add(key); }
  return { scenario: { id: key, ...list[key] }, unknown: false };
}
