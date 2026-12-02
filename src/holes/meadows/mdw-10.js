// Buttercup Meadows, hole 10: par 4, about 405 m, the back nine's opener. Difficulty 2.
// Owner's sketch file (2026-12-02, the sketch tool; shapes copied as drawn): the drive goes out to the RIGHT to a fat
// landing zone that starts about 160 m out; two bunkers guard its left edge. The fairway then swings back left and
// wiggles up to a bean green. Owner's slope arrows: the second leg rises a little to a low crest (about 280–335 m),
// so a drive that runs long is fed back into the landing zone, and the ground falls again toward the green. Kept
// gentle (about 2 m in all) so the green stays in view from the landing zone (no blind shots; the aiming camera is
// only 2.6 m up). A big bunker short left of the green; the cup in the green's left lobe beside it.
// Back nine (owner, 2026-12-02): slightly harder than the front nine, still easy as a first course.
// Props (owner): tournament tee dressing; a fenced pasture with 3 cows on a small hill left of the tee, with no trees
// in front of it. Cows must stand outside the OB box grown by 5 m (and the box keeps 40 m around the green), so the
// pasture sits about 58 m left of the tee line instead of the sketch's 20 m. Owner (PR #208): "bring the cows a bit
// more forward so that we can almost see them from the tee box": moved up the hole to about 165 m out, so they are
// about 29° off the tee's aim instead of about 48° (in view in landscape, a small turn left in portrait).
import { makeMdwHole, mdwIntro, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const LAND = { x: 32, z: -200 }; // the drive's landing zone, out to the right
const CUP = { x: 0, z: -400 };   // in the middle of the green's left lobe

export default makeMdwHole({
  id: 'mdw-10', number: 10, name: 'Buttercup Meadows · 10', par: 4, difficulty: 2,
  tee: TEE, cup: CUP,
  aimTarget: { x: 32, z: -195 },
  // the landing zone is out to the right, so the tee box turns a little right to face it (S21)
  teeFacing: { x: 30, z: -200 },
  playLine: [TEE, LAND, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls; the hills shape the second leg
  base: (x, z) => 0.3 * Math.sin(x / 19 + 0.6) * Math.cos(z / 31) + 0.2 * Math.sin(z / 23 + x / 41),
  hills: [
    { x: 36, z: -208, r: 34, h: -0.4 },  // the landing zone sits in a shallow dip (owner's arrow: falls back toward it; deeper breaks BC4)
    { x: 22, z: -305, r: 30, h: 0.6 },   // the low crest of the second leg (owner's arrows: falls both ways)
    { x: -68, z: -168, r: 24, h: 5 },    // the pasture's small hill left of the drive, beyond OB
    { x: 100, z: -200, r: 30, h: 3 },    // a bank beyond the right rough
    { x: 10, z: -366, r: 14, h: -0.8 },  // a soft swale short of the green: the ground falls into it from the crest (owner's arrow)
  ],
  // the sketch's bean: a left lobe (the cup) by the front-left bunker, a right lobe toward the approach; a gentle
  // tilt to the front right, away from the bunker
  green: { cx: 4, cz: -395, rx: 11, rz: 8, rot: 0.78, wob: 0.07, seed: 101, blend: 0.5, raise: 0.6,
    lobes: [{ cx: 0, cz: -400, rx: 6.5, rz: 6.5 }, { cx: 8, cz: -392, rx: 7, rz: 7.5 }],
    contour: (x, z) => -0.014 * (z + 395) - 0.004 * (x - 4) },
  // the clearing, as sketched: narrow by the tee, widening right round the landing zone, then up to the green
  land: { pts: [[-1.2, 13], [-12.4, 7.4], [-14.2, -17.3], [-4.3, -80.5], [-16.7, -115.8], [1.2, -177.1], [-5, -201.9], [0, -236.5], [-14.2, -294.7], [-34.7, -369], [-29.7, -409.9], [0, -428.5], [27.9, -422.9], [46.4, -389.5], [44.6, -361], [49.5, -297.8], [71.2, -227.9], [70, -157.3], [44.6, -88.5], [26.6, -45.8], [19, -2], [11.8, 11.1]],
    deepBand: { w: 8, wob: 0.75, seed: 101 },
    // the view (owner): no tree between the tee and the pasture with its cows
    // (a corridor from the tee out to the pasture; owner, PR #208: it starts right by the tee, so the first pine on
    // the left is gone)
    open: [{ cx: -12, cz: -38, rx: 16, rz: 32, wob: 0.06, seed: 10 }, { cx: -32, cz: -98, rx: 22, rz: 34, wob: 0.06, seed: 11 },
      { cx: -58, cz: -160, rx: 32, rz: 44, wob: 0.06, seed: 12 }] },
  // the sketch's fairway: a fat landing zone on the right, then back left and up to the green
  fairwayShapes: [{ pts: [[17.3, -383.9], [28.5, -357.3], [27.9, -335.6], [35.3, -316.4], [34.1, -290.4], [52.6, -234.7], [52.6, -210.5], [44, -172.8], [39, -162.2], [28.5, -156], [18.6, -157.3], [11.1, -164.7], [12.4, -177.7], [28.5, -209.3], [29.7, -229.7], [24.8, -243.3], [1.9, -264.4], [8.7, -300.3], [-8, -322], [6.2, -346.1], [0.6, -380.2], [11.1, -378.9]] }],
  bunkers: [
    // short left of the green, beside the cup's lobe (the sketch's outline: a long diagonal bowl)
    { cx: -7.4, cz: -379.2, rx: 11, rz: 6.5, rot: 1.0, wob: 0.1, seed: 102, depth: 1.4, blend: 0.5, lobes: [{ cx: -11.5, cz: -386.5, rx: 5.5, rz: 5.5 }, { cx: -1.5, cz: -375, rx: 5, rz: 5 }] },
    // the left edge of the landing zone: a drive pulled left, or a brave one cutting toward the green
    { cx: 18, cz: -208, rx: 13, rz: 6.5, rot: 1.98, wob: 0.12, seed: 103, depth: 1.1, blend: 0.5, lobes: [{ cx: 21.5, cz: -213, rx: 6.5, rz: 6.5 }, { cx: 13, cz: -197, rx: 5, rz: 5 }] },
    { cx: 21.5, cz: -228.5, rx: 7.4, rz: 5.8, rot: 0.4, wob: 0.12, seed: 104, depth: 1.1 },
  ],
  ob: { x0: -45, x1: 81, z0: -438, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 110, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [],
  scenery: {
    // tournament tee (owner): the tent, two feather flags and a bench (the right-front flag would stand in front of the
    // tee, which faces right here, so the back flag instead)
    eventProps: [TEE_DRESS.tent, TEE_DRESS.flagL, TEE_DRESS.flagBack, TEE_DRESS.bench],
    // the pasture on its small hill left of the drive (a closed fence = a pasture); 3 cows (phone budget)
    fences: [{ id: 'railFence', points: [[-51, -140], [-51, -195], [-75, -202], [-88, -175], [-78, -140], [-51, -140]] }],
    bigProps: [
      { id: 'cow', x: -58, z: -158, turn: 0.9, pose: 'graze', pattern: 0 },
      { id: 'cow', x: -64, z: -180, turn: 1.6, pose: 'stand', pattern: 1 },
      { id: 'cow', x: -73, z: -166, turn: 0.4, pose: 'graze', pattern: 2, scale: 0.95 },
    ],
  },
  intro: mdwIntro({
    par: 4, prev: 'mdw-09', next: 'mdw-11',
    tagline: 'The back nine opens: a par 4 out to the right, then back up to the green.',
    steps: [
      'Drive out to the right: the fairway is wide there. Two bunkers guard its left edge.',
      '<b>Safe:</b> the middle of the landing zone, then a mid iron over the low crest to the green.',
      '<b>Brave:</b> a long drive down the left edge, past the bunkers, for a shorter approach. The cup sits by the big bunker short left.',
    ],
    blurb: 'Buttercup Meadows, hole 10: the back nine opens with a par 4 out to the right.',
  }),
});
