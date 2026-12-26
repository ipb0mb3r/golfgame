// Edelweiss Peaks, hole 9 "Heimweg" (the way home): par 5, about 485 m, the finale. Difficulty 3.
// Plan (docs/COURSE_PLAN_ALPINE.md): the course climbs back up toward the chalets. The creek winds in from the left
// twice: once at the drive zone, once just short of the green, then round the green's left side. The village
// (the church, huts, chalets and the cable car's valley station, MP3a) stands behind the green, with the last green's
// flags (L23) in an arc between. A dry route runs up the right.
// Safe: three shots up the dry right side: a drive to the strip between the river and the long right bunker, a wood
// up the narrow strip right of the river's second bend (a lay-up point), a pitch to a green that tilts toward the
// river. Brave: a big drive, then a full wood over the river's second bend to reach the green in two.
// Owner (2026-12-22): "make the river a lot wider and make the hole harder".
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, pine, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -36, z: -485 }; // in the middle of the green's back-left lobe (L18), beyond the creek's second bend

export default makeAlpHole({
  id: 'alp-09', number: 9, name: 'Edelweiss Peaks · 9', par: 5, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 16, z: -245 }, // the drive: the dry right side of the landing zone
  teeFacing: { x: 16, z: -245 }, // S21: the tee box faces the dry side, so the default drive goes there
  layups: [{ x: 26, z: -436 }], // up the dry strip right of the river's second bend: a clear pitch to the green
  teePad: { h: 0.6, r: 4.5 },
  // a gentle dip through the drive zone, then the climb home up to the green on its rise (a long climb all the way
  // and a big second can't reach in two); soft rolls
  base: (x, z) => -4 * ss(60, 260, -z) + 4 * ss(340, 480, -z) + 0.45 * Math.sin(x / 21 + 0.3) * Math.cos(z / 35) + 0.3 * Math.sin(z / 29 - x / 43),
  hills: [
    { x: -150, z: -485, r: 50, h: 14 },  // the left slope, beyond OB
    { x: 100, z: -495, r: 50, h: 14 },   // the right slope, beyond OB
    { x: -28, z: -555, r: 40, h: 6 },    // the bank behind the green
  ],
  // the clearing: up the valley, wide on the left where the creek winds; deep rough at its edge
  land: { pts: [[-14, 16], [14, 16], [30, -40], [44, -120], [52, -220], [54, -320], [56, -400], [50, -466], [30, -518], [-10, -532], [-48, -528], [-74, -506], [-86, -456], [-96, -400], [-112, -350], [-100, -270], [-78, -190], [-52, -100], [-30, -30]], deepBand: { w: 7.5, wob: 0.75, seed: 91 } },
  // one fairway up the right-centre, past both bends of the creek, then left into the green's front
  fairwayShapes: [{ pts: [[-6, -40], [6, -40], [18, -120], [28, -200], [30, -280], [30, -340], [36, -400], [34, -437], [16, -459], [-10, -469], [-24, -465], [-12, -452], [12, -440], [16, -405], [14, -350], [12, -300], [10, -220], [-4, -140], [-10, -60]] }],
  // a big bean beyond the creek, front right to back left (the flag); the back is a little high
  green: { cx: -28, cz: -479, rx: 13, rz: 10, rot: -0.3, wob: 0.07, seed: 92, blend: 0.5, lobes: [{ cx: -21, cz: -474, rx: 7.5, rz: 7 }, { cx: -36, cz: -485, rx: 8, rz: 7 }], raise: 0.8,
    contour: (x, z) => -0.01 * (z + 479) + 0.022 * (x + 28) },
  bunkers: [
    // the drive zone's right side (owner: harder): a long bunker, so the landing is a strip between it and the river
    { cx: 38, cz: -250, rx: 6, rz: 18, rot: 0.05, wob: 0.1, seed: 99, depth: 1.5, blend: 0.6, lobes: [{ cx: 36, cz: -228, rx: 5, rz: 6 }] },
    // right of the second landing: a lay-up pushed right
    { cx: 42, cz: -378, rx: 6, rz: 11, rot: 0.1, wob: 0.1, seed: 93, depth: 1.4 },
    // the green's front right: the pitch from the lay-up carries it
    { cx: -1, cz: -479, rx: 5, rz: 7, rot: -0.3, wob: 0.1, seed: 94, depth: 1.7 },
    // the back right, under the flags: a pitch hit long
    { cx: -8, cz: -498, rx: 7, rz: 4.5, rot: -0.4, wob: 0.1, seed: 95, depth: 1.6 },
  ],
  // the river (owner, 2026-12-22: "a lot wider", then "twice as wide": about 32-44 m across; its line moved left so
  // the edge facing the fairway and green stays put) winds in from the left twice: at the drive
  // zone and just short of the green, then away left
  // (gentle banks: it runs through the green's column on the map, AP1b)
  creek: { pts: [{ x: -137, z: -130, w: 14 }, { x: -72.5, z: -192, w: 17 }, { x: 1, z: -244, w: 22 }, { x: -62, z: -296, w: 20 }, { x: -114.5, z: -326, w: 17 }, { x: -92.5, z: -376, w: 17 }, { x: -40, z: -408, w: 20 }, { x: -3, z: -421, w: 22 }, { x: -58, z: -446, w: 19 }, { x: -87, z: -478, w: 18 }, { x: -93, z: -520, w: 17 }, { x: -128, z: -560, w: 16 }],
    depth: 1.0, bank: 8, lip: 'rock', lipW: 2.2, meander: { amp: 1.5, len: 60, wvar: 0.2, seed: 96 } },
  deepRoughs: [{ cx: 50, cz: -270, rx: 7, rz: 34, rot: -0.05, wob: 0.08, seed: 97 }], // high on the right, under the trees
  rocks: [{ cx: -70, cz: -240, rx: 6, rz: 5, rot: 0.3, h: 1.2 }, { cx: 44, cz: -150, rx: 5, rz: 4, rot: -0.4, h: 1 }],
  ob: { x0: -116, x1: 60, z0: -536, z1: 20 },
  forest: { size: [1.0, 1.6], seed: 191, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  obstacles: [pine(44, -310, 1.3)],
  scenery: {
    eventProps: [
      TEE_DRESS.bench,
      // the last green (L23): six feather flags in an arc behind and beside it, never in front, and a bench
      { id: 'featherFlag', x: -50, z: -510, turn: 0.5 },
      { id: 'featherFlag', x: -34, z: -518, turn: 0.2 },
      { id: 'featherFlag', x: -16, z: -517, turn: -0.2 },
      { id: 'featherFlag', x: 2, z: -510, turn: -0.5 },
      { id: 'featherFlag', x: 14, z: -496, turn: -0.9 },
      { id: 'featherFlag', x: 20, z: -480, turn: -1.2 },
      { id: 'parkBench', x: 30, z: -464, turn: -2.2 },
    ],
    // the village (MP3a): you have arrived. The church and the huts stand left and behind the green, the chalet right of
    // the flag, never behind it; the log hut, the firewood and the tall chalet greet the second shot. All out of bounds
    bigProps: [
      { id: 'chapel', x: -104, z: -560, turn: 0.5 },
      { id: 'aFrame', x: -134, z: -543, turn: 0.7 },
      { id: 'logHut', x: 4, z: -556, turn: -0.2 },
      { id: 'woodPile', x: 22, z: -552, turn: -0.3 },
      { id: 'chalet', x: -82, z: -594, turn: 0.4 },
      { id: 'chaletTall', x: 56, z: -572, turn: -0.5 },
    ],
    // the cable car's last stretch: it comes in from the right behind the green. The station stands in the gap between the
    // trees, its open front and the arriving cabins toward the approach; the first pylon lifts the cabins over the bank
    cableway: {
      towers: [
        { id: 'valleyStation', x: -50, z: -557 }, { id: 'pylon', x: -22, z: -541 },
        { id: 'pylon', x: 84, z: -530 }, { id: 'pylon', x: 184, z: -530 },
      ],
      cabins: 7,
    },
  },
  intro: alpIntro({
    par: 5, prev: 'alp-08',
    tagline: 'The way home: up the valley to the village.',
    steps: [
      'The last hole climbs back up the valley. A wide river winds in from the left twice, then round the green.',
      '<b>Safe:</b> three shots up the narrow dry strip on the right, between the river and the bunkers.',
      '<b>Brave:</b> a big drive and a full wood over the river\u2019s second bend reach the green in two.',
      'The green tilts toward the river on its left. The flags behind mark the finish. Well played!',
    ],
    blurb: 'Edelweiss Peaks, hole 9: a climbing par 5 home.',
  }),
});
