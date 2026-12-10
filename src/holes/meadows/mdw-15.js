// Buttercup Meadows, hole 15: par 3, about 175 m, the postcard. Difficulty 2.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; owner: "do the 15, try to keep it different from the other par 3s"):
// flat and mid-length (3 is short with a raised green, 6 drops from a high tee, 11 is long up a rise), and the only
// par 3 with the water on the left. The green lies diagonally on a point running back-left into a pond: its front-right
// lobe faces the tee, the back-left lobe (the cup) has water on two sides. Safe: the front-right of the green, or the
// fairway short right, a chip in. Brave: at the pin, over the water's edge. No forced carry: the whole right side is
// dry. A bunker right of the green and one behind it keep the bail-out honest. Two windmills on the hill behind the
// green frame the tee view.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -10, z: -175 }; // in the middle of the back-left lobe, by the water

export default makeMdwHole({
  id: 'mdw-15', number: 15, name: 'Buttercup Meadows · 15', par: 3, difficulty: 2,
  tee: TEE, cup: CUP,
  teePad: { h: 0.5, r: 4.5 },
  // flat (the hole's character): only soft rolls
  base: (x, z) => 0.3 * Math.sin(x / 19 + 0.6) * Math.cos(z / 31) + 0.2 * Math.sin(z / 23 + x / 43),
  hills: [
    { x: -38, z: -165, r: 34, h: -1.2 },  // the pond sits in a low spot
    { x: -15, z: -268, r: 34, h: 10 },    // the windmills' hill behind the green, beyond OB
  ],
  // diagonal on the point: a front-right lobe facing the tee, a back-left lobe with the water on two sides; a little
  // raised, a soft tilt toward the front right (away from the water)
  green: { cx: -3, cz: -167, rx: 15, rz: 9.5, rot: -0.6, wob: 0.07, seed: 151, blend: 0.5, raise: 0.4,
    lobes: [{ cx: 4, cz: -160, rx: 8, rz: 8 }, { cx: -10, cz: -175, rx: 8, rz: 7.5 }],
    contour: (x, z) => -0.008 * (x + 3) + 0.008 * (z + 167) },
  // the clearing: a tee clearing that opens wide round the pond and the green
  land: { pts: [[-13, 18], [13, 18], [20, -30], [30, -80], [44, -130], [46, -175], [34, -205], [8, -222], [-30, -226], [-62, -206], [-74, -165], [-64, -120], [-42, -88], [-22, -50], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 151 } },
  // the bail-out: a fairway short and right of the green
  fairwayShapes: [{ pts: [[-2, -112], [10, -108], [24, -124], [28, -148], [22, -160], [12, -152], [3, -140]] }],
  // the pond on the left: in front of the green's left side and wrapping behind its back-left lobe
  ponds: [{ cx: -37, cz: -168, rx: 20, rz: 30, rot: 0.1, wob: 0.08, seed: 152, depth: 2.0, lip: 'rough', lipW: 2.5, blend: 1.0,
    lobes: [{ cx: -18, cz: -143, rx: 11, rz: 10 }, { cx: -20, cz: -196, rx: 13, rz: 9 }, { cx: -6, cz: -197, rx: 9, rz: 6 }] }],
  bunkers: [
    // right of the green: the bail-out that goes too far
    { cx: 20, cz: -173, rx: 6, rz: 8, rot: 0.2, wob: 0.1, seed: 153, depth: 1.4, blend: 0.5 },
    // behind the green on the right (behind its left is the water)
    { cx: 4, cz: -186, rx: 9, rz: 5, rot: -0.4, wob: 0.1, seed: 154, depth: 1.4 },
  ],
  ob: { x0: -78, x1: 50, z0: -230, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 150, keep: 5, edgeGap: [5, 14], inset: [3, 8], clump: 3, back: false },
  // two oaks on the right, framing the bail-out
  obstacles: [oak(38, -140, 1), oak(30, -198, 0.9)],
  scenery: {
    // the postcard: two windmills on the hill behind the green, seen from the tee over the water
    bigProps: [
      { id: 'windmill', x: -35, z: -264, turn: 0.15, scale: 1 },
      { id: 'windmill', x: 8, z: -270, turn: -0.2, scale: 0.9 },
    ],
  },
  intro: mdwIntro({
    par: 3, prev: 'mdw-14', next: 'mdw-16',
    tagline: 'The postcard: a green on a point in the pond, two windmills behind.',
    steps: [
      'Flat, about 175 m. The green runs diagonally back-left into the pond.',
      '<b>Safe:</b> the front-right of the green, or the fairway short right and a chip.',
      '<b>Brave:</b> at the pin in the back-left lobe, the water on two sides.',
    ],
    blurb: 'Buttercup Meadows, hole 15: the postcard par 3 over the pond\'s edge.',
  }),
});
