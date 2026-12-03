// Buttercup Meadows, hole 14: par 4, about 420 m, the two terraces. Difficulty 3.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; the owner's "two terraces" idea kept from hole 7): the fairway splits
// ALONG the hole into two levels with a steep bank of rough between them (unlike mdw-04's split across the hole).
// The upper terrace on the left is narrow and rises up the hole to the green's level: a flat lie and a straight look
// in. The lower terrace on the right is wide and safe, but its approach plays uphill over the bank. The green sits on
// the upper level and tilts toward the bank, so an approach from below has to stop on a slope running away.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const LOW = { x: 20, z: -230 };    // the lower terrace: the safe landing zone
const CUP = { x: -28, z: -415 };   // in the green's back-left lobe
const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
// x of the bank's middle, between the terraces: about x = −2, swinging 8 m right by the green (a shelf beside it)
const BANK = z => -2 + 8 * ss(330, 400, -z);
const UP = 4;                      // how much higher the upper terrace is, once fully split

export default makeMdwHole({
  id: 'mdw-14', number: 14, name: 'Buttercup Meadows · 14', par: 4, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 20, z: -225 },
  // the safe landing zone is the lower terrace, right of the line: the tee box turns a little right to face it (S21)
  teeFacing: { x: 20, z: -225 },
  playLine: [TEE, LOW, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // the terraces: left of the bank the ground rises (from about 110 m out to 260 m) to UP m above the right side;
  // the bank itself is about 14 m wide; soft rolls on top
  base: (x, z) => UP * ss(110, 260, -z) * (1 - ss(BANK(z) - 7, BANK(z) + 7, x)) + 0.3 * Math.sin(x / 17 + 0.4) * Math.cos(z / 29) + 0.2 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: -20, z: -495, r: 26, h: 8 },    // the windmill's knoll beyond the green, beyond OB
    { x: 75, z: -250, r: 26, h: 3 },     // a bank beyond the right rough
  ],
  // on the upper level, raised a little so the lower terrace sees its surface (no blind shot); tilts toward the bank
  // (+x) and a little to the front
  green: { cx: -22, cz: -410, rx: 15, rz: 11, rot: -0.3, wob: 0.07, seed: 141, blend: 0.5, raise: 1.2, bank: 1.0,
    lobes: [{ cx: -16, cz: -404, rx: 9, rz: 9 }, { cx: -28, cz: -415, rx: 8, rz: 8 }],
    contour: (x, z) => -0.02 * (x + 22) - 0.005 * (z + 410) },
  land: { pts: [[-13, 18], [13, 18], [30, -40], [52, -120], [62, -200], [62, -300], [50, -360], [30, -400], [12, -430], [-15, -445], [-45, -440], [-60, -410], [-58, -340], [-56, -260], [-50, -180], [-38, -100], [-22, -45], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 141 } },
  fairwayShapes: [
    // the upper terrace: narrow, on the left, running up to the green's front
    { pts: [[-24, -160], [-13, -170], [-11, -230], [-11, -300], [-12, -350], [-13, -392], [-30, -394], [-34, -350], [-34, -300], [-33, -230], [-31, -175]] },
    // the lower terrace: wide, on the right, ending short of the climb to the green
    { pts: [[10, -130], [30, -128], [46, -170], [50, -230], [46, -290], [36, -330], [18, -345], [6, -330], [4, -260], [5, -180]] },
  ],
  bunkers: [
    // the upper terrace's left side at the landing: it narrows the brave line
    { cx: -40, cz: -250, rx: 6, rz: 10, rot: 0.05, wob: 0.12, seed: 142, depth: 1.1 },
    // the lower terrace's right side: a drive pushed right
    { cx: 50, cz: -262, rx: 5.5, rz: 10, rot: -0.1, wob: 0.12, seed: 143, depth: 1.1 },
    // on the shelf short right of the green, at the top of the bank: an approach from below that comes up short
    { cx: -3.5, cz: -389, rx: 5, rz: 8, rot: 0.1, wob: 0.1, seed: 144, depth: 1.9 },
    // the feature bunker behind the green
    { cx: -30, cz: -431, rx: 11, rz: 5.5, rot: -0.2, wob: 0.1, seed: 145, depth: 1.5, blend: 0.5, lobes: [{ cx: -20, cz: -428, rx: 5, rz: 4.5 }] },
  ],
  ob: { x0: -62, x1: 66, z0: -450, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 140, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // two oaks on the bank between the terraces (they mark the split from the tee)
  obstacles: [oak(-2, -195, 0.9), oak(-3, -285, 0.85)],
  scenery: {
    // the aim point: a windmill on the knoll beyond the green
    bigProps: [{ id: 'windmill', x: -20, z: -495, turn: 0.2, scale: 1 }],
  },
  intro: mdwIntro({
    par: 4, prev: 'mdw-13',
    tagline: 'Two terraces: a narrow upper one on the left, a wide lower one on the right.',
    steps: [
      'The fairway splits along the hole, a steep bank between the two levels. The green is on the upper level.',
      '<b>Safe:</b> the wide lower terrace on the right, then an uphill approach over the bank.',
      '<b>Brave:</b> the narrow upper terrace on the left: a flat lie and a straight look at the green. Miss right and you roll down the bank.',
    ],
    blurb: 'Buttercup Meadows, hole 14: a par 4 on two terraces.',
  }),
});
