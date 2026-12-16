// Edelweiss Peaks, hole 3 "Bachsprung" (the creek jump): par 3, about 155 m, over the creek. Difficulty 2.
// Plan (docs/COURSE_PLAN_ALPINE.md): the course's one forced carry, and a short one. From a tee a few metres up, the
// creek runs diagonally across the hole: far short of the green on the left (a 100 m carry to the bail-out), right up
// against the green's front right (the pin). A wide green, a tall chalet on the hill above it.
// Safe: left of the flag, onto the wide left half of the green or the bail-out patch of fairway short left: an easy
// carry, a long putt or a chip. Brave: straight at the flag in the front-right lobe, just over the water.
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: 12, z: -153 }; // in the middle of the front-right lobe (L18), nearest the creek

export default makeAlpHole({
  id: 'alp-03', number: 3, name: 'Edelweiss Peaks · 3', par: 3, difficulty: 2,
  tee: TEE, cup: CUP,
  teePad: { h: 0.8, r: 4.5 },
  // the tee about 6 m above the creek's dip; the green on a gentle rise beyond it; soft rolls
  base: (x, z) => -6 * ss(15, 110, -z) + 2 * ss(120, 190, -z) + 0.4 * Math.sin(x / 17 + 0.3) * Math.cos(z / 29),
  hills: [
    { x: 6, z: -215, r: 26, h: 3 },      // the bank behind the green: it frames it and stops a long shot
    { x: 10, z: -290, r: 45, h: 14 },    // the tall chalet's hill, beyond OB
    { x: -95, z: -90, r: 40, h: 6 },     // the valley side, left, beyond OB
  ],
  // the clearing: the tee chute, then round around the dip and the green; deep rough at its edge
  land: { pts: [[-14, 16], [14, 16], [30, -30], [58, -70], [72, -138], [62, -196], [30, -226], [-10, -224], [-42, -202], [-58, -152], [-62, -100], [-42, -50], [-20, -10]], deepBand: { w: 7, wob: 0.75, seed: 31 } },
  // the bail-out: a patch of fairway short left of the green, beyond the creek, running up to the green's front left
  fairwayShapes: [{ pts: [[-38, -128], [-16, -122], [0, -134], [-2, -146], [-14, -152], [-32, -148]] }],
  // a wide bean, front right (the pin, by the water) to back left; gentle, a little high at the back left
  green: { cx: 2, cz: -162, rx: 17, rz: 11, rot: -0.45, wob: 0.07, seed: 32, blend: 0.5, lobes: [{ cx: 12, cz: -153, rx: 8.5, rz: 8 }, { cx: -8, cz: -168, rx: 10, rz: 9 }], raise: 0.4,
    contour: (x, z) => -0.007 * (z + 162) - 0.005 * (x - 2) },
  bunkers: [
    // the feature bunker: a long bowl wrapping the back left (a safe shot hit too long)
    { cx: -20, cz: -184, rx: 11, rz: 5.5, rot: -0.5, wob: 0.1, seed: 33, depth: 1.6, blend: 0.6, lobes: [{ cx: -8, cz: -186, rx: 7, rz: 4.5 }] },
    // a pot right of the green, between it and the creek
    { cx: 28, cz: -168, rx: 5, rz: 6, wob: 0.1, seed: 34, depth: 1.5 },
  ],
  // the creek: down from the back right, past the green's right, hard against its front right, then diagonally away
  // across the hole to the left, far short of the bail-out
  creek: { pts: [{ x: 66, z: -240, w: 2.2 }, { x: 50, z: -177, w: 2.4 }, { x: 31, z: -135, w: 2.6 }, { x: 4, z: -110, w: 2.8 }, { x: -34, z: -98, w: 3.0 }, { x: -80, z: -84, w: 3.2 }],
    depth: 1.1, bank: 6, lip: 'rock', lipW: 2.2, meander: { amp: 2, len: 70, wvar: 0.2, seed: 35 } },
  deepRoughs: [{ cx: 58, cz: -120, rx: 9, rz: 24, rot: 0.3, wob: 0.08, seed: 36 }], // beyond the creek, right
  ob: { x0: -64, x1: 76, z0: -228, z1: 20 },
  forest: { size: [1.0, 1.6], seed: 131, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [],
  scenery: {
    eventProps: [TEE_DRESS.bench],
    bigProps: [{ id: 'chaletTall', x: 10, z: -272, turn: 0, scale: 1 }], // on the hill above the green
  },
  intro: alpIntro({
    par: 3, prev: 'alp-02', next: 'alp-04',
    tagline: 'Jump the creek. Short on the left, tight on the right.',
    steps: [
      'The creek runs diagonally across the hole: far short of the green on the left, right up against it on the right.',
      '<b>Safe:</b> left of the flag. The wide left half of the green, or the fairway short left, is an easy carry.',
      '<b>Brave:</b> straight at the flag, just over the water on the front right.',
      'Too long on the left finds the bunker behind the green.',
    ],
    blurb: 'Edelweiss Peaks, hole 3: a par 3 over a mountain creek.',
  }),
});
