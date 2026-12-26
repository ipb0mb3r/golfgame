// Edelweiss Peaks, hole 1 "Schuss": par 4, about 380 m, downhill, bending gently left. Difficulty 2 (the hole study's label), the opener.
// Plan (docs/COURSE_PLAN_ALPINE.md): the course starts with its postcard. The tee sits on a shelf about 20 m above the
// valley; the fairway runs straight down the slope to a fat, flat landing zone, then bends left to a green on a low
// shelf below a wooded hill. The cable car that brought you up runs down the right side (MP3a). The mountain creek (the course's signature) runs down the whole left side
// in a rocky channel, on the inside of the bend, and slips past the green's left.
// Safe: the default drive to the flat at the foot of the hill: an iron approach that must carry the bunker guarding the
// front right of the green. Brave: a full Driver flies about 340 m down the drop; aimed down the left, by the creek
// and past the big spruce on the inside corner, it reaches the bend and leaves a wedge up the length of the green.
// Straight on, it runs through into the run-through bunker or the rough beyond (never a penalty).
// — Agent: course-designer
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, pine, TEE_DRESS } from './course.js';

const TEE = { x: 0, z: 0 };
const CUP = { x: -56, z: -382 }; // in the middle of the green's back lobe (L18)

export default makeAlpHole({
  id: 'alp-01', number: 1, name: 'Edelweiss Peaks · 1', par: 4, difficulty: 2,
  tee: TEE, cup: CUP,
  aimTarget: { x: -6, z: -270 }, // the safe landing: the right half of the flat landing zone
  teePad: { h: 1.0, r: 4.5 },
  // the drop: about 20 m from the tee shelf down to the flat landing zone, then gentle rolls to the green;
  // the valley's sides rise away from the hole (left beyond the creek, right toward the cable car)
  base: (x, z) => -20 * ss(22, 225, -z) + 0.5 * Math.sin(x / 19 + 0.4) * Math.cos(z / 33) + 0.3 * Math.sin(z / 27 + x / 45),
  hills: [
    { x: 42, z: -120, r: 30, h: 3 },     // the right side of the slope rises: the valley wall
    { x: 52, z: -260, r: 26, h: 2.2 },   // mounds right of the landing zone (feed back toward the fairway)
    { x: -120, z: -200, r: 40, h: 6 },   // the far bank beyond the creek, beyond OB
    { x: -50, z: -470, r: 50, h: 12 },   // the hill behind the green, beyond OB
    { x: 100, z: -330, r: 40, h: 10 },   // the hill on the right, beyond OB
  ],
  // the clearing: narrow at the tee shelf, opening down the slope, wide around the landing zone and the creek, then
  // round behind the green. Deep rough (L20) is the layer at its edge.
  land: { pts: [[-14, 18], [14, 18], [20, -30], [32, -90], [46, -160], [54, -230], [46, -290], [26, -330], [10, -372], [-6, -410], [-40, -422], [-82, -416], [-108, -386], [-110, -330], [-94, -262], [-82, -180], [-76, -100], [-62, -40], [-28, -6]], deepBand: { w: 7.5, wob: 0.75, seed: 11 } },
  // the fairway as an outline: narrow down the slope, a fat landing zone at the foot of it, a lean left through the
  // bend, a pinch, then it opens into the front of the green
  fairwayShapes: [{ pts: [[6, -42], [13, -100], [24, -170], [30, -230], [26, -272], [10, -300], [-10, -326], [-28, -350], [-44, -358], [-54, -346], [-42, -316], [-34, -294], [-30, -268], [-28, -230], [-22, -170], [-12, -100], [-6, -42]] }],
  // a long bean on a low shelf, lying along the brave line (front right to back left); the back is a little high, so
  // approaches check up and putts from the front run uphill
  green: { cx: -50, cz: -372, rx: 12, rz: 17, rot: 0.3, wob: 0.07, seed: 12, blend: 0.5, lobes: [{ cx: -44, cz: -360, rx: 10, rz: 9 }, { cx: -56, cz: -383, rx: 10, rz: 9 }], raise: 0.5,
    contour: (x, z) => -0.010 * (z + 372) + 0.004 * (x + 50) },
  bunkers: [
    // the feature bunker: a big bowl guarding the front right of the green (the safe side's carry)
    { cx: -22, cz: -362, rx: 6.5, rz: 11, rot: -0.35, wob: 0.1, seed: 13, depth: 1.6, blend: 0.5, lobes: [{ cx: -25, cz: -376, rx: 5, rz: 5 }] },
    // the run-through: a full drive straight down the hill runs past the bend into sand (or the deep rough beyond)
    { cx: 7, cz: -318, rx: 7.5, rz: 5.5, rot: 0.5, wob: 0.1, seed: 14, depth: 1.3 },
  ],
  // the mountain creek: down the whole left side in a rocky channel, on the inside of the bend, past the green's left
  creek: { pts: [{ x: -62, z: 34, w: 2.2 }, { x: -56, z: -60, w: 2.4 }, { x: -50, z: -150, w: 2.8 }, { x: -52, z: -230, w: 3.0 }, { x: -62, z: -300, w: 3.2 }, { x: -86, z: -360, w: 3.4 }, { x: -96, z: -460, w: 3.6 }],
    depth: 1.0, bank: 8, lip: 'rock', lipW: 2.2, meander: { amp: 3, len: 80, wvar: 0.25, seed: 15 } },
  // the bad side: deep rough across the creek, merged into the edge layer
  // and beyond the run-through bunker, where a full drive straight down the hill ends: a punch-out
  deepRoughs: [{ cx: -86, cz: -215, rx: 9, rz: 50, rot: 0.05, wob: 0.08, seed: 16 }, { cx: 16, cz: -344, rx: 9, rz: 13, rot: -0.4, wob: 0.08, seed: 17 }],
  ob: { x0: -114, x1: 58, z0: -426, z1: 22 },
  // trees in play: clumps along the clearing's edge; a corridor down the brave line stays open
  forest: { size: [1.0, 1.6], seed: 111, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // the big spruce on the inside corner: the brave line goes past it, a hook goes behind it
  obstacles: [pine(-40, -262, 1.4)],
  scenery: {
    // the course's first tee (owner, L26): feather flags either side of the box and behind it, and the bench
    eventProps: [TEE_DRESS.flagL, TEE_DRESS.flagR, TEE_DRESS.flagBack, TEE_DRESS.flagBackL, TEE_DRESS.bench],
    // the cable car you came up with (MP3a): its station stands behind you, right of the tee (a phone only shows it
    // when you turn the aim right round); the line goes down the right side of the hole and on past the green, always out
    // of bounds. The last pylon keeps the far cabins right of the aim marker. In place of the two chalets
    cableway: {
      towers: [
        { id: 'mountainStation', x: 23, z: 14 }, { id: 'pylon', x: 50, z: -110 }, { id: 'pylon', x: 64, z: -235 },
        { id: 'pylon', x: 46, z: -350 }, { id: 'pylon', x: 34, z: -470 }, { id: 'pylon', x: 30, z: -600 },
      ],
      cabins: 8,
    },
  },
  intro: alpIntro({
    par: 4, next: 'alp-02',
    tagline: 'Welcome to Edelweiss Peaks. Start with a big drop.',
    steps: [
      'The tee is high above the valley: the ball flies further downhill.',
      'The creek runs down the whole left side. The fairway bends left around a big spruce.',
      '<b>Safe:</b> drive to the flat at the foot of the hill, then an iron over the bunker in front of the green.',
      '<b>Brave:</b> a full Driver down the left, by the creek, reaches the bend: a wedge. Straight on runs into the sand.',
    ],
    blurb: 'Edelweiss Peaks, hole 1: a downhill par 4 beside a mountain creek.',
  }),
});
