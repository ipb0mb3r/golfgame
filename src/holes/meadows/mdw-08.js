// Buttercup Meadows, hole 8: par 4, about 300 m, round the shoulder of a hill to a hilltop green. Difficulty 3.
// Plan (docs/COURSE_PLAN_MEADOW.md: short, uphill to a hilltop green, the breather) + owner's pick B (2026-11-28,
// "round the shoulder"): the hole curves LEFT and climbs round the side of a hill to the green on its top. Safe: drive
// to the corner on the right and follow the fairway round, a longer pitch up the hill. Brave: straight over the
// hill's shoulder: fly the small wood on it with a full, straight Driver onto the second leg (owner, 2026-11-28: the
// first version's patch of fairway on the shoulder "seems unnatural" and was "way too easy"; his pick A: a clean
// dogleg, more trees in front). Short is in the trees; long or right runs into a bunker on the far edge of the leg. A big, gentle green (a breather after hole 7), the cup in its
// back-left lobe; a deep bunker in the face short right of it, a feature bunker on the left where the hilltop falls
// away. Props: a windmill on the knoll right behind the green (the aim point).
import { makeMdwHole, mdwIntro, oak, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const BEND = { x: 10, z: -170 };
const CUP = { x: -88, z: -264 }; // in the middle of the green's back-left lobe

export default makeMdwHole({
  id: 'mdw-08', number: 8, name: 'Buttercup Meadows · 8', par: 4, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 10, z: -175 },
  playLine: [TEE, BEND, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls; the hill does the climbing
  base: (x, z) => 0.5 * Math.sin(x / 18 + 0.3) * Math.cos(z / 29) + 0.3 * Math.sin(z / 21 + x / 37),
  hills: [
    { x: -88, z: -262, r: 60, h: 10 },   // the hill: its top is the green
    { x: -38, z: -180, r: 26, h: 3.5 },  // its shoulder inside the bend, under the small wood
    { x: 54, z: -212, r: 26, h: 3 },     // a bank beyond the corner (stops through-drives)
    { x: -168, z: -300, r: 28, h: 10 },  // the windmill's knoll beyond the green, beyond OB
  ],
  // big and gentle (a breather): a bean on the hilltop, a soft tilt toward the front right (down the climb, +x)
  green: { cx: -82, cz: -258, rx: 17, rz: 12, rot: 0.75, wob: 0.07, seed: 81, blend: 0.5, lobes: [{ cx: -88, cz: -264, rx: 10, rz: 9 }, { cx: -75, cz: -252, rx: 10, rz: 9 }], raise: 0.3,
    contour: (x, z) => -0.013 * (x + 82) - 0.006 * (z + 258) },
  // the clearing: out to the right round the corner, then west round the hill to its top; deep rough at its edge
  land: { pts: [[-13, 18], [13, 18], [22, -40], [34, -110], [46, -180], [44, -226], [24, -254], [-10, -270], [-40, -288], [-74, -302], [-108, -296], [-126, -268], [-118, -232], [-96, -206], [-49.5, -168], [-30, -124.5], [-36, -64], [-22, -24], [-15, -8]], deepBand: { w: 8, wob: 0.75, seed: 81 } },
  // a clean dogleg: narrow off the tee, a fat landing zone at the corner, then a narrower second leg bending left and
  // climbing west round the hill to the green's front
  fairwayShapes: [{ pts: [[-5, -28], [5, -28], [14, -90], [24, -150], [28, -188], [22, -220], [6, -238], [-16, -248], [-38, -256], [-56, -262], [-64, -262], [-66, -248], [-54, -232], [-36, -224], [-18, -216], [-7, -205], [-3, -182], [-4, -140], [-6, -90]] }],
  bunkers: [
    // the inside of the corner, under the wood: a drive that only half cuts the corner. Owner (2026-11-28): bigger
    // toward the second leg, so switching to the Driver to cut the corner is a real challenge. VG1c (2026-12-23): a bit
    // smaller and 5 m back toward the tee, off the landing spot of a good cut (it caught cuts only a little short, with
    // the wood's oaks in the way of the next shot, so the brave line lost strokes); a clearly short cut still finds it
    { cx: -12, cz: -188, rx: 6.5, rz: 6.5, rot: 0.2, wob: 0.12, seed: 82, depth: 1.1, blend: 0.5, lobes: [{ cx: -9.5, cz: -201, rx: 4.5, rz: 6 }] },
    // the far edge of the second leg: a brave drive that runs long or right
    { cx: -10, cz: -249, rx: 10, rz: 5.5, rot: 0.35, wob: 0.12, seed: 87, depth: 1.1 },
    // the outside of the corner: the safe drive that runs too far
    { cx: 27, cz: -204, rx: 6, rz: 12, rot: -0.3, wob: 0.12, seed: 83, depth: 1.1 },
    // cut into the face right of the climb, short of the back lobe: a pitch that comes up short and right
    { cx: -70, cz: -273, rx: 8, rz: 6, rot: 0.6, wob: 0.1, seed: 84, depth: 1.5 },
    // the feature bunker behind the green, where the hilltop falls away
    { cx: -106, cz: -262, rx: 6, rz: 11, rot: 0.3, wob: 0.1, seed: 85, depth: 1.5 },
  ],
  // owner's sketch file (2026-11-30): a deep-rough band through the wood inside the bend, from the corner to under the
  // hill (lobes fitted to his outline); its ends pulled back to about 8 m from both legs of the fairway (L20, L22)
  deepRoughs: [{ cx: -47.5, cz: -197.5, rx: 18.5, rz: 18.5, wob: 0.06, seed: 86, blend: 0.8, lobes: [{ cx: -64.5, cz: -214, rx: 15, rz: 15 }, { cx: -24.5, cz: -166.5, rx: 13, rz: 13 }, { cx: -40.5, cz: -179.5, rx: 12, rz: 12 }, { cx: -70, cz: -218, rx: 12, rz: 12 }, { cx: -57.5, cz: -205, rx: 16, rz: 16 }, { cx: -32.5, cz: -171.5, rx: 12.5, rz: 12.5 }] }],
  ob: { x0: -134, x1: 54, z0: -310, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 108, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [
    // the small wood on the shoulder, inside the bend (owner: "more trees in front"): the brave drive flies it; kept
    // low (s ≤ 1) so the second leg shows over it from the tee, and off the line to the green
    oak(-22, -158, 0.9), oak(-31, -165, 1.0), oak(-41, -170, 0.9), oak(-19, -172, 0.8),
    oak(-28, -180, 0.95), oak(-38, -186, 0.85), oak(-47, -180, 0.8),
    // under the hill, left of the wood
    oak(-74, -200, 1.15), oak(-78, -212, 0.95),
    // sketch file (2026-11-30): three more on the far side of the wood, by the second leg (the brave drive's left)
    oak(-27, -204.5, 1.0), oak(-38, -220, 1.0), oak(-41.5, -203.5, 1.0),
  ],
  scenery: {
    // owner (2026-11-30: benches on a few holes of the front nine): a bench beside the tee (bench SPEC §4)
    eventProps: [TEE_DRESS.bench],
    // the aim point: a windmill on the knoll beyond the green, in line with the approach from the corner
    bigProps: [{ id: 'windmill', x: -168, z: -300, turn: 1.0, scale: 1.05 }],
  },
  intro: mdwIntro({
    par: 4, prev: 'mdw-07', next: 'mdw-09',
    tagline: 'A short par 4, round the shoulder of a hill to a green on its top.',
    steps: [
      'The fairway curves left and climbs round the hill. The green is on top, under the windmill.',
      '<b>Safe:</b> drive to the corner on the right, then a pitch up the hill.',
      '<b>Brave:</b> fly the edge of the little wood with a full, straight Driver onto the second leg, for a pitch of about 80 m. Left is in the trees, right and long finds the bunker.',
    ],
    blurb: 'Buttercup Meadows, hole 8: a short par 4 climbing round a hill.',
  }),
});
