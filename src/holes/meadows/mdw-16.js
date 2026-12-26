// Buttercup Meadows, hole 16: par 5, about 510 m, the climb across the slope. Difficulty 3.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; the owner's "climb across the slope" idea kept from hole 7; owner: "do
// the 16"): the drive goes up a flat first leg; then the hole curves right and climbs a hillside to a green on a shelf
// cut into it, about 8 m up, tilting hard toward its front. Safe: round the outside of the bend, where the hillside
// keeps kicking the ball left, down and away from the green, then an iron up (≈ 120 m). Brave: from the drive zone,
// straight at the green over the shoulder inside the bend, onto a pocket of fairway high on the shoulder (a pitch of
// ≈ 55 m left); it takes a full 3 Wood or Driver up the climb, and a little short is the bunker below it.
// A hay field left of the hole, beyond OB, in view from the tee: a cart being loaded and five bales (VP3b).
// Owner (PR, 2026-12-04): "less like a boomerang, rounder, with a bit less bunkers in places the ball will never get":
// the fairway is now one smooth arc curving right the whole way, and only the bunkers shots reach are kept.
// Owner's sketch file (2026-12-05): the pocket is joined to the fairway along the shoulder, so after a long drive a
// full Driver can run up it onto the green; owner: "maybe too much", so a bunker now crosses the end of that run-up
// (front right of the green): only the longest drive and a 100 % Driver carry it; anything less finds the sand.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const DRIVE = { x: 0, z: -255 };   // the drive zone, at the top of the first leg
const LAYUP = { x: 25, z: -385 };  // the safe lay-up, round the outside of the bend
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
    { x: -76, z: -240, r: 26, h: 2.5 },  // a knoll in the field beyond the left OB
  ],
  // on a shelf in the hillside; tilts hard toward its front (down the slope, toward the approach)
  green: { cx: 125, cz: -447, rx: 15, rz: 11, rot: 0.5, wob: 0.07, seed: 161, blend: 0.5, raise: 0.2, bank: 1.0,
    lobes: [{ cx: 119, cz: -451, rx: 8, rz: 8 }, { cx: 132, cz: -443, rx: 8, rz: 8 }],
    contour: (x, z) => 0.025 * (0.9 * (x - 125) - 0.43 * (z + 447)) },
  // the clearing: up the first leg, then round the bend and up the hillside; the inside of the bend is in play
  land: { pts: [[-13, 18], [13, 18], [22, -40], [28, -120], [34, -200], [52, -262], [82, -312], [120, -352], [152, -395], [162, -435], [155, -470], [125, -482], [90, -478], [50, -462], [10, -448], [-25, -425], [-42, -380], [-46, -300], [-44, -220], [-34, -130], [-22, -50], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 161 },
    // the view (owner): no tree between the course and the field beside it; further on, the mown field with the hay
    open: [{ cx: -46, cz: -238, rx: 22, rz: 62, wob: 0.06, seed: 16 }, { cx: -62, cz: -385, rx: 24, rz: 75, wob: 0.06, seed: 17 }] },
  // the first leg up to the drive zone, on past it round the outside of the bend, then right and up to the green
  // owner's sketch file (2026-12-05): one fairway, the brave pocket joined to it along the shoulder (its inner edge
  // runs up the shoulder to the pocket), the outer edge of the arc pushed out a little
  fairwayShapes: [{ pts: [[-9, -54.2], [-19, -119], [-27, -189.5], [-29, -250.9], [-37, -311.5], [-19.5, -367], [19.3, -409.7], [48, -443.5], [87.8, -452.2], [105.6, -454.6], [110.4, -439.4], [126.5, -426.5], [122, -408.5], [103, -389], [76.5, -397], [59.5, -388.5], [44.7, -390.3], [19.5, -354], [13.7, -306.8], [18.5, -279.5], [9, -249.1], [13, -190.5], [7, -121], [9, -55.8]] }],
  bunkers: [
    // just below the brave pocket: a brave second shot that comes up a little short
    { cx: 93.6, cz: -384, rx: 11.2, rz: 6.6, rot: 0.12, wob: 0.1, seed: 167, depth: 1.2 }, // sketch (2026-12-05): bigger, flatter
    // owner (2026-12-05: reaching in two "is maybe too much"): across the end of the shoulder fairway, front right of
    // the green, so a second shot can't just run up onto it: it has to carry onto the green
    { cx: 115, cz: -421, rx: 8, rz: 5, rot: 0.6, wob: 0.1, seed: 168, depth: 1.4 },
    // short left of the green, below it: an approach that doesn't stay up
    { cx: 104, cz: -460, rx: 7.5, rz: 5.5, rot: 0.4, wob: 0.1, seed: 165, depth: 1.4 },
    // the feature bunker above the green, on the uphill side
    { cx: 150, cz: -433, rx: 6, rz: 10, rot: 0.3, wob: 0.1, seed: 166, depth: 1.5, blend: 0.5, lobes: [{ cx: 145, cz: -421, rx: 5, rz: 4.5 }] },
  ],
  ob: { x0: -50, x1: 165, z0: -490, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 160, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false,
    // the view from the tee to the hay field
    
    // seven trees at the far left edge that hid the hay field from the tee
    clear: [{ pts: [{ x: -41, z: -325 }, { x: -33, z: -384 }], w: 5.5 }] },
  // oaks on the shoulder inside the bend (framing the brave line, not on it) and on the outside of the bend
  obstacles: [oak(58, -318, 0.9), oak(78, -346, 1.0), oak(-30, -392, 0.9)],
  scenery: {
    // VP3b: the field being loaded, on the left past the drive zone, where the tee view reaches, all out of bounds: the cart and five bales, a round end of each
    // to the tee (in place of the cows and their fence)
    bigProps: [
      { id: 'hayCart', x: -48.5, z: -394, turn: 0.15, scale: 1.15 },
      { id: 'roundBale', x: -51, z: -346, turn: 1.7, scale: 1.15 },
      { id: 'roundBale', x: -61, z: -326, turn: 1.3, scale: 1.15 },
      { id: 'roundBale', x: -41, z: -416, turn: 1.4, scale: 1.15 },
      { id: 'roundBale', x: -34, z: -424, turn: 1.8, scale: 1.15 },
      { id: 'roundBale', x: -51, z: -300, turn: 1.4, scale: 1.1 },
    ],
  },
  intro: mdwIntro({
    par: 5, prev: 'mdw-15', next: 'mdw-17',
    tagline: 'A par 5 that curves right and climbs the hillside to a green on a shelf.',
    steps: [
      'Drive up the flat first leg. The hay is being loaded in the field on the left.',
      '<b>Safe:</b> lay up round the outside of the bend (the slope kicks the ball left), then pitch up to the shelf.',
      '<b>Brave:</b> straight at the green over the shoulder inside the bend. Short is in the bunkers.',
    ],
    blurb: 'Buttercup Meadows, hole 16: a par 5 climbing the hillside.',
  }),
});
