// Buttercup Meadows, hole 9: par 5, about 520 m, curving LEFT round the lake. Difficulty 3, the front nine's finale.
// Plan (docs/COURSE_PLAN_MEADOW.md) + owner's pick A (2026-11-28, "lakeside finale"): a long sweeping curve left round
// a big lake on the left. The drive goes to a wide fairway on the right, no water in play. Safe: lay up along the
// right shore, then a pitch along the lake's north shore to the green (three shots). Brave: a second shot of about
// 200 m straight over the lake's bay at the green: reach in two; short is wet. Unlike hole 5 the water is on the
// second shot and on the left. The green sits a little raised on a point by the water, the cup in the lobe nearest
// the lake; bunkers on the dry side. Props: two flags beside the green, a windmill across the lake.
import { makeMdwHole, mdwIntro, oak } from './course.js';

const TEE = { x: 0, z: 0 };
const LAND = { x: 35, z: -255 };   // the drive's landing zone
const LAYUP = { x: 4, z: -400 };   // the safe lay-up, in the big rounded end of the fairway
const CUP = { x: -106, z: -405 };  // in the middle of the green's lobe nearest the water

export default makeMdwHole({
  id: 'mdw-09', number: 9, name: 'Buttercup Meadows · 9', par: 5, difficulty: 3,
  tee: TEE, cup: CUP,
  aimTarget: { x: 35, z: -245 },
  // X63 (owner's pick B, QA N1): the default second shot from the fairway aims here, in the big rounded end, not over the
  // lake; the brave line over the water is the player's choice (aim by hand)
  layups: [LAYUP],
  // sketch file (2026-11-29): the drive zone moved right, so the tee box turns a little right to face it (S21)
  teeFacing: { x: 30, z: -245 },
  playLine: [TEE, LAND, LAYUP, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // rolling meadow, falling gently toward the lake on the left
  base: (x, z) => 0.012 * x + 0.5 * Math.sin(x / 21 + 0.9) * Math.cos(z / 33) + 0.3 * Math.sin(z / 24 + x / 43),
  hills: [
    { x: 96, z: -240, r: 30, h: 3.5 },   // a bank beyond the right rough
    { x: -150, z: -440, r: 30, h: 3 },   // the bank behind the green
    { x: -205, z: -330, r: 34, h: 10 },  // the windmill's hill across the lake, beyond OB
  ],
  // a little raised, on a point by the water; a soft tilt toward the lake
  green: { cx: -114, cz: -412, rx: 17, rz: 12, rot: 0.5, wob: 0.07, seed: 91, blend: 0.5, lobes: [{ cx: -106, cz: -405, rx: 10, rz: 9 }, { cx: -122, cz: -419, rx: 10, rz: 9 }], raise: 1.0, bank: 1.0,
    contour: (x, z) => 0.012 * (x + 114) - 0.01 * (z + 412) },
  // the clearing wraps the lake: up the right, round the north shore to the green; deep rough is its edge layer
  land: { pts: [[-13, 18], [13, 18], [24, -40], [38, -120], [74, -194.5], [74, -279.5], [57, -365.5], [42, -430], [24, -468], [-10, -480], [-50, -476], [-80, -464], [-112, -448], [-156.5, -449], [-154, -400], [-150, -340], [-140, -280], [-120, -226], [-92, -190], [-62, -160], [-36, -100], [-22, -40], [-15, -8]], deepBand: { w: 8, wob: 0.75, seed: 91 } },
  // owner's sketch (2026-11-28: the sharp left hook was unnatural): one long fairway up the right shore, kissing the
  // lake, that swells into a big rounded end at the top and wraps across to the green's right side. Owner's sketch
  // file (2026-11-29, the sketch tool): wider up the right; second file (same day): the drive zone moves right, away
  // from the lake, with rough and trees between
  fairwayShapes: [{ pts: [[-5, -28], [5, -28], [14, -100], [44.5, -186.5], [68.5, -249], [57, -344], [23.5, -399], [15, -418], [-10, -434.5], [-35, -445.5], [-50, -458], [-74, -450], [-90, -440], [-94, -424], [-93.5, -403], [-80, -396], [-64.5, -398], [-43, -382.5], [-22.5, -358.5], [-21.5, -334], [-0.5, -307.5], [14.5, -288], [17, -240], [-13, -180], [-10, -110], [-6, -60]] }],
  // owner's sketch: a much bigger lake filling the inside of the curve, right up to the fairway's left edge and to the
  // bunker in front of the green (the brave carry)
  // sketch file (2026-11-29): the lake moved 17.5 m left, away from the fairway
  ponds: [{ cx: -81.5, cz: -314, rx: 46, rz: 56, wob: 0.06, seed: 92, depth: 2.4, lip: 'rough', lipW: 3, blend: 1.0,
    lobes: [{ cx: -51.5, cz: -290, rx: 22, rz: 34 }, { cx: -53.5, cz: -352, rx: 24, rz: 20 }, { cx: -111.5, cz: -326, rx: 22, rz: 36 }, { cx: -91.5, cz: -352, rx: 26, rz: 10 }] }],
  bunkers: [
    // the dry side of the green: a long bowl behind it and a pot at its back right
    { cx: -135, cz: -437, rx: 12, rz: 5.5, rot: 0.5, wob: 0.1, seed: 95, depth: 1.9, blend: 0.8, lobes: [{ cx: -145, cz: -428, rx: 6, rz: 5 }] },
    { cx: -100, cz: -426, rx: 6.5, rz: 6.5, wob: 0.1, seed: 96, depth: 1.5 },
    // owner's sketch: a long bunker between the lake and the green: a brave second shot that just clears the water.
    // Sketch file (2026-11-29): much longer, the whole front of the green (lobes fitted to his outline)
    { cx: -88, cz: -388, rx: 9, rz: 9, wob: 0.08, seed: 97, depth: 1.5, blend: 0.8, lobes: [{ cx: -109, cz: -385, rx: 8, rz: 8 }, { cx: -117, cz: -384, rx: 7.5, rz: 7.5 }, { cx: -77, cz: -386, rx: 6.5, rz: 6.5 }, { cx: -98, cz: -387, rx: 8, rz: 8 }, { cx: -70, cz: -384, rx: 4, rz: 4 }] },
  ],
  // sketch file (2026-11-29): a big deep-rough area left of the drive zone, between it and the lake (lobes fitted to
  // his outline, redrawn smoother in the second file); its right side pulled back about 15 m so rough (and his trees)
  // sit between it and the fairway (L20, L22)
  deepRoughs: [{ cx: -49, cz: -207.5, rx: 41, rz: 41, wob: 0.06, seed: 98, blend: 0.8, lobes: [{ cx: -87, cz: -233.5, rx: 23, rz: 23 }, { cx: -42, cz: -174, rx: 17, rz: 17 }, { cx: -42, cz: -219.5, rx: 24, rz: 24 }, { cx: -98, cz: -243.5, rx: 15.5, rz: 15.5 }, { cx: -69, cz: -220.5, rx: 32, rz: 32 }, { cx: -34, cz: -243, rx: 9, rz: 9 }] }],
  // L15 (owner's pick A): the sketch's lone tree in the fairway stands on a small ring of rough
  roughs: [{ cx: 28.5, cz: -363, rx: 4.5, rz: 4.5, wob: 0.1, seed: 100 }],
  ob: { x0: -160, x1: 82, z0: -488, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 109, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false,
    // the brave carry and the view across the lake stay open
    clear: [{ pts: [{ x: 10, z: -250 }, { x: -106, z: -405 }], w: 14 }] },
  obstacles: [
    // round trees on the lake's grass, never on the brave carry
    oak(-36, -214, 1.15), oak(-48, -206, 0.95), oak(-122, -262, 1.2),
    // the right rough of the drive zone
    oak(40, -160, 1.2), oak(44, -174, 0.95),
    // sketch files (2026-11-29): a lone tree in the fairway (on a ring of rough), and trees in the rough between the
    // drive zone and the lake, and by the lake short of the green
    oak(28.5, -363, 1.0), oak(-14, -314.5, 1.0),
    oak(-4.5, -249.5, 1.0), oak(5, -282.5, 1.0), oak(-17, -273.5, 1.0), oak(-57, -385.5, 1.0),
  ],
  scenery: {
    eventProps: [
      // the course's last green (owner, 2026-11-30: "since it's the 9th, a bit more flags at the green"): six flags in an
      // arc behind and beside it, on the dry side, never in front of it, all at least 8 m from its edge
      { id: 'featherFlag', x: -140, z: -388, turn: 1.6 },
      { id: 'featherFlag', x: -138, z: -400, turn: 1.2 },
      { id: 'featherFlag', x: -146, z: -410, turn: 1.4 },
      { id: 'featherFlag', x: -128, z: -447, turn: 0.6 },
      { id: 'featherFlag', x: -112, z: -440, turn: 0.4 },
      { id: 'featherFlag', x: -96, z: -444, turn: 0.1 },
    ],
    // across the lake: seen from the tee, the drive zone and the brave second shot
    bigProps: [{ id: 'windmill', x: -205, z: -330, turn: 1.3, scale: 1.1 }],
  },
  intro: mdwIntro({
    par: 5, prev: 'mdw-08', next: 'mdw-10',
    tagline: 'The finale: a long curve left round the lake, to a green by the water.',
    steps: [
      'The fairway sweeps left round a big lake. The drive has no water in play, but deep rough and trees wait on the left.',
      '<b>Safe:</b> lay up in the big rounded end of the fairway, then a pitch across to the green.',
      '<b>Brave:</b> a big second shot straight over the lake reaches in two. Just short is the long bunker, well short is wet.',
    ],
    blurb: 'Buttercup Meadows, hole 9: a par 5 curving round the lake.',
  }),
});
