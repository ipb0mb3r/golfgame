// Edelweiss Peaks, hole 6 "Adlerhorst" (the eagle's nest): par 3, about 195 m, from a cliff-top tee. Difficulty 3.
// Plan (docs/COURSE_PLAN_ALPINE.md): the course's signature par 3. The tee sits on a rock shelf about 20 m above the
// valley floor; below, a two-tier green, the creek running past its right side, the cable car passing on the right
// (MP3a) and the horn peaks behind it: the postcard. The ball hangs in the air a long time, so the wind matters.
// Safe: the big upper tier at the back left, away from the creek (a long putt down the step). Brave: at the flag on
// the lower front-right tier, between the pot bunker and the creek. Short is an apron of fairway at the foot of the
// slope (no trouble); long left is the back bunker.
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: 8, z: -194 }; // in the middle of the lower front-right tier (L18), the creek side

export default makeAlpHole({
  id: 'alp-06', number: 6, name: 'Edelweiss Peaks · 6', par: 3, difficulty: 3,
  tee: TEE, cup: CUP,
  teePad: { h: 1.0, r: 4.5 },
  // the cliff: about 20 m from the tee shelf down to the valley floor (19 m + the tee pad; a bigger drop makes the
  // intro flyover's camera descend faster than tests/views.test.js V4 allows), then flat-ish to the green; soft rolls
  base: (x, z) => -19 * ss(12, 140, -z) + 0.4 * Math.sin(x / 17 + 0.9) * Math.cos(z / 27),
  hills: [
    { x: 0, z: -300, r: 60, h: 18 },     // the slope behind the green, beyond OB
    { x: -40, z: -215, r: 22, h: 2 },    // a bank left of the green
  ],
  // the clearing: the cliff-top tee, down the slope, round the valley floor; deep rough at its edge
  land: { pts: [[-12, 14], [12, 14], [18, -20], [30, -62], [48, -110], [56, -170], [50, -228], [24, -252], [-18, -252], [-46, -232], [-56, -190], [-48, -130], [-30, -70], [-16, -20]], deepBand: { w: 7, wob: 0.75, seed: 61 } },
  // the apron: fairway at the foot of the slope, short of the green (a short shot is safe)
  fairwayShapes: [{ pts: [[-22, -148], [4, -144], [18, -158], [18, -186], [6, -192], [-12, -194], [-24, -180]] }],
  // a two-tier green: the big upper tier at the back left (safe), the lower tier at the front right (the flag)
  green: { cx: -1, cz: -201, rx: 15, rz: 12, rot: 0.5, wob: 0.06, seed: 62, blend: 0.5, lobes: [{ cx: 8, cz: -194, rx: 8.5, rz: 8 }, { cx: -9, cz: -207, rx: 10, rz: 9 }], raise: 0.4,
    contour: (x, z) => 0.55 * ss(-2.5, 2.5, -0.7 * (x - 1) - 0.7 * (z + 200)) + 0.004 * (x + 1) },
  bunkers: [
    // the pot between the lower tier and the creek: the brave shot's danger
    { cx: 22, cz: -188, rx: 4, rz: 5.5, rot: 0.3, wob: 0.1, seed: 63, depth: 1.7 },
    // the back bunker: long left of the upper tier
    { cx: -22, cz: -226, rx: 10, rz: 5, rot: 0.5, wob: 0.1, seed: 64, depth: 1.5, blend: 0.6, lobes: [{ cx: -30, cz: -214, rx: 5, rz: 6 }] },
  ],
  // the creek runs down the valley floor past the green's right
  creek: { pts: [{ x: 70, z: -100, w: 2.4 }, { x: 44, z: -150, w: 2.6 }, { x: 34, z: -200, w: 2.8 }, { x: 40, z: -250, w: 3.0 }, { x: 60, z: -300, w: 3.2 }],
    depth: 1.1, bank: 5, lip: 'rock', lipW: 2.2, meander: { amp: 2, len: 60, wvar: 0.2, seed: 65 } },
  // rock outcrops on the cliff face, either side of the line
  rocks: [{ cx: -28, cz: -64, rx: 7, rz: 5, rot: 0.4, h: 1.4 }, { cx: 26, cz: -80, rx: 6, rz: 5, rot: -0.3, h: 1.2 }],
  deepRoughs: [{ cx: -44, cz: -170, rx: 7, rz: 24, rot: 0.1, wob: 0.08, seed: 66 }], // left of the apron, the bad miss
  ob: { x0: -60, x1: 60, z0: -256, z1: 18 },
  forest: { size: [1.0, 1.6], seed: 161, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [],
  scenery: {
    eventProps: [TEE_DRESS.bench],
    // the cable car passes by (MP3a), right of the shot and beyond the creek; the line is open at both ends.
    // In place of the two chalets
    cableway: { towers: [{ id: 'pylon', x: 78, z: -120 }, { id: 'pylon', x: 55, z: -268 }, { id: 'pylon', x: 50, z: -410 }], cabins: 6 },
  },
  intro: alpIntro({
    par: 3, prev: 'alp-05', next: 'alp-07',
    tagline: 'The eagle\u2019s nest: a long way down to a two-tier green.',
    steps: [
      'The tee sits on a cliff about 20 m above the green. The ball hangs in the air: watch the wind.',
      '<b>Safe:</b> the big upper tier at the back left, away from the creek.',
      '<b>Brave:</b> at the flag on the lower front-right tier, between the pot bunker and the creek.',
      'Short is the apron at the foot of the slope. Long left is the back bunker.',
    ],
    blurb: 'Edelweiss Peaks, hole 6: a cliff-top par 3.',
  }),
});
