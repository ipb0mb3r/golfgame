// Buttercup Meadows, hole 9: par 5, about 520 m, curving LEFT round the lake. Difficulty 3, the front nine's finale.
// Plan (docs/COURSE_PLAN_MEADOW.md) + owner's pick A (2026-11-28, "lakeside finale"): a long sweeping curve left round
// a big lake on the left. The drive goes to a wide fairway on the right, no water in play. Safe: lay up along the
// right shore, then a pitch along the lake's north shore to the green (three shots). Brave: a second shot of about
// 200 m straight over the lake's bay at the green: reach in two; short is wet. Unlike hole 5 the water is on the
// second shot and on the left. The green sits a little raised on a point by the water, the cup in the lobe nearest
// the lake; bunkers on the dry side. Props: two flags beside the green, a windmill across the lake.
import { makeMdwHole, mdwIntro, oak } from './mdw-course.js';

const TEE = { x: 0, z: 0 };
const LAND = { x: 10, z: -250 };   // the drive's landing zone
const LAYUP = { x: -4, z: -415 };  // the safe lay-up, up the right shore
const CUP = { x: -106, z: -405 };  // in the middle of the green's lobe nearest the water

export default makeMdwHole({
  id: 'mdw-09', number: 9, name: 'Buttercup Meadows · 9', par: 5, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 10, z: -240 },
  playLine: [TEE, LAND, LAYUP, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // rolling meadow, falling gently toward the lake on the left
  base: (x, z) => 0.012 * x + 0.5 * Math.sin(x / 21 + 0.9) * Math.cos(z / 33) + 0.3 * Math.sin(z / 24 + x / 43),
  hills: [
    { x: 64, z: -230, r: 30, h: 3.5 },   // a bank beyond the right rough
    { x: -150, z: -440, r: 30, h: 3 },   // the bank behind the green
    { x: -205, z: -330, r: 34, h: 10 },  // the windmill's hill across the lake, beyond OB
  ],
  // a little raised, on a point by the water; a soft tilt toward the lake
  green: { cx: -114, cz: -412, rx: 17, rz: 12, rot: 0.5, wob: 0.07, seed: 91, blend: 0.5, lobes: [{ cx: -106, cz: -405, rx: 10, rz: 9 }, { cx: -122, cz: -419, rx: 10, rz: 9 }], raise: 1.0, bank: 1.0,
    contour: (x, z) => 0.012 * (x + 114) - 0.01 * (z + 412) },
  // the clearing wraps the lake: up the right, round the north shore to the green; deep rough is its edge layer
  land: { pts: [[-13, 18], [13, 18], [24, -40], [38, -120], [48, -200], [50, -280], [42, -360], [30, -430], [4, -462], [-40, -470], [-80, -462], [-112, -448], [-140, -436], [-154, -400], [-150, -340], [-140, -280], [-120, -226], [-92, -190], [-62, -160], [-36, -100], [-22, -40], [-15, -8]], deepBand: { w: 8, wob: 0.75, seed: 91 } },
  // one long blob: narrow off the tee, a wide drive zone, up the right shore to the lay-up, then west along the
  // lake's north shore into the green's front
  fairwayShapes: [{ pts: [[-5, -28], [5, -28], [16, -100], [28, -180], [32, -250], [26, -310], [18, -370], [10, -412], [-6, -434], [-32, -442], [-60, -438], [-84, -428], [-98, -420], [-98, -404], [-80, -412], [-56, -416], [-32, -414], [-18, -402], [-12, -370], [-10, -320], [-16, -280], [-22, -250], [-20, -200], [-10, -120], [-6, -70]] }],
  // the lake on the left: its bay reaches toward the green's front right (the brave carry); a dry apron of about
  // 20 m in front of the green, so a second shot that runs out just short is dry (the default aim is the green)
  ponds: [{ cx: -64, cz: -320, rx: 34, rz: 50, rot: -0.45, wob: 0.08, seed: 92, depth: 2.4, lip: 'rough', lipW: 3, blend: 1.0,
    lobes: [{ cx: -80, cz: -362, rx: 18, rz: 14 }, { cx: -48, cz: -282, rx: 20, rz: 20 }, { cx: -100, cz: -330, rx: 22, rz: 26 }] }],
  bunkers: [
    // the right edge of the drive zone: the price of bailing out right, away from the water
    { cx: 31, cz: -262, rx: 6, rz: 13, rot: 0.05, wob: 0.12, seed: 93, depth: 1.1 },
    // a pot in the lay-up zone (L14): lay up short of it or past it
    { cx: 2, cz: -386, rx: 7, rz: 6.5, wob: 0.12, seed: 94, depth: 1.1 },
    // the dry side of the green: a long bowl behind it and a pot at its back right
    { cx: -135, cz: -437, rx: 12, rz: 5.5, rot: 0.5, wob: 0.1, seed: 95, depth: 1.8, blend: 0.8, lobes: [{ cx: -145, cz: -428, rx: 6, rz: 5 }] },
    { cx: -100, cz: -426, rx: 6.5, rz: 6.5, wob: 0.1, seed: 96, depth: 1.5 },
  ],
  ob: { x0: -160, x1: 56, z0: -476, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 109, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false,
    // the brave carry and the view across the lake stay open
    clear: [{ pts: [{ x: 10, z: -250 }, { x: -106, z: -405 }], w: 14 }] },
  obstacles: [
    // round trees on the lake's grass, never on the brave carry
    oak(-36, -214, 1.15), oak(-48, -206, 0.95), oak(-122, -262, 1.2), oak(-134, -278, 1.0),
    // the right rough of the drive zone
    oak(40, -160, 1.2), oak(44, -174, 0.95),
  ],
  scenery: {
    eventProps: [
      // two flags beside the green (plan), on the dry side
      { id: 'featherFlag', x: -138, z: -400, turn: 1.2 },
      { id: 'featherFlag', x: -112, z: -440, turn: 0.4 },
    ],
    // across the lake: seen from the tee, the drive zone and the brave second shot
    bigProps: [{ id: 'windmill', x: -205, z: -330, turn: 1.3, scale: 1.1 }],
  },
  intro: mdwIntro({
    par: 5, prev: 'mdw-08',
    tagline: 'The finale: a long curve left round the lake, to a green by the water.',
    steps: [
      'The fairway sweeps left round a big lake. The drive has no water in play.',
      '<b>Safe:</b> lay up up the right shore, then a pitch along the lake to the green.',
      '<b>Brave:</b> a big second shot straight over the lake\'s bay reaches in two. Short is wet.',
    ],
    blurb: 'Buttercup Meadows, hole 9: a par 5 curving round the lake.',
  }),
});
