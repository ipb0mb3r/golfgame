// Edelweiss Peaks, hole 8 "Bachknie" (the creek's knee): par 4, about 300 m, drivable. Difficulty 1 (the hole study's label;
// the plan said 3: a short par 4 plays easy for a good player, as mdw-17).
// Plan (docs/COURSE_PLAN_ALPINE.md): a short par 4 with a choice. The creek comes down from the left, bends into the
// hole in a sharp knee and runs away again; the green sits beyond the knee on a small rise, a church left of it.
// Safe: an iron out to the right of the knee (the default aim), then a short iron round it to the green: the second
// shot stays dry. Brave: a Driver straight at the green, over both arms of the creek's knee: a good one finishes
// around the green (about 20 m, short on the apron or through to the bank behind), a chip for birdie. Short of that
// is the creek. (A drive can't hold the small raised green: off the firm apron it runs on.)
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, pine, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -59, z: -295 }; // in the middle of the green's back-left lobe (L18), behind the front-right bunker

export default makeAlpHole({
  id: 'alp-08', number: 8, name: 'Edelweiss Peaks · 8', par: 4, difficulty: 1,
  tee: TEE, cup: CUP,
  aimTarget: { x: 18, z: -205 }, // the safe landing: past the creek's knee on its right (the second then stays dry)
  teeFacing: { x: 18, z: -205 }, // S21: the tee box faces the safe landing, so the default tee shot goes there
  teePad: { h: 0.6, r: 4.5 },
  // a raised tee about 15 m above the knee (it makes the green drivable), soft rolls, a gentle fall toward the creek
  base: (x, z) => -15 * ss(10, 200, -z) + 0.012 * x + 0.45 * Math.sin(x / 19 + 0.5) * Math.cos(z / 31) + 0.3 * Math.sin(z / 27 - x / 41),
  hills: [
    { x: -56, z: -292, r: 28, h: 2.6 },  // the small rise under the green
    { x: -58, z: -318, r: 18, h: 3 },    // a bank behind the green: a drive that runs on is stopped
    { x: -56, z: -395, r: 50, h: 14 },   // the hill behind the green, beyond OB
    { x: 80, z: -160, r: 40, h: 6 },     // the valley side, right, beyond OB
  ],
  // the clearing: round the creek's knee to the green; deep rough at its edge
  land: { pts: [[-14, 16], [14, 16], [30, -40], [44, -120], [46, -200], [36, -260], [10, -300], [-24, -326], [-64, -332], [-92, -312], [-100, -260], [-96, -200], [-80, -130], [-56, -70], [-30, -20]], deepBand: { w: 7, wob: 0.75, seed: 81 } },
  // the fairway: out to the right of the knee, then round it and into the green's front right
  fairwayShapes: [{ pts: [[-6, -40], [6, -40], [16, -110], [32, -180], [32, -232], [14, -266], [-18, -282], [-40, -287], [-56, -282], [-58, -272], [-46, -262], [-30, -262], [-6, -236], [10, -196], [8, -150], [-8, -110]] }],
  // a small raised green, a little high at the back
  green: { cx: -54, cz: -290, rx: 9, rz: 7.5, rot: 0.3, wob: 0.07, seed: 82, blend: 0.5, lobes: [{ cx: -50, cz: -286, rx: 6, rz: 5.5 }, { cx: -59, cz: -295, rx: 6, rz: 5.5 }], raise: 1.6,
    contour: (x, z) => -0.016 * (z + 290) - 0.008 * (x + 54) },
  bunkers: [
    // in front of the green on the Driver line, between the creek and the green
    { cx: -66, cz: -268, rx: 7, rz: 4.5, rot: 0.4, wob: 0.1, seed: 83, depth: 1.6 },
    // front right of the green, on the safe side's line in to the back-left flag
    { cx: -36, cz: -284, rx: 4.5, rz: 6, rot: 0.5, wob: 0.1, seed: 87, depth: 1.7 },
    // behind the green on the right: a second shot hit long
    { cx: -36, cz: -306, rx: 5, rz: 6, rot: -0.4, wob: 0.1, seed: 84, depth: 1.5 },
  ],
  // the creek: down from the left, a sharp knee into the hole, then away left again past the green's front
  // (gentle banks: it runs through the green's column on the map, AP1b)
  creek: { pts: [{ x: -140, z: -50, w: 2.6 }, { x: -90, z: -90, w: 2.8 }, { x: -36, z: -130, w: 3.0 }, { x: -4, z: -170, w: 3.2 }, { x: -30, z: -206, w: 3.2 }, { x: -100, z: -224, w: 3.0 }, { x: -150, z: -236, w: 2.8 }],
    depth: 1.0, bank: 8, lip: 'rock', lipW: 2.2, meander: { amp: 1.5, len: 60, wvar: 0.2, seed: 85 } },
  deepRoughs: [{ cx: 40, cz: -150, rx: 7, rz: 30, rot: -0.1, wob: 0.08, seed: 86 }], // the right, under the trees
  rocks: [{ cx: -70, cz: -160, rx: 6, rz: 5, rot: 0.3, h: 1.2 }], // inside the knee, across the creek
  ob: { x0: -104, x1: 50, z0: -336, z1: 20 },
  forest: { size: [1.0, 1.6], seed: 181, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false, clear: [{ pts: [{ x: 0, z: -10 }, { x: -56, z: -292 }], w: 9 }] },
  // a pine on the right of the lay-up area
  obstacles: [pine(34, -214, 1.2)],
  scenery: {
    eventProps: [TEE_DRESS.bench],
    // the church (MP3b): left of the green, its spire above the trees; it announces the village on hole 9. Out of
    // bounds. In place of the chalet behind the green
    bigProps: [{ id: 'chapel', x: -120, z: -322, turn: 0.8 }],
  },
  intro: alpIntro({
    par: 4, prev: 'alp-07', next: 'alp-09',
    tagline: 'Short and tempting: over the creek\u2019s knee, or round it.',
    steps: [
      'The creek bends into the hole in a sharp knee. The small green sits beyond it, the church on its left.',
      '<b>Safe:</b> an iron out to the right of the knee, then a short iron round it to the green.',
      '<b>Brave:</b> a Driver straight at the flag, over the creek twice: around the green in one.',
      'Short on the Driver line is the creek or the bunker in front of the green.',
    ],
    blurb: 'Edelweiss Peaks, hole 8: a drivable par 4 over a mountain creek.',
  }),
});
