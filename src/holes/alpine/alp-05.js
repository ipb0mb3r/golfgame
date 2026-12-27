// Edelweiss Peaks, hole 5 "Felsenecke" (the rock corner): par 4, about 330 m, dogleg right, uphill to a hilltop
// green. Difficulty 2, the breather before the big par 3.
// Plan (docs/COURSE_PLAN_ALPINE.md): the fairway runs straight out, then turns right and climbs to a green on a
// hilltop, a hill beyond it. The inside of the corner is deep rough, pines, a bunker and the rock field.
// Safe (the default): lay back short of the corner, then a mid-iron up the hill. Brave: straight at the green over
// the corner, between the pines: only a full drive, well aimed, reaches the narrow fairway at the foot of the climb
// (owner, 2026-12-16: possible, not easy) and leaves a wedge. Short is the corner bunker or a punch-out from the deep
// rough; right is rough. A drive straight through the corner runs into a bunker. Deep bunkers cut into the hill short left
// of the green catch an approach that comes up short.
// The rock field (MP3e, the owner's pick for this hole): five solid rocks right of the first leg and inside the corner, in
// place of the three painted outcrops (owner: bigger, and more of them). A full drive flies over them, a short one does not.
// — Agent: course-designer
import { makeAlpHole, alpIntro, pine, bigBoulder, slab, cliff, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: 96, z: -311 }; // in the middle of the green's back lobe (L18), on the hilltop

export default makeAlpHole({
  id: 'alp-05', number: 5, name: 'Edelweiss Peaks · 5', par: 4, difficulty: 2,
  tee: TEE, cup: CUP,
  aimTarget: { x: -1, z: -192 }, // the safe lay-back, short of the corner
  teePad: { h: 0.5, r: 4.5 },
  // soft rolls; the climb to the green comes from the hilltop below
  base: (x, z) => 0.5 * Math.sin(x / 20 + 0.2) * Math.cos(z / 35) + 0.3 * Math.sin(z / 29 + x / 43),
  hills: [
    { x: 94, z: -310, r: 62, h: 11 },    // the hilltop: the second leg climbs it to the green
    { x: 62, z: -146, r: 20, h: 1 },     // the low knoll beside the big boulder
    { x: 170, z: -300, r: 45, h: 14 },   // the next hill, beyond OB
    { x: -70, z: -160, r: 40, h: 6 },    // the valley side, left, beyond OB
  ],
  // the clearing: out straight, then round the corner and up to the hilltop; deep rough at its edge
  land: { pts: [[-14, 16], [14, 16], [22, -40], [40, -90], [70, -130], [108, -186], [124, -256], [120, -326], [94, -350], [58, -342], [30, -302], [-6, -292], [-30, -262], [-34, -180], [-28, -100], [-22, -30]], deepBand: { w: 7.5, wob: 0.75, seed: 51 } },
  // one fairway: out straight to the corner, then it turns right and climbs to the green's front left
  fairwayShapes: [{ pts: [[-6, -40], [6, -40], [11, -100], [15, -160], [22, -198], [37.5, -218.5], [60, -232], [78, -246], [88, -270], [79, -286.5], [66, -280], [54, -262], [36, -254], [10, -246], [-12, -232], [-18, -176], [-14, -100]] }],
  // a big bean on the hilltop, front left to back right; gently tilted toward the front (down the hill)
  green: { cx: 90, cz: -305, rx: 14, rz: 11, rot: -0.6, wob: 0.07, seed: 52, blend: 0.5, lobes: [{ cx: 83, cz: -298, rx: 8.5, rz: 8 }, { cx: 96, cz: -311, rx: 9, rz: 8.5 }], raise: 0.6,
    contour: (x, z) => -0.009 * (z + 305) + 0.004 * (x - 90) },
  bunkers: [
    // the run-through: a drive straight on through the corner finds sand
    { cx: 0, cz: -262, rx: 9, rz: 6, rot: 0.1, wob: 0.1, seed: 53, depth: 1.4 },
    // the corner bunker: a cut that comes up a little short of the fairway finds it (owner: possible, not easy)
    { cx: 49, cz: -211, rx: 5.5, rz: 4.5, rot: 0.5, wob: 0.1, seed: 59, depth: 1.5 },
    // the feature: two deep bowls cut into the hill short left of the green
    { cx: 64.5, cz: -305.5, rx: 6, rz: 7, rot: 0.3, wob: 0.1, seed: 54, depth: 1.8, blend: 0.6, lobes: [{ cx: 68.5, cz: -324, rx: 5, rz: 4.5 }] },
    // behind the green on the right: a long approach
    { cx: 112, cz: -318, rx: 5, rz: 8, rot: -0.4, wob: 0.1, seed: 55, depth: 1.5 },
  ],
  deepRoughs: [
    { cx: -27, cz: -160, rx: 7, rz: 40, rot: 0.05, wob: 0.08, seed: 56 },  // the left of the first leg
    { cx: 46, cz: -170, rx: 13, rz: 12, rot: 0.4, wob: 0.08, seed: 58 },   // inside the corner: the brave carry (short = a punch-out)
    { cx: 104, cz: -220, rx: 9, rz: 22, rot: 0.3, wob: 0.08, seed: 57 },   // the outside of the corner, high right
  ],
  ob: { x0: -36, x1: 126, z0: -354, z1: 18 },
  // the brave line stays clear of edge trees
  forest: { size: [1.0, 1.6], seed: 151, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false, clear: [{ pts: [{ x: 0, z: -10 }, { x: 66, z: -235 }], w: 10 }] },
  obstacles: [
    // pines among the rocks: one behind the cliff on the left (it stood at (24, -146), where the cliff is now; it still catches a
    // brave drive pulled a little left), the others right of the brave line
    pine(25, -153, 1.3), pine(76, -178, 1.3), pine(47, -136, 1.2), pine(56, -186, 1.1),
    // MP3e, the rock field. The small cliff is the guard: across the brave line, about 10 m high, 146 m out, where a full drive is
    // about 12 m up and one hit at 92 % about 9 m. A cliff, not a boulder: its sheer side throws a short drive back or down, a
    // boulder's round top kicked it on, out of bounds or right to the green. Its tall back faces the tee
    cliff(26, -144, { turn: 3.8, scale: 0.6 }),
    bigBoulder(57, -152, { turn: 2, scale: 1 }),       // the big one by the pines, right of the line (was the painted outcrop at (62, -146))
    bigBoulder(20, -126, { turn: 1, scale: 0.6 }),     // a small one in front of the cliff, by the fairway: the corner you walk round
    slab(28, -97, { scale: 0.8 }),                     // a flat rock right of the first leg (was the painted outcrop at (32, -94))
    bigBoulder(108, -268, { turn: 1, scale: 0.65 }),   // right of the climb, below the green (was the painted outcrop there)
  ],
  scenery: {
    eventProps: [TEE_DRESS.bench],
  },
  intro: alpIntro({
    par: 4, prev: 'alp-04', next: 'alp-06',
    tagline: 'A breather: round the rocks and up the hill.',
    steps: [
      'The fairway turns right around a field of big rocks and climbs to a hilltop green.',
      '<b>Safe:</b> lay back short of the corner, then a mid-iron up the hill.',
      '<b>Brave:</b> a full drive over the small cliff to a narrow bit of fairway: a wedge. Too short and the ball hits the rock.',
      'Deep bunkers cut into the hill short left of the green.',
    ],
    blurb: 'Edelweiss Peaks, hole 5: a dogleg right up to a hilltop green.',
  }),
});
