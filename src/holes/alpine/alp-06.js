// Edelweiss Peaks, hole 6 "Adlerhorst" (the eagle's nest): par 3, about 200 m, from a cliff-top tee. Difficulty 3.
// Plan (docs/COURSE_PLAN_ALPINE.md): the course's signature par 3, with its real cliff since MP4b. In front of the tee a
// grassy ledge, then a sheer edge with a rock wall in front of it, the valley floor 25 m below; there a two-tier green, the
// creek running past its right side, the cable car passing on the right (MP3a) and the horn peaks behind it: the postcard.
// The ball hangs in the air a long time, so the wind matters. The wall is seen looking back from the green.
// Safe: the big upper tier at the back left, away from the creek (a long putt down the step). Brave: at the flag on
// the lower front-right tier, between the pot bunker and the creek. Short is a long apron of fairway (no trouble); long
// left is the back bunker. A topped ball stays on the ledge, or drops behind the wall and rolls out through a gap in it.
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, cliff, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 5 }; // 5 m back: with the higher drop the game still picks the 5 Iron (the 7 Iron's default aim ends 45 m short)
const CUP = { x: 8, z: -194 }; // in the middle of the lower front-right tier (L18), the creek side

// THE CLIFF (MP4b), all in metres in front of the tee (d) and to the side (x)
const LEDGE = 6.5, WALL = 18.5;                                   // the two drops: to the ledge, then sheer to the valley (25 m)
const EDGE = 26, FOOT = 28;                                       // the sheer edge, and where the ground behind the wall starts
const ROCKS_AT = 38, SIDE = 35, GAP = 16.5;                       // the wall's middle; its side pieces; the two gaps between the pieces
// The ground under and behind the wall is a sloping rock floor: a ball that drops behind the wall rolls along it to the nearest
// gap, and out to the front. FALL = toward the gap, OUT = out to the front, BACK = what keeps it off the stones on the way.
// MP4c: in the gaps the floor goes down DIG steeper, as a wide shallow channel (all of it within 2 m of the gap's middle, nothing
// 25 m away) that levels out in front of the wall: about 25 % with OUT and the soft rolls. The rock's friction holds a ball back
// up to 26 %; at the 20 % of before a slow one crept for many seconds. Under the stones all together stays below the 35 % a rock may
// stand on. Touchy: small changes here leave more balls behind the wall (tests/alpine.test.js "no weak tee shot gets stuck").
const FALL = 0.133, OUT = 0.154, BACK = 0.13, DIG = 0.071; // m down (BACK: up) per m
const LIFT = 0.7;                                           // m, so that the rocks stand about as high as before the channel
const ahead = z => TEE.z - z;
const rockFloor = (x, d) => {
  const e = Math.abs(Math.abs(x) - GAP), off = Math.min(Math.max(0, e - 0.7), 19), q = Math.max(d, FOOT); // e, off = m from the nearest gap
  const channel = DIG * Math.min(Math.max(0, d - FOOT), 18.5) * (1 - ss(46.5, 70, d)) * (1 - Math.min(Math.max(0, e - 2) / 23, 1));
  return OUT * Math.max(0, 48.39 - q) + (FALL * off + BACK * Math.min(q - FOOT, 8) * Math.min(off / 21, 1)) * ss(120, 38, d) + LIFT * ss(84, 46.5, d) - channel;
};

