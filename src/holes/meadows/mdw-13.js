// Buttercup Meadows, hole 13: par 4, about 335 m, a gentle dogleg left round a clump of trees. Difficulty 2.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md, owner "do the 13", 2026-12-03): the breather after the lake. A wide
// landing zone at the corner, then the fairway turns left to a big, fairly flat green. Safe: drive to the corner on the
// right, a short iron in. Brave: cut the corner over the clump of oaks inside the bend onto the second leg, a wedge in;
// short is in the trees, a half cut finds the bunker under them. A bunker beyond the corner stops drives that run
// through; a feature bunker behind the green on the left, a smaller one short right of it.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const BEND = { x: 8, z: -195 };  // the corner: the safe landing zone
const CUP = { x: -110, z: -274 }; // dead centre of the big green

export default makeMdwHole({
  id: 'mdw-13', number: 13, name: 'Buttercup Meadows · 13', par: 4, difficulty: 2,
  tee: TEE, cup: CUP,
  aimTarget: { x: 8, z: -190 },
  playLine: [TEE, BEND, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls (a breather: no big hills in play)
  base: (x, z) => 0.5 * Math.sin(x / 18 + 0.2) * Math.cos(z / 30) + 0.3 * Math.sin(z / 22 + x / 39),
  hills: [
    { x: 68, z: -210, r: 28, h: 3 },     // a bank beyond the corner (stops drives that run through)
    { x: -150, z: -300, r: 28, h: 3 },   // the bank behind the green (a backdrop)
    { x: -48, z: -178, r: 24, h: 1.5 },  // a low knoll under the clump inside the bend
  ],
  // big and fairly flat: a bean, a soft tilt toward the front right (toward the approach)
  green: { cx: -110, cz: -274, rx: 16, rz: 12, rot: 0.4, wob: 0.07, seed: 131, blend: 0.5, raise: 0.3,
    lobes: [{ cx: -104, cz: -268, rx: 10, rz: 9 }, { cx: -117, cz: -280, rx: 9, rz: 9 }],
    contour: (x, z) => -0.008 * (x + 110) - 0.008 * (z + 274) },
  // the clearing: up the right to the corner, then west to the green; the inside of the bend is rough with the clump
  land: { pts: [[-13, 18], [13, 18], [22, -40], [34, -120], [44, -180], [46, -215], [32, -250], [8, -272], [-30, -292], [-70, -305], [-110, -306], [-142, -290], [-150, -258], [-130, -232], [-100, -215], [-78, -180], [-62, -130], [-40, -90], [-22, -45], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 131 } },
  // narrow off the tee, a fat landing zone at the corner, then a second leg turning left into the green's front
  fairwayShapes: [{ pts: [[-6, -40], [6, -40], [16, -110], [26, -160], [31, -195], [25, -225], [7, -244], [-20, -258], [-46, -266], [-70, -268], [-92, -268], [-93, -257], [-70, -246], [-50, -238], [-30, -228], [-15, -216], [-8, -200], [-10, -160], [-10, -120]] }],
  bunkers: [
    // under the clump, at the inside of the corner: a drive that only half cuts it
    { cx: -22, cz: -205, rx: 6.5, rz: 8, rot: 0.3, wob: 0.12, seed: 132, depth: 1.1, blend: 0.5 },
    // beyond the corner: the safe drive that runs through
    { cx: 36, cz: -208, rx: 6, rz: 11, rot: -0.2, wob: 0.12, seed: 133, depth: 1.1 },
    // short right of the green, off the end of the fairway
    { cx: -92, cz: -285, rx: 7.5, rz: 5.5, rot: 0.4, wob: 0.1, seed: 134, depth: 1.4 },
    // the feature bunker behind the green on the left
    { cx: -134, cz: -270, rx: 6, rz: 11, rot: 0.2, wob: 0.1, seed: 135, depth: 1.5, blend: 0.5, lobes: [{ cx: -134, cz: -284, rx: 5, rz: 5 }] },
  ],
  ob: { x0: -155, x1: 52, z0: -315, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 130, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // the clump inside the bend (kept low, s ≤ 1, so the second leg shows over it from the tee)
  obstacles: [oak(-38, -165, 0.95), oak(-50, -158, 0.9), oak(-56, -175, 1.0), oak(-44, -182, 0.85), oak(-62, -192, 0.9), oak(-52, -196, 0.85)],
  intro: mdwIntro({
    par: 4, prev: 'mdw-12', next: 'mdw-14',
    tagline: 'A gentle dogleg left round a clump of trees: the breather after the lake.',
    steps: [
      'Drive to the wide corner on the right, then a short iron left to the big green.',
      '<b>Brave:</b> cut the corner over the clump of trees for a wedge in. Short is in the trees.',
      '<b>Green:</b> big and fairly flat; bunkers short right and behind on the left.',
    ],
    blurb: 'Buttercup Meadows, hole 13: a gentle dogleg left, the breather after the lake.',
  }),
});
