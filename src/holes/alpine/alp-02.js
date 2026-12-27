// Edelweiss Peaks, hole 2 "Hangweg" (the slope path): par 4, about 360 m, uphill along a side slope. Difficulty 2.
// Plan (docs/COURSE_PLAN_ALPINE.md): the opposite of hole 1. It climbs about 14 m from the tee to a raised green, and
// the whole hole leans: the ground falls from the high left (the valley wall) to the creek at the foot
// of the slope on the far right. The slope feeds every ball right.
// Safe: the high left-centre (the default aim): a flat-ish lie, but the approach must carry the deep bunker guarding the
// front left of the green. Brave: down the right, near the foot of the slope, past the lone pine: the green opens up
// from the right (no bunker in the way), but the slope runs a loose drive on toward the creek.
// The rocky peak (MP3c) stands on the left short of the green: too far left off the tee, it is in the way.
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, pine, crag, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -10, z: -361 }; // in the middle of the green's back-left lobe (L18), the high side

export default makeAlpHole({
  id: 'alp-02', number: 2, name: 'Edelweiss Peaks · 2', par: 4, difficulty: 2,
  tee: TEE, cup: CUP,
  aimTarget: { x: -8, z: -232 }, // the safe landing: the high left-centre
  teePad: { h: 0.6, r: 4.5 },
  // the climb (about 14 m, tee to green) and the side slope falling right toward the creek; soft rolls
  base: (x, z) => 14 * ss(40, 335, -z) - 0.05 * x + 0.45 * Math.sin(x / 21 + 1.1) * Math.cos(z / 37) + 0.3 * Math.sin(z / 31 - x / 47),
  hills: [
    { x: -6, z: -400, r: 30, h: 3 },     // the bank behind the green: the green sits on a shelf in front of it
    { x: -110, z: -250, r: 55, h: 14 },  // the valley wall on the left, beyond OB
    { x: 120, z: -330, r: 45, h: 9 },    // the far bank beyond the creek, beyond OB
  ],
  // the clearing: narrow at the tee, widening right toward the creek, round behind the green; deep rough at its edge
  land: { pts: [[-14, 18], [14, 18], [26, -30], [50, -80], [76, -150], [82, -240], [80, -330], [60, -398], [20, -414], [-24, -406], [-46, -382], [-54, -320], [-58, -240], [-52, -160], [-36, -90], [-22, -30]], deepBand: { w: 7.5, wob: 0.75, seed: 21 } },
  // the fairway (owner's sketch, 2026-12-15): a chute off the tee that swells right early, a waist, the landing zone,
  // then a second swell out to the right toward the creek (the brave side) while the left pinches in; it runs into
  // the green's open front right
  fairwayShapes: [{ pts: [[-5, -40], [6, -40], [13, -100], [33.5, -135.5], [24, -170], [31, -230], [39, -296.5], [33.5, -326.5], [10.5, -342.5], [-9, -341.5], [-14, -320], [-9, -277.5], [-27, -232], [-21, -170], [-12, -100]] }],
  // a raised bean on a shelf, front right to back left; the back is high, so it tilts toward the front and a little right
  green: { cx: -4, cz: -356, rx: 13, rz: 10, rot: -0.4, wob: 0.07, seed: 22, blend: 0.5, lobes: [{ cx: 3, cz: -351, rx: 8, rz: 7 }, { cx: -10, cz: -361, rx: 8.5, rz: 7.5 }], raise: 1.2,
    contour: (x, z) => -0.015 * (z + 356) - 0.006 * (x + 4) },
  bunkers: [
    // the feature bunker: deep, guarding the front left of the green (the safe side's carry)
    { cx: -17, cz: -338.5, rx: 7, rz: 5.5, rot: 0.25, wob: 0.1, seed: 23, depth: 1.7, blend: 0.5, lobes: [{ cx: -27.5, cz: -343, rx: 5, rz: 5 }] },
    // the landing bunker on the high left (owner's sketch: longer, its tail curling in toward the fairway): a pulled
    // drive finds it
    { cx: -35, cz: -219, rx: 6, rz: 11.5, rot: 0.05, wob: 0.1, seed: 24, depth: 1.4, blend: 0.6, lobes: [{ cx: -29.5, cz: -239, rx: 6.5, rz: 7 }] },
  ],
  // the creek at the foot of the slope, far right, all the way up the hole
  creek: { pts: [{ x: 70, z: 36, w: 2.2 }, { x: 60, z: -80, w: 2.6 }, { x: 56, z: -200, w: 3.0 }, { x: 58, z: -300, w: 3.2 }, { x: 66, z: -440, w: 3.4 }],
    depth: 1.2, bank: 5, lip: 'rock', lipW: 2.2, meander: { amp: 3, len: 80, wvar: 0.25, seed: 25 } },
  deepRoughs: [
    { cx: 40, cz: -366, rx: 10, rz: 20, rot: -0.3, wob: 0.08, seed: 26 },  // right of the green, where the slope runs a miss
    { cx: -47, cz: -170, rx: 8, rz: 40, rot: 0.05, wob: 0.08, seed: 27 },  // high on the left, under the trees
  ],
  ob: { x0: -62, x1: 86, z0: -418, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 121, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [
    pine(41, -210, 1.3), // the lone pine on the right of the landing zone: the brave line goes inside it
    // MP3c: the rocky peak, in the rough on the left, about 70 m short of the green. From the middle and the right of the
    // fairway the flag is open past it; from the left edge a full 7 Iron just clears it, a 5 Iron at the flag's power clips
    // its shoulder (at full power it slips past, just right of the top), and a drive pulled into the left rough has to go
    // round. Its long side runs along the hole (turn -1.6), so no stone stands on the fairway
    crag(-17, -292, { turn: -1.6 }),
  ],
  scenery: {
    eventProps: [TEE_DRESS.bench],
    // the lonely hut (MP3b): one A-frame behind the green on the right, in the gap between a pine and the birch as seen
    // from the approach; out of bounds. In place of the two chalets
    bigProps: [{ id: 'aFrame', x: 25, z: -422, turn: -0.3 }],
  },
  intro: alpIntro({
    par: 4, prev: 'alp-01', next: 'alp-03',
    tagline: 'Uphill along a slope. Everything runs right, toward the creek.',
    steps: [
      'The hole climbs to a raised green, and the ground falls from left to right all the way.',
      'The creek runs at the foot of the slope, far right.',
      '<b>Safe:</b> the high left-centre, then an iron over the deep bunker in front of the green.',
      '<b>The rocky peak:</b> too far left off the tee and it stands between you and the flag. Go round it, or high over its shoulder.',
      '<b>Brave:</b> down the right, inside the lone pine: the green opens up, but the slope runs on toward the creek.',
    ],
    blurb: 'Edelweiss Peaks, hole 2: an uphill par 4 along a side slope.',
  }),
});
