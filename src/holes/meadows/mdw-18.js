// Buttercup Meadows, hole 18: par 4, about 445 m, the finale. Difficulty 4.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; owner: "do 18"): a long par 4 home with a slight dogleg right. Bunkers
// frame the landing zone: two on the inside of the corner (right), one long-left. Safe: the left half of the landing
// zone, a longer but open approach. Brave: the right half, past the inside bunkers, for a shorter approach. A big
// green in a gentle amphitheatre of mounds, bunkers left of it and front right. The course's last hole gets the full
// dressing (plan; owner rule L23): the whole tournament tee (tent, three feather flags, bench) and a windmill on the hill
// beyond the green. VP3a: the harvest has come home to the mill: a cart, a stack, two bales and a haycock stand behind
// the green, where the six feather flags of L23 were.
import { makeMdwHole, mdwIntro, oak, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
// VG1b: the one suggested drive, left of the lone oak, on the fairway. It was (5, -250), right behind the oak, while the
// tee box faced straight ahead, so the marked spot and the game's aim disagreed. The tee faces it, the flyover and the
// play line go through it.
const LANDING = { x: -7, z: -250 };
const CUP = { x: 66, z: -438 };   // in the green's back-right lobe

export default makeMdwHole({
  id: 'mdw-18', number: 18, name: 'Buttercup Meadows · 18', par: 4, difficulty: 4,
  tee: TEE, cup: CUP,
  aimTarget: LANDING,
  teeFacing: LANDING,
  playLine: [TEE, LANDING, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls, the ground rising gently toward the green
  base: (x, z) => 0.012 * -z * 0.25 + 0.4 * Math.sin(x / 19 + 0.5) * Math.cos(z / 31) + 0.25 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: 60, z: -478, r: 26, h: 3 },     // the bank behind the green
    { x: 92, z: -428, r: 18, h: 2.2 },   // mounds either side of the green: the amphitheatre
    { x: 24, z: -442, r: 16, h: 2 },
    { x: 60, z: -525, r: 30, h: 9 },     // the windmill's hill beyond OB
  ],
  // big, a soft tilt toward the front left (toward the approach)
  green: { cx: 58, cz: -432, rx: 17, rz: 12.5, rot: 0.3, wob: 0.07, seed: 181, blend: 0.5, raise: 0.4,
    lobes: [{ cx: 51, cz: -427, rx: 10, rz: 9.5 }, { cx: 66, cz: -438, rx: 9, rz: 9 }],
    contour: (x, z) => 0.01 * (x - 58) - 0.008 * (z + 432) },
  land: { pts: [[-13, 18], [13, 18], [26, -40], [38, -120], [52, -200], [62, -280], [80, -360], [96, -420], [92, -462], [64, -478], [34, -474], [14, -450], [-2, -400], [-22, -330], [-40, -260], [-42, -180], [-34, -100], [-22, -45], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 181 } },
  // narrow off the tee, a wide landing zone at the corner, then a slight bend right up to the green
  fairwayShapes: [{ pts: [[-6, -50], [6, -50], [14, -120], [20, -190], [26, -240], [30, -280], [40, -330], [52, -380], [60, -413], [44, -414], [34, -385], [20, -340], [2, -300], [-16, -270], [-20, -220], [-16, -150], [-10, -90]] }],
  bunkers: [
    // the inside of the corner (right): the brave drive that drifts too far right
    { cx: 33, cz: -232, rx: 6, rz: 10, rot: -0.2, wob: 0.12, seed: 182, depth: 1.1 },
    { cx: 39, cz: -262, rx: 5.5, rz: 8, rot: -0.3, wob: 0.12, seed: 183, depth: 1.1 },
    // long left of the landing zone: the safe drive that runs through
    { cx: -11, cz: -293, rx: 6, rz: 10, rot: 0.3, wob: 0.12, seed: 184, depth: 1.1 },
    // by the green: front right and left
    { cx: 78, cz: -419, rx: 7, rz: 6, rot: 0.5, wob: 0.1, seed: 185, depth: 1.4 },
    { cx: 31, cz: -440, rx: 6, rz: 9, rot: 0.2, wob: 0.1, seed: 186, depth: 1.5, blend: 0.5 },
  ],
  ob: { x0: -46, x1: 100, z0: -485, z1: 22 },
  // the trees left out stood in front of the cart, the bales and the stack on the approach
  forest: { clear: [{ pts: [{ x: 42, z: -467.5 }, { x: 65, z: -470.5 }], w: 3 }, { pts: [{ x: 76, z: -465 }, { x: 83, z: -456.5 }], w: 3 }], size: [1.0, 1.6], seed: 180, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // owner's sketch file (2026-12-10, "a bit more interesting"): a lone oak in the middle of the landing zone on a small
  // patch of rough, and one more by the fairway's right edge on the way to the green
  roughs: [{ cx: 4.5, cz: -230, rx: 6, rz: 6, wob: 0.1, seed: 187 }],
  obstacles: [oak(46, -222, 1), oak(-6, -352, 0.9), oak(4.5, -230, 1), oak(54, -370.5, 1)],
  scenery: {
    eventProps: [
      // the full tournament tee (the course's last hole)
      TEE_DRESS.tent, TEE_DRESS.flagR, TEE_DRESS.flagL, TEE_DRESS.flagBack, TEE_DRESS.bench,
    ],
    // the windmill on the hill beyond the green: the finale's backdrop. VP3a: the harvest stands at its foot, behind
    // the green and all out of bounds
    bigProps: [
      { id: 'windmill', x: 60, z: -525, turn: 0.1, scale: 1.05 },
      { id: 'hayCart', x: 47, z: -492, turn: 0.2 },
      { id: 'roundBale', x: 66, z: -492, turn: 1.1 },
      { id: 'roundBale', x: 73, z: -494, turn: 1.9 },
      { id: 'baleStack', x: 90, z: -491 },
      { id: 'haycock', x: 101.5, z: -487 },
    ],
  },
  intro: mdwIntro({
    par: 4, prev: 'mdw-17',
    tagline: 'The finale: a long par 4 home, a slight dogleg right to a big green.',
    steps: [
      'A lone oak stands in the middle of the landing zone. Bunkers on the inside right and long left.',
      '<b>Safe:</b> left of the oak, the way the tee points. A longer but open approach.',
      '<b>Brave:</b> right of the oak, close to the inside bunkers, for a slightly shorter approach to the big green.',
    ],
    blurb: 'Buttercup Meadows, hole 18: the finale.',
  }),
});