export default makeAlpHole({
  id: 'alp-06', number: 6, name: 'Edelweiss Peaks · 6', par: 3, difficulty: 3,
  tee: TEE, cup: CUP, teeFacing: CUP, // the default aim is at the flag's line: the short tee shot then ends 29 m from it, not 31
  flyoverFrom: { x: -14, z: -150 }, // X80: the opening flight starts here in the valley, looking back up at the wall
  teePad: { h: 1.0, r: 4.5 },
  // the ledge, the sheer edge, the valley floor (then flat-ish to the green); soft rolls
  base: (x, z) => -LEDGE * ss(10, 21, ahead(z)) - (WALL - rockFloor(x, ahead(z))) * ss(EDGE, FOOT + 0.2, ahead(z)) + 0.4 * Math.sin(x / 17 + 0.9) * Math.cos(z / 27),
  hills: [
    { x: 0, z: -300, r: 60, h: 18 },     // the slope behind the green, beyond OB
    { x: -40, z: -215, r: 22, h: 2 },    // a bank left of the green
  ],
  // the clearing: the cliff-top tee and the ledge, as wide as the wall, round the valley floor; deep rough at its edge
  land: { pts: [[-12, TEE.z + 14], [12, TEE.z + 14], [34, TEE.z - 12], [53, TEE.z - 28], [55, -62], [50, -110], [56, -170], [50, -228], [24, -252], [-18, -252], [-46, -232], [-56, -190], [-48, -130], [-55, -62], [-53, TEE.z - 28], [-34, TEE.z - 12]], deepBand: { w: 7, wob: 0.75, seed: 61 } },
  // the apron: fairway on the valley floor, short of the green (a short shot is safe; the default tee shot ends on it)
  fairwayShapes: [{ pts: [[-22, -134], [4, -130], [18, -146], [18, -186], [6, -192], [-12, -194], [-24, -180]] }],
  // a two-tier green: the big upper tier at the back left (safe), the lower tier at the front right (the flag)
  green: { cx: -1, cz: -201, rx: 15, rz: 12, rot: 0.5, wob: 0.06, seed: 62, blend: 0.5, lobes: [{ cx: 8, cz: -194, rx: 8.5, rz: 8 }, { cx: -9, cz: -207, rx: 10, rz: 9 }], raise: 0.4,
    contour: (x, z) => 0.55 * ss(-2.5, 2.5, -0.7 * (x - 1) - 0.7 * (z + 200)) + 0.004 * (x + 1) },
  bunkers: [
    // the pot between the lower tier and the creek: the brave shot's danger
    { cx: 22, cz: -188, rx: 4, rz: 5.5, rot: 0.3, wob: 0.1, seed: 63, depth: 1.7 },
    // the back bunker: long left of the upper tier
    { cx: -22, cz: -226, rx: 10, rz: 5, rot: 0.5, wob: 0.1, seed: 64, depth: 1.5, blend: 0.6, lobes: [{ cx: -30, cz: -214, rx: 5, rz: 6 }] },
  ],
  // the creek runs down the valley floor past the green's right
  creek: { pts: [{ x: 70, z: -100, w: 2.4 }, { x: 44, z: -150, w: 2.6 }, { x: 34, z: -200, w: 2.8 }, { x: 40, z: -250, w: 3.0 }, { x: 60, z: -300, w: 3.2 }],
    depth: 1.1, bank: 5, lip: 'rock', lipW: 2.2, meander: { amp: 2, len: 60, wvar: 0.2, seed: 65 } },
  rocks: [
    // the sheer edge and the floor behind the wall, bare rock so that no ball stays there; and out through the two gaps
    { cx: 0, cz: TEE.z - 34, rx: 110, rz: 8.4, h: 0 }, { cx: -GAP, cz: TEE.z - 40, rx: 3.5, rz: 13.5, h: 0 }, { cx: GAP, cz: TEE.z - 40, rx: 3.5, rz: 13.5, h: 0 },
    // outcrops on the valley floor, either side of the line
    { cx: -28, cz: -64, rx: 7, rz: 5, rot: 0.4, h: 1.4 }, { cx: 26, cz: -80, rx: 6, rz: 5, rot: -0.3, h: 1.2 },
  ],
  deepRoughs: [{ cx: -44, cz: -170, rx: 7, rz: 24, rot: 0.1, wob: 0.08, seed: 66 }], // left of the apron, the bad miss
  ob: { x0: -62, x1: 62, z0: -256, z1: TEE.z + 18 },
  forest: { size: [1.0, 1.6], seed: 161, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // the rock wall, its front to the green. The middle piece is smaller: it stands on the line to the flag
  obstacles: [cliff(-SIDE, TEE.z - ROCKS_AT, { turn: Math.PI, scale: 1.15 }), cliff(0, TEE.z - ROCKS_AT, { turn: Math.PI, scale: 0.85 }), cliff(SIDE, TEE.z - ROCKS_AT, { turn: Math.PI, scale: 1.15 })],
  scenery: {
    eventProps: [{ ...TEE_DRESS.bench, z: TEE_DRESS.bench.z + TEE.z }],
    // the cable car passes by (MP3a), right of the shot and beyond the creek; the line is open at both ends.
    // In place of the two chalets
    cableway: { towers: [{ id: 'pylon', x: 78, z: -120 }, { id: 'pylon', x: 55, z: -268 }, { id: 'pylon', x: 50, z: -410 }], cabins: 6 },
  },
  intro: alpIntro({
    par: 3, prev: 'alp-05', next: 'alp-07',
    tagline: 'The eagle\u2019s nest: a long way down to a two-tier green.',
    steps: [
      'The tee sits on a cliff almost 30 m above the green. The ball hangs in the air: watch the wind.',
      '<b>Safe:</b> the big upper tier at the back left, away from the creek.',
      '<b>Brave:</b> at the flag on the lower front-right tier, between the pot bunker and the creek.',
      'Short is a long apron of fairway. Long left is the back bunker.',
    ],
    blurb: 'Edelweiss Peaks, hole 6: a cliff-top par 3.',
  }),
});
