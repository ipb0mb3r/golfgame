// Buttercup Meadows, hole 11: par 3, about 205 m, the long par 3. Difficulty 2.
// Owner's sketch file (2026-12-02, the sketch tool): a carry over a strip of deep rough in front of the tee, a fairway
// short of the green, two big bunkers across the green's front with only a narrow gap between them, a pot bunker
// back right, a bean green reaching left, three trees (two right of the green, one left). The sketch played 228 m,
// over the par 3 limit (210 m): the owner picked "A" (shorten it), so every shape is squeezed 10 % lengthwise (z × 0.9);
// widths are as drawn. Owner: "players can get to the green on the first shot, but barely" (and on PR #209: a 3 Wood
// reached it too easily): the green sits up on a rise about 6 m high, so only a full 3 Wood or a Driver at about 90 %
// gets there; anything less finishes in the front bunkers. The safe play is a lay-up on the fairway and a pitch up.
import { makeMdwHole, mdwIntro, oak, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -0.5, z: -205.2 }; // the middle of the green, between its two lobes

export default makeMdwHole({
  id: 'mdw-11', number: 11, name: 'Buttercup Meadows · 11', par: 3, difficulty: 2,
  tee: TEE, cup: CUP,
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls
  base: (x, z) => 0.4 * Math.sin(x / 17 + 0.4) * Math.cos(z / 29) + 0.25 * Math.sin(z / 21 + x / 43),
  hills: [
    { x: 0, z: -205, r: 50, h: 6 },      // the rise (owner, PR #209: "not barely reachable"): the green sits about 6 m up, so it plays about 20 m longer
    { x: 0, z: -240, r: 26, h: 2.6 },    // the bank behind the green (a backdrop, stops some long balls)
    { x: 58, z: -150, r: 24, h: 2.2 },   // banks either side of the approach
    { x: -52, z: -110, r: 24, h: 2.2 },
  ],
  // the sketch's bean: a right lobe facing the tee and a left lobe reaching back left; a little raised, a gentle tilt
  // back to front
  green: { cx: -1.5, cz: -200.6, rx: 16.5, rz: 10.5, rot: 0.73, wob: 0.07, seed: 111, blend: 0.5, raise: 1.2, bank: 1.2,
    // (+ a back lobe, PR #209: a full shot up the rise finishes on the green, not in the rough behind it)
    lobes: [{ cx: 5, cz: -196.2, rx: 9, rz: 8.5 }, { cx: -12, cz: -205.2, rx: 8, rz: 6 }, { cx: -3, cz: -212, rx: 7, rz: 6.5 }],
    contour: (x, z) => -0.012 * (z + 200.6) + 0.003 * (x + 1.5) },
  // the clearing, as sketched (z × 0.9)
  land: { pts: [[-5, 12], [-11, 3], [-25.6, -24.8], [-29.3, -89.5], [-52.4, -137.2], [-34.7, -228.2], [-4.9, -241.9], [37.9, -220.5], [59.7, -184.4], [43.8, -135.5], [24.4, -109.1], [27.5, -29], [24, -9], [15, 0], [6.5, 10]],
    deepBand: { w: 8, wob: 0.75, seed: 111 } },
  // the sketch's fairway short of the green, its top running into the two front bunkers
  fairwayShapes: [{ pts: [[-13.5, -167.4], [-9.8, -167.4], [4.9, -159.7], [18.2, -160.7], [20.7, -159.7], [23.1, -156.3], [23.1, -144.3], [22, -143.3], [11, -131.4], [7.2, -111.4], [6, -107], [1.3, -103], [-8.5, -103], [-11, -104.3], [-15.9, -108], [-20.7, -116.9], [-33.5, -141.3], [-22, -157.5], [-19.5, -162.9]] }],
  bunkers: [
    // across the green's front, left and right, a narrow gap between them: the tee shot must carry them
    { cx: -17.6, cz: -175.6, rx: 12.2, rz: 8.2, rot: 3.11, wob: 0.1, seed: 112, depth: 1.4, blend: 0.5, lobes: [{ cx: -15, cz: -169, rx: 5, rz: 4.5 }] },
    { cx: 10.2, cz: -173.3, rx: 13.6, rz: 9, rot: 2.96, wob: 0.1, seed: 113, depth: 1.4, blend: 0.5 },
    // the pot back right of the green: long and right
    { cx: 10.6, cz: -213, rx: 8.6, rz: 4.8, rot: 0.85, wob: 0.1, seed: 114, depth: 1.5 },
  ],
  // the strip of deep rough in front of the tee: the tee shot carries it (a topped ball stays in it, never a penalty)
  deepRoughs: [{ cx: -0.6, cz: -50.4, rx: 19, rz: 35, wob: 0.1, seed: 115, blend: 0.8 }],
  ob: { x0: -60, x1: 66, z0: -250, z1: 20 },
  forest: { size: [1.0, 1.6], seed: 111, keep: 5, edgeGap: [5, 14], inset: [3, 8], clump: 3, back: false },
  // the sketch's three trees: two right of the green, one left of it
  obstacles: [oak(45.2, -190.4, 1), oak(34.7, -171.7, 1), oak(-27.5, -198.7, 1)],
  scenery: {
    // a bench beside the tee (bench SPEC §4)
    eventProps: [TEE_DRESS.bench],
  },
  intro: mdwIntro({
    par: 3, prev: 'mdw-10',
    tagline: 'A long par 3: over the deep rough to a green guarded by two big bunkers.',
    steps: [
      'The green is about 205 m away, behind two big bunkers with a narrow gap between them.',
      '<b>Brave:</b> the green is up on a rise: only a full 3 Wood or a strong Driver gets there. Short is in the sand.',
      '<b>Safe:</b> lay up on the fairway short of the bunkers, then pitch over them.',
    ],
    blurb: 'Buttercup Meadows, hole 11: a long par 3 over the deep rough.',
  }),
});
