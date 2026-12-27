// Edelweiss Peaks, hole 4 "Talboden" (the valley floor): par 5, about 525 m, down a long valley. Difficulty 2.
// Plan (docs/COURSE_PLAN_ALPINE.md): the course's first par 5. It runs gently down the valley floor between two
// forested slopes. The creek crosses the whole hole on a diagonal at the lay-up zone, then a second fairway runs
// on to a green with a small glacier pond on its left.
// Safe (the default): drive, lay up short of the creek (the lay-up point), then a mid-iron over it to the green.
// Brave: a big drive, then a full wood over the creek to reach the green in two; the pond guards its left.
// The rock gate (MP3d): three boulders at the creek. The left one asks the lay-up for the middle or a high iron, the right
// one asks the brave drive for the left half of the fairway. The safe line and the brave line down the left stay open.
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, pine, bigBoulder, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: 33, z: -527 }; // in the middle of the green's back-right lobe (L18), away from the pond

export default makeAlpHole({
  id: 'alp-04', number: 4, name: 'Edelweiss Peaks · 4', par: 5, difficulty: 2,
  tee: TEE, cup: CUP,
  aimTarget: { x: 4, z: -262 }, // the drive: the middle of the first fairway's landing zone
  layups: [{ x: 2, z: -342 }], // short of the creek, a clear line to the green beyond it
  teePad: { h: 0.6, r: 4.5 },
  // the valley floor falls gently all the way (about 9 m; BC4 shaped-landing check); soft rolls across it
  base: (x, z) => -9 * ss(0, 520, -z) + 0.5 * Math.sin(x / 23 + 0.6) * Math.cos(z / 39) + 0.35 * Math.sin(z / 33 + x / 51),
  hills: [
    { x: -110, z: -200, r: 60, h: 14 },  // the valley's left slope, beyond OB
    { x: 120, z: -470, r: 60, h: 14 },   // the right slope, beyond OB
    { x: 30, z: -590, r: 40, h: 6 },     // the bank behind the green
    { x: -38, z: -170, r: 24, h: 1.8 },  // mounds in the left rough
  ],
  // the clearing: the valley floor, wide at the creek; deep rough at its edge
  land: { pts: [[-16, 18], [16, 18], [34, -40], [48, -120], [56, -220], [62, -320], [76, -400], [80, -470], [66, -540], [32, -566], [-14, -560], [-42, -532], [-52, -470], [-62, -400], [-64, -330], [-56, -230], [-46, -130], [-34, -50], [-22, -10]], deepBand: { w: 7.5, wob: 0.75, seed: 41 } },
  fairwayShapes: [
    // the first fairway: down the valley to the lay-up zone, ending well short of the creek
    { pts: [[-6, -40], [6, -40], [16, -120], [29, -220], [31, -290], [22, -345], [0, -360], [-24, -342], [-30, -280], [-26, -200], [-16, -120]] },
    // beyond the creek: a second fairway leaning right, into the green's open front
    // (owner's sketch, 2026-12-16: it runs on toward the pond on the left)
    { pts: [[-6, -428], [20, -418], [42, -440], [46, -480], [36, -506], [20, -504], [8.5, -492], [-5, -476], [-4, -456]] },
  ],
  // a big bean, front left (by the pond) to back right (the cup); gently tilted toward the pond
  green: { cx: 26, cz: -522, rx: 13, rz: 10, rot: 0.5, wob: 0.07, seed: 42, blend: 0.5, lobes: [{ cx: 19, cz: -516, rx: 7.5, rz: 7 }, { cx: 33, cz: -527, rx: 8, rz: 7.5 }], raise: 0.5,
    contour: (x, z) => 0.011 * (x - 26) - 0.006 * (z + 522) },
  bunkers: [
    // right of the drive zone: a long drive pushed right runs in
    // (owner's sketch: long, about 50 m down the right of the landing zone)
    { cx: 39.5, cz: -262, rx: 7.5, rz: 23, rot: -0.05, wob: 0.1, seed: 43, depth: 1.4, blend: 0.6, lobes: [{ cx: 41, cz: -244, rx: 7.5, rz: 7 }] },
    // right of the second fairway, short of the green: a lay-up or a long second pushed right
    // (owner's sketch: longer, on a diagonal toward the green)
    { cx: 52, cz: -487, rx: 6, rz: 7.5, wob: 0.1, seed: 44, depth: 1.5, blend: 0.6, lobes: [{ cx: 45, cz: -502, rx: 6, rz: 6.5 }] },
    // the feature bunker: a big bowl wrapping the back right of the green
    // (owner's sketch: longer, from the green's right round to its back)
    { cx: 50.5, cz: -534, rx: 6.5, rz: 8, rot: 0.5, wob: 0.1, seed: 45, depth: 1.6, blend: 0.6, lobes: [{ cx: 37, cz: -549, rx: 7, rz: 5 }, { cx: 43.5, cz: -543, rx: 5, rz: 5 }] },
  ],
  // the creek: across the whole valley on a diagonal, from high on the left to low on the right
  // (owner's sketch, 2026-12-16: a much wider mountain stream here, about 12 m across at the edges, 19 m in the middle)
  creek: { pts: [{ x: -100, z: -320, w: 6 }, { x: -50, z: -355, w: 8 }, { x: 0, z: -391, w: 9.5 }, { x: 46, z: -422, w: 8 }, { x: 100, z: -454, w: 6 }],
    depth: 1.1, bank: 6, lip: 'rock', lipW: 2.2, meander: { amp: 2.5, len: 70, wvar: 0.2, seed: 46 } },
  // the glacier pond on the green's left
  // (owner's sketch: bigger, right up to the green's left edge)
  ponds: [{ cx: -9, cz: -511, rx: 15, rz: 11, rot: 0.3, wob: 0.1, seed: 47, depth: 1.8, lip: 'rock', lipW: 2.5, blend: 0.7, lobes: [{ cx: 0, cz: -522, rx: 6, rz: 7 }, { cx: -18, cz: -500, rx: 8, rz: 7 }] }],
  deepRoughs: [
    { cx: -48, cz: -250, rx: 8, rz: 40, rot: 0.05, wob: 0.08, seed: 48 },  // the left rough, under the trees
    { cx: 64, cz: -350, rx: 9, rz: 26, rot: 0.1, wob: 0.08, seed: 49 },    // right of the lay-up zone
  ],
  ob: { x0: -68, x1: 84, z0: -570, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 141, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [
    pine(58, -408, 1.3), // a lone pine by the creek on the right of the crossing: a long second shot pushed right meets it
    // MP3d: the rock gate, both sides of the shot over the creek, on the creek's own diagonal. Left, a big boulder in the
    // stream: from a long lay-up on the left the low 3 Wood hits it, a 5 Iron goes over
    bigBoulder(-5, -389, { turn: 2.4, scale: 1.15 }),
    // right, a big one on the far bank, where the brave 3 Wood is coming down (about 10 m up), its back edge just on the
    // second fairway's corner: a drive down the left half sees the green past it, from the right it stands by the line
    bigBoulder(39, -434, { turn: 5, scale: 1.15, onFairway: true }),
    // and a small one in the stream in front of it
    bigBoulder(27, -409, { turn: 0.5, scale: 0.65 }),
  ],
  scenery: {
    eventProps: [TEE_DRESS.bench],
  },
  intro: alpIntro({
    par: 5, prev: 'alp-03', next: 'alp-05',
    tagline: 'The first par 5: down the valley, over the creek.',
    steps: [
      'The hole runs gently down the valley floor. The creek crosses it on a diagonal at the lay-up zone.',
      '<b>Safe:</b> drive, lay up in the middle short of the creek, then a mid-iron over it.',
      '<b>Brave:</b> a big drive and a full wood over the creek reach the green in two.',
      '<b>The rock gate:</b> drive down the left half and the green is open past the right boulder. Lay up too far left and the left one asks for a high iron.',
      "A small glacier pond guards the green's left. The flag is on the right, away from it.",
    ],
    blurb: 'Edelweiss Peaks, hole 4: a par 5 down an alpine valley.',
  }),
});
