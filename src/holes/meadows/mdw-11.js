// Buttercup Meadows, hole 11: par 3, about 228 m, the long par 3. Difficulty 2.
// Owner's sketch file (2026-12-02, the sketch tool): a carry over a strip of deep rough in front of the tee, a fairway
// short of the green, two big bunkers across the green's front with only a narrow gap between them, a pot bunker
// back right, a bean green reaching left, three trees (two right of the green, one left). Built at the sketch's full
// 228 m (owner rule L24, PR #209: the par 3 limit is now 230 m). Owner: "players can get to the green on the first shot,
// but barely" (and on PR #209: a 3 Wood reached it too easily): the green sits up on a gentle rise (about 2 m), so a full 3 Wood
// comes up short and only a strong Driver gets there. The safe play is a lay-up on the fairway and a pitch up.
// VP4a (2026-12-26, owner's pick): the hollow log, the only one on the course, lies where the left front bunker was. A ball
// that comes up short on the left meets the log, on the right the bunker; the gap between them is the line to the flag.
import { makeMdwHole, mdwIntro, oak, hollowLog, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -0.5, z: -228 }; // the middle of the green, between its two lobes

export default makeMdwHole({
  id: 'mdw-11', number: 11, name: 'Buttercup Meadows · 11', par: 3, difficulty: 2,
  tee: TEE, cup: CUP,
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls
  base: (x, z) => 0.4 * Math.sin(x / 17 + 0.4) * Math.cos(z / 29) + 0.25 * Math.sin(z / 21 + x / 43),
  hills: [
    { x: 0, z: -228, r: 55, h: 2 },      // the rise (owner, PR #209: "not barely reachable"): a full 3 Wood stops on the front fringe
    { x: 0, z: -266, r: 26, h: 2.6 },    // the bank behind the green (a backdrop, stops some long balls)
    { x: 58, z: -167, r: 24, h: 2.2 },   // banks either side of the approach
    { x: -52, z: -122, r: 24, h: 2.2 },
  ],
  // the sketch's bean: a right lobe facing the tee and a left lobe reaching back left; a little raised, a gentle tilt
  // back to front
  green: { cx: -1.5, cz: -222.9, rx: 16.5, rz: 11, rot: 0.73, wob: 0.07, seed: 111, blend: 0.5, raise: 1.2, bank: 1.2,
    // (+ a back lobe, PR #209: a full shot up the rise finishes on the green, not in the rough behind it)
    lobes: [{ cx: 5, cz: -218, rx: 9, rz: 9 }, { cx: -12, cz: -228, rx: 8, rz: 6.5 }, { cx: -3, cz: -235.5, rx: 7, rz: 6.5 }],
    contour: (x, z) => -0.012 * (z + 222.9) + 0.003 * (x + 1.5) },
  // the clearing, as sketched
  land: { pts: [[-5, 12], [-11, 3], [-25.6, -27.5], [-29.3, -99.4], [-52.4, -152.5], [-34.7, -253.6], [-4.9, -268.8], [37.9, -245], [59.7, -204.9], [43.8, -150.6], [24.4, -121.2], [27.5, -32.2], [24, -10], [15, 0], [6.5, 10]],
    deepBand: { w: 8, wob: 0.75, seed: 111 } },
  // the sketch's fairway short of the green, its top running up to the log and the front bunker
  fairwayShapes: [{ pts: [[-13.5, -186], [-9.8, -186], [4.9, -177.4], [18.2, -178.6], [20.7, -177.4], [23.1, -173.7], [23.1, -160.3], [22, -159.2], [11, -146], [7.2, -123.8], [6, -118.9], [1.3, -114.5], [-8.5, -114.5], [-11, -115.9], [-15.9, -120], [-20.7, -129.9], [-33.5, -157], [-22, -175], [-19.5, -181]] }],
  bunkers: [
    // across the green's front right (the log guards the front left)
    { cx: 10.2, cz: -192.6, rx: 13.6, rz: 10, rot: 2.96, wob: 0.1, seed: 113, depth: 1.4, blend: 0.5 },
    // the pot back right of the green: long and right
    { cx: 12.6, cz: -238.4, rx: 8.6, rz: 4.8, rot: 0.85, wob: 0.1, seed: 114, depth: 1.5 },
  ],
  // the strip of deep rough in front of the tee: the tee shot carries it (a topped ball stays in it, never a penalty)
  deepRoughs: [{ cx: -0.6, cz: -56, rx: 19, rz: 39, wob: 0.1, seed: 115, blend: 0.8 }],
  ob: { x0: -60, x1: 66, z0: -276, z1: 20 },
  forest: { size: [1.0, 1.6], seed: 111, keep: 5, edgeGap: [5, 14], inset: [3, 8], clump: 3, back: false },
  // the sketch's three trees: two right of the green, one left of it
  // the hollow log (VP4a): its right end stays 6 m left of the line to the flag, so the flag is open from the tee. A few metres
  // nearer the tee than the old bunker: a tee shot that is long enough flies well over it, only a short one hits it. (4 m
  // farther back, good drives clipped its top and flew on out of bounds.)
  obstacles: [oak(45.2, -211.6, 1), oak(34.7, -190.8, 1), oak(-27.5, -220.8, 1), hollowLog(-14, -188, { turn: 0.3 })],
  scenery: {
    // a bench beside the tee (bench SPEC §4)
    eventProps: [TEE_DRESS.bench],
  },
  intro: mdwIntro({
    par: 3, prev: 'mdw-10', next: 'mdw-12',
    tagline: 'A long par 3: over the deep rough to a green guarded by a hollow log and a big bunker.',
    steps: [
      'The green is about 228 m away, up on a rise. A big hollow log lies short of it on the left, a big bunker on the right.',
      '<b>Brave:</b> only a strong Driver gets there. Short on the right is sand; short on the left bounces off the log.',
      '<b>Safe:</b> lay up on the fairway, then pitch between the log and the bunker.',
    ],
    blurb: 'Buttercup Meadows, hole 11: a long par 3 over the deep rough, past the hollow log.',
  }),
});
