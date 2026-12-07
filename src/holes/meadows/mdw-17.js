// Buttercup Meadows, hole 17: par 4, about 280 m, the short risk/reward. Difficulty 3.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; owner: "do 17"): a short par 4 from a slightly raised tee. A pond guards
// the green's front right. Brave: a big, straight Driver along the pond's left edge reaches the green (a push is wet).
// Safe: an iron to the fairway on the left, then a wedge in from the left, away from the water. Bunkers left of and
// behind the green, and one beyond the lay-up.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const LAY = { x: -22, z: -180 };   // the safe lay-up, on the left
const CUP = { x: 12, z: -272 };    // in the green's right lobe, by the water
const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

export default makeMdwHole({
  id: 'mdw-17', number: 17, name: 'Buttercup Meadows · 17', par: 4, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: LAY,
  // the lay-up is on the left: the tee box turns a little left to face it (S21: straight ahead runs at the pond)
  teeFacing: { x: -22, z: -180 },
  playLine: [TEE, LAY, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // a raised tee: the ground falls about 7 m over the first 180 m (6 m and 5 m failed BC4), then soft rolls
  base: (x, z) => 7 * (1 - ss(10, 180, -z)) + 0.3 * Math.sin(x / 19 + 0.6) * Math.cos(z / 29) + 0.2 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: 30, z: -238, r: 26, h: -1.0 },  // the pond sits in a low spot
    { x: 8, z: -306, r: 26, h: 2.5 },    // the bank behind the green (a backdrop)
  ],
  green: { cx: 10, cz: -269, rx: 14, rz: 10.5, rot: 0.3, wob: 0.07, seed: 171, blend: 0.5, raise: 0.4,
    lobes: [{ cx: 4, cz: -266, rx: 8, rz: 8 }, { cx: 15, cz: -273, rx: 8, rz: 8 }],
    contour: (x, z) => 0.008 * (x - 10) - 0.008 * (z + 269) },
  land: { pts: [[-13, 18], [13, 18], [24, -40], [40, -120], [62, -200], [66, -250], [52, -290], [30, -315], [0, -322], [-28, -312], [-50, -280], [-62, -220], [-58, -150], [-40, -90], [-22, -45], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 171 } },
  // one fairway up the left, wide at the lay-up, running into the green's front-left
  fairwayShapes: [{ pts: [[-6, -50], [6, -50], [10, -110], [7, -170], [5, -215], [6, -238], [2, -252], [-8, -256], [-20, -250], [-34, -235], [-44, -195], [-40, -140], [-24, -90]] }],
  // the pond: in front of the green's right side and out to the right
  ponds: [{ cx: 32, cz: -236, rx: 16, rz: 14, rot: 0.2, wob: 0.08, seed: 172, depth: 2.0, lip: 'rough', lipW: 2.5, blend: 1.0,
    lobes: [{ cx: 21, cz: -250, rx: 9, rz: 8 }, { cx: 42, cz: -220, rx: 12, rz: 11 }] }],
  bunkers: [
    // left of the green: a pulled approach or drive
    { cx: -10, cz: -278, rx: 7, rz: 6, rot: 0.3, wob: 0.1, seed: 173, depth: 1.4 },
    // behind the green
    { cx: 12, cz: -287, rx: 9, rz: 4.6, rot: -0.1, wob: 0.1, seed: 174, depth: 1.4 },
    // left of the lay-up: a pulled iron off the tee
    { cx: -48, cz: -190, rx: 5.5, rz: 8, rot: 0.1, wob: 0.12, seed: 175, depth: 1.1 },
  ],
  ob: { x0: -66, x1: 70, z0: -330, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 170, keep: 5, edgeGap: [5, 14], inset: [3, 8], clump: 3, back: false },
  obstacles: [oak(52, -205, 1), oak(-50, -135, 0.9)],
  intro: mdwIntro({
    par: 4, prev: 'mdw-16', next: 'mdw-18',
    tagline: 'A short par 4: drive the green past the pond, or lay up and pitch.',
    steps: [
      'About 280 m from a slightly raised tee. A pond guards the green\'s front right.',
      '<b>Safe:</b> an iron to the fairway on the left, then a wedge in, away from the water.',
      '<b>Brave:</b> a big, straight Driver along the pond\'s left edge. A push is wet.',
    ],
    blurb: 'Buttercup Meadows, hole 17: the short risk/reward par 4.',
  }),
});
