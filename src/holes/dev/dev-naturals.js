// VP2: dev only. A practice spot with the meadow's natural pieces IN PLAY (DESIGN §4 "The great oak, the stump and the
// log"): the great oak on the left with its low branches over the rough, the hollow stump, and the hollow log across the
// line. Not a real hole: in no set and no menu, only ?hole=dev-naturals and the test spots ?scenario=np-… (scenarios.js).
// Checked by tests/naturals.test.js.
import { makeMdwHole, mdwIntro, greatOak, hollowStump, hollowLog } from '../meadows/course.js';

export const DEV_NATURALS_ID = 'dev-naturals';

export default makeMdwHole({
  id: DEV_NATURALS_ID, number: 1, name: 'Dev · Oak, stump and log', par: 4, difficulty: 1,
  tee: { x: 0, z: 0 }, cup: { x: 0, z: -240 },
  aimTarget: { x: 14, z: -150 },
  teePad: { h: 1.2, r: 5 },
  base: (x, z) => 0.6 * Math.sin(x / 21 + 0.4) * Math.cos(z / 29),
  green: { cx: 0, cz: -240, rx: 13, rz: 11, raise: 0.2, contour: () => 0 },
  land: { pts: [[-14, 22], [16, 22], [30, -20], [40, -80], [40, -190], [30, -262], [-30, -262], [-44, -200], [-56, -130], [-50, -70], [-26, -30]], forest: 1.2 },
  fairwayShapes: [{ pts: [[4, -92], [22, -92], [26, -130], [22, -190], [10, -218], [-8, -218], [-6, -170], [2, -130]] },
    { pts: [[-18, -54], [20, -54], [22, -74], [6, -76], [-12, -73], [-19, -66]] }], // mown up to the stump and the log, so a putt rolls into them
  ob: { x0: -60, x1: 45, z0: -270, z1: 28 },
  obstacles: [
    greatOak(-24, -112, { turn: -0.3 }),
    hollowStump(-9, -66, { turn: 0.4, onFairway: true }),
    hollowLog(9, -78, { turn: 0.3, onFairway: true }),
  ],
  intro: mdwIntro({
    par: 4,
    tagline: 'Dev practice spot: the great oak, the stump and the log, all in play.',
    steps: ['Left: the great oak. Fly under its leaves, or lose speed in them.', 'Ahead: the stump and the fallen log. Balls bounce off both.', 'Test spots: np-under, np-leaves, np-log, np-over, np-stump, np-roll, np-behind, np-far, np-root, np-end, np-trunk.'],
    blurb: 'Dev only (VP2): the meadow pieces in play.',
  }),
});
