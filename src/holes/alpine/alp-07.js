// Edelweiss Peaks, hole 7 "Steilhang" (the steep slope): par 4, about 420 m, along a steep side slope. Difficulty 3.
// Plan (docs/COURSE_PLAN_ALPINE.md): the first real test. The whole hole lies across a mountainside falling left to the
// creek, which runs the length of the hole on the low side, in play. The right side is a gentler shelf: the safe,
// flatter lie. The hole bends gently left, and the green tilts hard toward the creek.
// Safe: the high right shelf (the default aim): a longer approach from a decent lie, onto the green's high side.
// Brave: down the low left side, nearer the creek: the bend makes it shorter and opens the green, but the slope runs
// the ball on toward the water. A miss right of the green is the bunker on the high side.
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, pine, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -46, z: -410 }; // in the middle of the green's low front-left lobe (L18), the creek side

export default makeAlpHole({
  id: 'alp-07', number: 7, name: 'Edelweiss Peaks · 7', par: 4, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 14, z: -248 }, // the safe landing: the high right shelf
  teePad: { h: 0.8, r: 4.5 },
  // the mountainside: falls left everywhere, steeply on the left (about 12%), gentler on the right shelf (about
  // 4%), a smooth change between; a little downhill along the hole; soft rolls
  base: (x, z) => 0.08 * x - 0.04 * Math.sqrt(x * x + 100) - 4 * ss(0, 420, -z) + 0.35 * Math.sin(z / 31 + 0.4) * Math.cos(x / 23),
  banks: 0, // the mountainside stays a mountainside: no rough rising away from the fairway (kit default 0.03)
  hills: [
    { x: -130, z: -300, r: 55, h: 16 },  // the far bank beyond the creek, beyond OB
    { x: 125, z: -190, r: 45, h: 10 },   // the mountainside above the shelf, beyond OB
    { x: -36, z: -455, r: 30, h: 3 },    // the bank behind the green
  ],
  // the clearing: along the mountainside, wide on the low side down to the creek; deep rough at its edge
  land: { pts: [[-14, 16], [14, 16], [30, -40], [44, -120], [50, -220], [46, -320], [22, -420], [-10, -452], [-50, -454], [-86, -432], [-94, -340], [-88, -240], [-82, -140], [-76, -60], [-40, -6]], deepBand: { w: 7.5, wob: 0.75, seed: 71 } },
  // the fairway: a chute, a wide landing zone with the high shelf on its right, then it leans left round the bend and
  // into the green's front
  fairwayShapes: [{ pts: [[-6, -40], [6, -40], [14, -110], [26, -190], [30, -260], [20, -320], [0, -362], [-24, -392], [-42, -398], [-50, -388], [-34, -360], [-22, -320], [-24, -262], [-30, -200], [-20, -120]] }],
  // a big bean across the slope, front left (low, the flag) to back right (high); it tilts hard toward the creek
  green: { cx: -40, cz: -415, rx: 15, rz: 11, rot: -0.5, wob: 0.07, seed: 72, blend: 0.5, lobes: [{ cx: -46, cz: -410, rx: 9, rz: 8 }, { cx: -32, cz: -421, rx: 9, rz: 8.5 }], raise: 0.4,
    contour: (x, z) => 0.016 * (x + 40) - 0.004 * (z + 415) },
  bunkers: [
    // the high side of the green: the bail-out from the shelf runs into it
    { cx: -14, cz: -421, rx: 5.5, rz: 9, rot: -0.3, wob: 0.1, seed: 73, depth: 1.6, blend: 0.6, lobes: [{ cx: -18, cz: -436, rx: 5, rz: 4.5 }] },
    // the far end of the shelf: a drive pushed long and right runs in
    { cx: 36, cz: -268, rx: 6, rz: 11, rot: 0.1, wob: 0.1, seed: 74, depth: 1.4 },
  ],
  // the creek: the length of the hole on the low side, closest by the brave landing and short left of the green
  // (gentle banks: it runs through the green's column on the map, AP1b, see the plan's note)
  creek: { pts: [{ x: -62, z: 34, w: 2.4 }, { x: -58, z: -120, w: 2.8 }, { x: -52, z: -240, w: 3.0 }, { x: -64, z: -340, w: 3.2 }, { x: -72, z: -420, w: 3.4 }, { x: -82, z: -480, w: 3.6 }],
    depth: 1.0, bank: 8, lip: 'rock', lipW: 2.2, meander: { amp: 3, len: 80, wvar: 0.25, seed: 75 } },
  deepRoughs: [{ cx: 44, cz: -170, rx: 7, rz: 38, rot: -0.05, wob: 0.08, seed: 76 }], // high on the right, under the trees
  rocks: [{ cx: 40, cz: -340, rx: 6, rz: 8, rot: 0.3, h: 1.3 }, { cx: 30, cz: -70, rx: 5, rz: 4, rot: -0.4, h: 1 }],
  ob: { x0: -96, x1: 54, z0: -458, z1: 20 },
  forest: { size: [1.0, 1.6], seed: 171, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // a lone pine high on the shelf past the landing zone
  obstacles: [pine(30, -312, 1.3)],
  scenery: {
    eventProps: [TEE_DRESS.bench],
    // the small farm on the slope (MP3b): behind the green, seen from the approach; all out of bounds. In place of the
    // two chalets
    bigProps: [
      { id: 'logHut', x: -30, z: -470, turn: -0.2, scale: 1.15 },  // right of the flag, on the bank
      { id: 'woodPile', x: -46, z: -464, turn: 0.1, scale: 1.15 }, // the firewood beside it
      { id: 'logHut', x: -98, z: -476, turn: 0.4, scale: 1.15 },   // lower down the slope, left of the flag
    ],
  },
  intro: alpIntro({
    par: 4, prev: 'alp-06', next: 'alp-08',
    tagline: 'Across the mountainside: everything runs left, to the creek.',
    steps: [
      'The hole lies across a steep slope falling left. The creek runs the whole way down the low side.',
      '<b>Safe:</b> the flatter shelf on the high right, then a long approach to the green\u2019s high side.',
      '<b>Brave:</b> down the low left: shorter round the bend, but the slope runs the ball toward the water.',
      'The green tilts hard toward the creek. The flag is on its low side.',
    ],
    blurb: 'Edelweiss Peaks, hole 7: a par 4 across a steep mountainside.',
  }),
});
