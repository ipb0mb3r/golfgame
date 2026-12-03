// Buttercup Meadows, hole 16: par 5, about 525 m, the climb across the slope. Difficulty 3.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; the owner's "climb across the slope" idea kept from hole 7; owner: "do
// the 16"): the drive goes up a flat first leg; then the hole curves right and climbs a hillside to a green on a shelf
// cut into it, about 8 m up, tilting hard toward its front. Safe: round the outside of the bend, where the hillside
// keeps kicking the ball left, down and away from the green, then an iron up (≈ 135 m). Brave: from the drive zone,
// straight at the green over the shoulder inside the bend, onto a pocket of fairway high on the shoulder (a pitch of
// ≈ 55 m left); it takes a full 3 Wood or Driver up the climb, and a little short is the bunker below it. A fenced pasture with three cows
// left of the drive zone, beyond OB, in full view.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const DRIVE = { x: 0, z: -255 };   // the drive zone, at the top of the first leg
const LAYUP = { x: 10, z: -390 };  // the safe lay-up, round the outside of the bend
const CUP = { x: 132, z: -443 };   // in the green's back-right lobe
const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

export default makeMdwHole({
  id: 'mdw-16', number: 16, name: 'Buttercup Meadows · 16', par: 5, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 0, z: -250 },
  playLine: [TEE, DRIVE, LAYUP, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // the hillside: the ground rises toward the right (+x) over the back half of the hole, about 9 m at the green; the
  // first leg stays flat; soft rolls on top
  base: (x, z) => 9 * ss(-40, 140, x) * ss(200, 420, -z) + 0.4 * Math.sin(x / 19 + 0.3) * Math.cos(z / 33) + 0.25 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: 80, z: -330, r: 45, h: 4 },     // the shoulder inside the bend (the brave second shot flies over it)
    { x: -76, z: -240, r: 26, h: 2.5 },  // the pasture's knoll beyond the left OB
  ],
  // on a shelf in the hillside; tilts hard toward its front (down the slope, toward the approach)
  green: { cx: 125, cz: -447, rx: 15, rz: 11, rot: 0.5, wob: 0.07, seed: 161, blend: 0.5, raise: 0.2, bank: 1.0,
    lobes: [{ cx: 119, cz: -451, rx: 8, rz: 8 }, { cx: 132, cz: -443, rx: 8, rz: 8 }],
    contour: (x, z) => 0.025 * (0.9 * (x - 125) - 0.43 * (z + 447)) },
  // the clearing: up the first leg, then round the bend and up the hillside; the inside of the bend is in play
  land: { pts: [[-13, 18], [13, 18], [22, -40], [28, -120], [34, -200], [60, -260], [100, -310], [140, -380], [160, -430], [155, -470], [125, -482], [90, -478], [50, -462], [10, -448], [-25, -425], [-42, -380], [-46, -300], [-44, -220], [-34, -130], [-22, -50], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 161 },
    // the view (owner): no tree between the course and the pasture with its cows
    open: [{ cx: -46, cz: -238, rx: 22, rz: 62, wob: 0.06, seed: 16 }] },
  // the first leg up to the drive zone, on past it round the outside of the bend, then right and up to the green
  fairwayShapes: [
    // the brave pocket high on the shoulder, inside the bend
    { pts: [[90, -389], [104, -387], [113, -397], [109, -410], [95, -412], [86, -402]] },
    { pts: [[-6, -60], [-14, -140], [-22, -230], [-26, -300], [-24, -360], [-12, -402], [15, -422], [50, -434], [85, -442], [108, -448], [110, -432], [85, -420], [50, -407], [25, -392], [14, -365], [12, -320], [18, -270], [20, -200], [12, -120], [6, -60]] },
  ],
  bunkers: [
    // just below the brave pocket: a brave second shot that comes up a little short
    { cx: 86, cz: -379, rx: 8, rz: 5.5, rot: 0.6, wob: 0.1, seed: 167, depth: 1.2 },
    // on the shoulder inside the bend, by the second leg
    { cx: 29, cz: -380, rx: 8, rz: 6, rot: 0.5, wob: 0.12, seed: 162, depth: 1.1 },
    { cx: 78, cz: -405, rx: 9, rz: 5, rot: 0.3, wob: 0.12, seed: 163, depth: 1.1 },
    // the outside of the bend, left: where the hillside kicks a lay-up
    { cx: -34, cz: -340, rx: 6, rz: 11, rot: 0.1, wob: 0.12, seed: 164, depth: 1.1 },
    // short left of the green, below it: an approach that doesn't stay up
    { cx: 104, cz: -460, rx: 7.5, rz: 5.5, rot: 0.4, wob: 0.1, seed: 165, depth: 1.4 },
    // the feature bunker above the green, on the uphill side
    { cx: 150, cz: -433, rx: 6, rz: 10, rot: 0.3, wob: 0.1, seed: 166, depth: 1.5, blend: 0.5, lobes: [{ cx: 145, cz: -421, rx: 5, rz: 4.5 }] },
  ],
  ob: { x0: -50, x1: 165, z0: -490, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 160, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // oaks on the shoulder inside the bend (framing the brave line, not on it) and on the outside of the bend
  obstacles: [oak(58, -318, 0.9), oak(78, -346, 1.0), oak(-30, -392, 0.9)],
  scenery: {
    // the pasture left of the drive zone, on a knoll beyond OB (a closed fence = a pasture); 3 cows (phone budget)
    fences: [{ id: 'railFence', points: [[-55, -182], [-55, -292], [-85, -302], [-99, -242], [-86, -186], [-55, -182]] }],
    bigProps: [
      { id: 'cow', x: -64, z: -215, turn: 1.3, pose: 'graze', pattern: 0 },
      { id: 'cow', x: -71, z: -258, turn: 1.7, pose: 'stand', pattern: 1 },
      { id: 'cow', x: -81, z: -234, turn: 1.0, pose: 'graze', pattern: 2, scale: 0.95 },
    ],
  },
  intro: mdwIntro({
    par: 5, prev: 'mdw-15',
    tagline: 'A par 5 that curves right and climbs the hillside to a green on a shelf.',
    steps: [
      'Drive up the flat first leg. The cows are watching from the left.',
      '<b>Safe:</b> lay up round the outside of the bend (the slope kicks the ball left), then pitch up to the shelf.',
      '<b>Brave:</b> straight at the green over the shoulder inside the bend. Short is in the bunkers.',
    ],
    blurb: 'Buttercup Meadows, hole 16: a par 5 climbing the hillside.',
  }),
});
