// Buttercup Meadows, hole 14: par 4, about 420 m, the shelf. Difficulty 3.
// Back-nine plan (docs/COURSE_PLAN_MEADOW.md; the owner's "two terraces" idea kept from hole 7), then the owner on
// PR #212: "I don't really see the point in the two terraces. What if we would join the two of them together while
// keeping the slope intact": one wide fairway over two levels. Its left side is a high shelf that rises up the hole
// to the green's level (a flat lie and a straight look in); a bank in the middle of the fairway drops about 4 m to the
// low right side, so a drive landing on it is kicked down to the right, and the approach from there plays uphill. The
// green sits on the high level and tilts toward the bank, so an approach from below has to stop on a slope running away.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const LOW = { x: 20, z: -230 };    // the low right side: the safe landing zone
const CUP = { x: -28, z: -415 };   // in the green's back-left lobe
const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
// x of the bank's middle, between the two levels: about x = −2, swinging 8 m right by the green (a shelf beside it)
const BANK = z => -2 + 8 * ss(330, 400, -z);
const UP = 4;                      // how much higher the shelf is than the low side, once fully risen

export default makeMdwHole({
  id: 'mdw-14', number: 14, name: 'Buttercup Meadows · 14', par: 4, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 20, z: -225 },
  // the safe landing zone is the low right side, right of the line: the tee box turns a little right to face it (S21)
  teeFacing: { x: 20, z: -225 },
  playLine: [TEE, LOW, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // the two levels: left of the bank the ground rises (from about 110 m out to 260 m) to UP m above the right side;
  // the bank itself is about 14 m wide; soft rolls on top
  base: (x, z) => UP * ss(110, 260, -z) * (1 - ss(BANK(z) - 7, BANK(z) + 7, x)) + 0.3 * Math.sin(x / 17 + 0.4) * Math.cos(z / 29) + 0.2 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: -20, z: -495, r: 26, h: 8 },    // the bale stack's knoll beyond the green, beyond OB
    { x: 75, z: -250, r: 26, h: 3 },     // a bank beyond the right rough
  ],
  // on the high level, raised a little so the low side sees its surface (no blind shot); tilts toward the bank
  // (+x) and a little to the front
  green: { cx: -22, cz: -410, rx: 15, rz: 11, rot: -0.3, wob: 0.07, seed: 141, blend: 0.5, raise: 1.2, bank: 1.0,
    lobes: [{ cx: -16, cz: -404, rx: 9, rz: 9 }, { cx: -28, cz: -415, rx: 8, rz: 8 }],
    contour: (x, z) => -0.02 * (x + 22) - 0.005 * (z + 410) },
  land: { pts: [[-13, 18], [13, 18], [30, -40], [52, -120], [62, -200], [62, -300], [50, -360], [30, -400], [12, -430], [-15, -445], [-45, -440], [-60, -410], [-58, -340], [-56, -260], [-50, -180], [-38, -100], [-22, -45], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 141 } },
  // one wide fairway over both levels (owner, PR #212), the bank inside it; it narrows up the high left side to the green
  // owner's sketch file (2026-12-04): the fairway's high-shelf side pulled in near the tee, a notch on the low side for
  // its bunker; the slope (the two levels) is unchanged (owner: "the slope where it was")
  fairwayShapes: [{ pts: [[10, -130], [30, -128], [46, -170], [50, -230], [48.5, -262.5], [31.5, -278], [30, -312], [36, -330], [20.5, -349], [6.5, -376], [-7, -378], [-18.5, -391], [-36.5, -396], [-44, -349.5], [-34, -300], [-30, -240.5], [-19, -220.5], [-10, -175.5], [-2.5, -153]] }],
  bunkers: [
    // the shelf's left side at the landing: it narrows the brave line
    { cx: -39, cz: -250, rx: 6, rz: 10, rot: 0.05, wob: 0.12, seed: 142, depth: 1.1 },
    // the low side's right edge, in the fairway's notch (sketch, 2026-12-04): a drive pushed right, or one run long
    { cx: 42.4, cz: -290.8, rx: 18.3, rz: 7, rot: 1.38, wob: 0.1, seed: 143, depth: 1.1 },
    // on the shelf short right of the green, at the top of the bank (sketch: bigger): an approach from below that
    // comes up short
    { cx: -3.7, cz: -391.5, rx: 9.5, rz: 5.5, rot: 1.95, wob: 0.1, seed: 144, depth: 2.1 },
    // the feature bunker behind the green
    { cx: -30, cz: -431, rx: 11, rz: 5.5, rot: -0.2, wob: 0.1, seed: 145, depth: 1.5, blend: 0.5, lobes: [{ cx: -20, cz: -428, rx: 5, rz: 4.5 }] },
  ],
  ob: { x0: -62, x1: 66, z0: -450, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 140, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // an oak on the rough left of the fairway, by the start of the shelf (sketch, 2026-12-04)
  obstacles: [oak(-19.5, -191.5, 1)],
  scenery: {
    // VP3b: the hay is gathered. One bale stack on the knoll beyond the high side, its front to the approach (in
    // place of the windmill, and like it the aim point from the tee)
    bigProps: [{ id: 'baleStack', x: -23.5, z: -471, turn: 0.12, scale: 1.15 }],
  },
  intro: mdwIntro({
    par: 4, prev: 'mdw-13', next: 'mdw-15',
    tagline: 'A wide fairway on two levels: a high shelf on the left, a bank down to the low right side.',
    steps: [
      'The fairway runs over two levels, a bank between them. The green is on the high level.',
      '<b>Safe:</b> the low right side, then an uphill approach over the bank to a green tilting away.',
      '<b>Brave:</b> the high shelf on the left: a flat lie and a straight look at the green. Land on the bank and you roll down to the right.',
    ],
    blurb: 'Buttercup Meadows, hole 14: a par 4 on two levels.',
  }),
});
