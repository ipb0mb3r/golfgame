// Buttercup Meadows, hole 13: par 4, about 335 m, a gentle dogleg left round one great oak. Difficulty 1.
// First built with a clump of six oaks inside the bend. Back-nine plan (docs/COURSE_PLAN_MEADOW.md, owner "do the 13", 2026-12-03): the breather after the lake. A wide
// landing zone at the corner, then the fairway turns left to a big, fairly flat green. Safe: drive to the corner on the
// right, a short iron in. Brave: cut the corner over the clump of oaks inside the bend onto the second leg, a wedge in;
// short is in the trees, a half cut finds the bunker under them. A bunker beyond the corner stops drives that run
// through; a feature bunker behind the green on the left, a smaller one short right of it.
// Owner's sketch file (2026-12-04, PR #213): a new fairway outline (a wider first leg, the outside of the corner pulled
// in, the second leg running along the green's front), a bigger diagonal bunker inside the corner, a long strip of
// bunker along the outside of the corner (instead of the one beyond it), a deep-rough area under the clump, and four
// more oaks (right of the first leg, beyond the second leg, inside it by the green, behind the green).
// VP4b (2026-12-26, owner's pick): the great oak, the only one on the course, stands alone in place of the six oaks of the
// clump, with the hollow stump in front of it. Its leaves start about 10 m up, the height a full Driver flies there: a normal
// Driver that cuts the corner too tightly is caught by the leaves, one hit low (the top of the ball) passes under them,
// and further left is the trunk.
import { makeMdwHole, mdwIntro, oak, greatOak, hollowStump } from './course.js';

const TEE = { x: 0, z: 0 };
const BEND = { x: 8, z: -195 };  // the corner: the safe landing zone
const CUP = { x: -110, z: -274 }; // dead centre of the big green

export default makeMdwHole({
  id: 'mdw-13', number: 13, name: 'Buttercup Meadows · 13', par: 4, difficulty: 1,
  tee: TEE, cup: CUP,
  aimTarget: { x: 8, z: -190 },
  playLine: [TEE, BEND, CUP],
  teePad: { h: 0.6, r: 4.5 },
  // soft rolls (a breather: no big hills in play)
  base: (x, z) => 0.5 * Math.sin(x / 18 + 0.2) * Math.cos(z / 30) + 0.3 * Math.sin(z / 22 + x / 39),
  hills: [
    { x: 68, z: -210, r: 28, h: 3 },     // a bank beyond the corner (stops drives that run through)
    { x: -150, z: -300, r: 28, h: 3 },   // the bank behind the green (a backdrop)
    { x: -48, z: -178, r: 24, h: 1.5 },  // a low knoll inside the bend, behind the great oak
  ],
  // big and fairly flat: a bean, a soft tilt toward the front right (toward the approach)
  green: { cx: -110, cz: -274, rx: 16, rz: 12, rot: 0.4, wob: 0.07, seed: 131, blend: 0.5, raise: 0.3,
    lobes: [{ cx: -104, cz: -268, rx: 10, rz: 9 }, { cx: -117, cz: -280, rx: 9, rz: 9 }],
    contour: (x, z) => -0.008 * (x + 110) - 0.008 * (z + 274) },
  // the clearing: up the right to the corner, then west to the green; the inside of the bend is rough with the great oak
  land: { pts: [[-13, 18], [13, 18], [22, -40], [34, -120], [44, -180], [46, -215], [32, -250], [8, -272], [-30, -292], [-70, -305], [-110, -306], [-142, -290], [-150, -258], [-130, -232], [-100, -215], [-78, -180], [-62, -130], [-40, -90], [-22, -45], [-15, -10]],
    deepBand: { w: 8, wob: 0.75, seed: 131 } },
  // narrow off the tee, a fat landing zone at the corner, then a second leg turning left into the green's front
  fairwayShapes: [{ pts: [[-6, -40], [6, -40], [21.5, -90], [27.5, -135], [26, -160], [31, -195], [21.5, -219], [-1.5, -239.5], [-20, -258], [-46, -266], [-77, -286], [-82, -277], [-91.5, -275.5], [-90, -262.5], [-102, -257], [-110.5, -249], [-70, -246], [-50, -238], [-30, -228], [-15, -216], [-8, -200], [-10, -160], [-10, -120]] }],
  bunkers: [
    // inside the corner, beyond the oak: a long diagonal bowl (sketch, 2026-12-04), wide at the top: a drive that only
    // half cuts the corner
    { cx: -20, cz: -201, rx: 14, rz: 6, rot: 1.17, wob: 0.1, seed: 132, depth: 1.1, blend: 0.5, lobes: [{ cx: -19, cz: -192, rx: 7, rz: 6.5 }, { cx: -29, cz: -214, rx: 5, rz: 5 }] },
    // a long strip along the outside of the corner (sketch): the safe drive that runs through
    { cx: 21.5, cz: -230.5, rx: 17, rz: 5, rot: 0.78, wob: 0.1, seed: 133, depth: 1.1 },
    // short right of the green, off the end of the fairway
    { cx: -92, cz: -285, rx: 7.5, rz: 5.5, rot: 0.4, wob: 0.1, seed: 134, depth: 1.4 },
    // the feature bunker behind the green on the left
    { cx: -134, cz: -270, rx: 6, rz: 11, rot: 0.2, wob: 0.1, seed: 135, depth: 1.5, blend: 0.5, lobes: [{ cx: -134, cz: -284, rx: 5, rz: 5 }] },
  ],
  // deep rough behind the oak inside the bend (sketch): a brave drive that comes up short or left
  deepRoughs: [{ cx: -47, cz: -178, rx: 26, rz: 18, rot: 1.27, wob: 0.08, seed: 136, blend: 0.8, lobes: [{ cx: -64, cz: -192, rx: 10, rz: 8 }] }],
  ob: { x0: -155, x1: 52, z0: -315, z1: 22 },
  forest: { size: [1.0, 1.6], seed: 130, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // the great oak inside the bend (VP4b). Its crown reaches to 6 m from the fairway and its trunk stands 16 m from it: the
  // safe drive to the corner passes well clear. (At the artist's spot (-46, -178) no drive ever touched its leaves, and
  // half of it was outside the phone's tee view.) The stump stands in front of it in the rough, short of where drives land.
  // Then the sketch's four oaks: right of the first leg, beyond the second leg, inside it by the green, behind the green
  obstacles: [greatOak(-26, -155, { turn: -0.3 }), hollowStump(-14, -141),
    oak(33, -159, 1), oak(-19.5, -269, 1), oak(-79.5, -241, 1), oak(-107, -296.5, 1)],
  intro: mdwIntro({
    par: 4, prev: 'mdw-12', next: 'mdw-14',
    tagline: 'A gentle dogleg left round one great oak: the breather after the lake.',
    steps: [
      'Drive to the wide corner on the right, then a short iron left to the big green.',
      '<b>Brave:</b> a full Driver past the great oak leaves a wedge. Closer to it, hit the ball low, under its leaves.',
      '<b>Green:</b> big and fairly flat; bunkers short right and behind on the left.',
    ],
    blurb: 'Buttercup Meadows, hole 13: a gentle dogleg left round the great oak, the breather after the lake.',
  }),
});
