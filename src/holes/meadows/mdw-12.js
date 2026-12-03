// Buttercup Meadows, hole 12: par 5, about 540 m, across the lake. Difficulty 3.
// Owner's sketch file (2026-12-02, the sketch tool; shapes copied as drawn): the tee sits high; the drive goes down the
// slope (owner's arrow) and left to a first fairway that ends at a lake running right across the clearing. The second
// shot carries the lake (about 25 m of water) onto a long second fairway that swings back right up to the green, a row
// of trees along its right side. Bunkers either side of the green. Two windmills on the hills beyond the left OB.
// The sketch's lake runs far past the clearing on both sides; here it fills the clearing's width with rough at both
// ends (water beyond the clearing would be out of bounds anyway). A drive that runs too long finds the water: the
// default tee shot is a lay-up to the first fairway.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const DRIVE = { x: -55, z: -165 };  // the first fairway, short of the lake
const LAYUP = { x: -60, z: -360 };  // the second fairway, over the lake
const CUP = { x: 4, z: -516.9 };
const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

export default makeMdwHole({
  id: 'mdw-12', number: 12, name: 'Buttercup Meadows · 12', par: 5, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: DRIVE,
  // the first fairway is down and left, so the tee box turns to face it (S21: straight ahead is the lake)
  teeFacing: { x: -50, z: -165 },
  // X63: the default second shot from the first fairway aims over the lake to the second fairway
  layups: [LAYUP],
  playLine: [TEE, DRIVE, LAYUP, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // the owner's arrow: the tee sits high and the ground falls about 7 m to the first fairway, then rolls gently
  base: (x, z) => 7 * (1 - ss(15, 150, -z)) + 0.4 * Math.sin(x / 19 + 0.5) * Math.cos(z / 31) + 0.25 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: -72, z: -218, r: 40, h: -1.2 },   // the lake sits in the low ground
    { x: -175, z: -350, r: 30, h: 10 },    // the windmills' hills beyond the left OB
    { x: -175, z: -492, r: 30, h: 9 },
    { x: 10, z: -545, r: 26, h: 2.4 },     // the bank behind the green (a backdrop)
  ],
  // the sketch's green: a big rounded green, the cup in its back-left lobe; a gentle tilt to the front
  green: { cx: 2.5, cz: -510, rx: 13, rz: 11, rot: 1.74, wob: 0.07, seed: 121, blend: 0.5, raise: 0.4,
    lobes: [{ cx: 6, cz: -506, rx: 9, rz: 9 }, { cx: 2, cz: -517, rx: 8, rz: 7 }],
    contour: (x, z) => -0.012 * (z + 510) - 0.004 * (x - 2.5) },
  // the clearing, as sketched
  land: { pts: [[5.2, 34.5], [-19, 18.4], [-33.9, -36.2], [-82.8, -83.4], [-109.2, -166.7], [-140.9, -237.5], [-121.9, -363.4], [-65.5, -468.6], [-47.1, -534.7], [-13.2, -560], [32.8, -552], [53.5, -513.5], [52.3, -461.7], [17.8, -436.4], [-0.6, -345], [-15.5, -297.3], [-17.8, -212.7], [-14.4, -119], [23.6, -65], [37.4, 17.3]],
    deepBand: { w: 8, wob: 0.75, seed: 121 } },
  // the sketch's two fairways: the first short of the lake, the second from the lake up to the green
  fairwayShapes: [
    { pts: [[-65, -204.7], [-58.1, -204.7], [-47.7, -201.2], [-37.9, -196.1], [-34.5, -190.9], [-34.5, -184], [-31, -173.6], [-32.8, -134.5], [-37.9, -128.2], [-46, -123], [-52.9, -123], [-59.8, -128.2], [-80.5, -177.1], [-80.5, -190.9], [-78.8, -194.3], [-71.9, -201.2]] },
    { pts: [[-13.8, -503.7], [-8.6, -503.7], [4.6, -491.6], [-5.7, -480.1], [-25.9, -442.7], [-36.2, -401.9], [-36.2, -374.3], [-44.8, -343.8], [-49.4, -308.2], [-49.4, -288.1], [-41.4, -236.9], [-47.7, -230], [-63.2, -230], [-83.9, -238.6], [-95.4, -253.6], [-95.4, -315.1], [-77, -359.4], [-58.1, -423.8], [-39.7, -469.8], [-31, -487]] },
  ],
  // the lake right across the clearing (the sketch's outline inside the clearing), a lip of rough round it
  ponds: [{ cx: -72, cz: -216, rx: 46, rz: 12, rot: 0.12, wob: 0.08, seed: 122, depth: 2.2, lip: 'rough', lipW: 3, blend: 1.0,
    lobes: [{ cx: -108, cz: -224, rx: 13, rz: 12 }, { cx: -36, cz: -210, rx: 11, rz: 10 }] }],
  bunkers: [
    // either side of the green (the sketch's outlines)
    { cx: -16.5, cz: -523.2, rx: 11.7, rz: 5.9, rot: 2.02, wob: 0.1, seed: 123, depth: 1.4, blend: 0.5 },
    { cx: 23.1, cz: -514.1, rx: 13.7, rz: 4.4, rot: 1.45, wob: 0.1, seed: 124, depth: 1.4, blend: 0.5 },
  ],
  ob: { x0: -145, x1: 60, z0: -565, z1: 38 },
  forest: { size: [1.0, 1.6], seed: 120, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // the sketch's row of trees along the right of the second fairway, framing the green
  obstacles: [oak(-31, -255.5, 1), oak(-45, -295, 1), oak(-32, -336, 1), oak(-29, -395.5, 1), oak(-10.5, -458, 1), oak(17, -477, 1)],
  scenery: {
    // two windmills on the hills beyond the left OB (the sketch's landmarks; the second moved out past the OB line)
    bigProps: [
      { id: 'windmill', x: -175, z: -350, turn: 1.2, scale: 1 },
      { id: 'windmill', x: -175, z: -492, turn: 1.0, scale: 1 },
    ],
  },
  intro: mdwIntro({
    par: 5, prev: 'mdw-11', next: 'mdw-13',
    tagline: 'A par 5 across the lake: down from a high tee, over the water, up to the green.',
    steps: [
      'Drive down the hill to the fairway on the left. Too long is in the lake.',
      '<b>Second shot:</b> carry the lake (about 25 m of water) onto the long second fairway.',
      '<b>Third:</b> up to the green, the trees on the right and a bunker either side.',
    ],
    blurb: 'Buttercup Meadows, hole 12: a par 5 across the lake.',
  }),
});
