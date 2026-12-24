// VP1: dev only. A practice spot that shows the meadow's side props (DESIGN §8b "Side props") the way a real hole places
// them, all in one view from the tee: ahead, along the REAL OB edge and inside the stakes' box, a stone wall round a corner
// with the field gate, a stile and a broken end; behind it, on a rise, the hay. The deep rough comes close enough to the wall that the aiming camera can stand in it (sp-camera). Not a real hole: in no set
// and no menu, only ?hole=dev-side-props and the test spots ?scenario=sp-wall | sp-hay | sp-camera (scenarios.js). Colour checks:
// add &biome=test-side-alpine or &biome=test-side-island. Checked by tests/side-props.test.js.
import { makeMdwHole, mdwIntro } from '../meadows/course.js';

export const DEV_SIDE_PROPS_ID = 'dev-side-props';
const WALL_Z = -147;

export default makeMdwHole({
  id: DEV_SIDE_PROPS_ID, number: 1, name: 'Dev · Side props', par: 4, difficulty: 1,
  tee: { x: 0, z: 0 }, cup: { x: 118, z: -94 },
  aimTarget: { x: 2, z: -105 },
  teePad: { h: 1.2, r: 5 },
  base: (x, z) => 0.5 * Math.sin(x / 19 + 0.6) * Math.cos(z / 27),
  hills: [{ x: 0, z: -195, r: 38, h: 6 }], // the rise the hay stands on
  green: { cx: 118, cz: -94, rx: 13, rz: 11, raise: 0.2, contour: () => 0 },
  land: {
    pts: [[-16, 20], [16, 20], [20, -20], [24, -58], [60, -62], [120, -62], [150, -72], [152, -112], [120, -126], [60, -130], [20, -141], [-24, -141], [-27, -100], [-22, -50], [-18, -10]],
    forest: 1.2, open: [{ cx: -4, cz: -172, rx: 62, rz: 50 }],
  },
  fairwayShapes: [{ pts: [[-7, -24], [7, -24], [12, -70], [60, -80], [102, -84], [102, -104], [60, -112], [10, -124], [-14, -118], [-12, -70]] }],
  ob: { x0: -60, x1: 165, z0: -165, z1: 26 },
  scenery: {
    fences: [
      { id: 'stoneWall', points: [[-34, -123], [-34, WALL_Z], [-14, WALL_Z]] },
      { id: 'stoneWall', points: [[0, WALL_Z], [6, WALL_Z]] },
      { id: 'stoneWall', points: [[12, WALL_Z], [18, WALL_Z]] },
    ],
    bigProps: [
      { id: 'fieldGate', x: -7, z: WALL_Z }, { id: 'wallStile', x: 9, z: WALL_Z }, { id: 'wallEnd', x: 21, z: WALL_Z },
      { id: 'baleStack', x: -26, z: -183 }, { id: 'hayCart', x: 7, z: -181, turn: 0.3 },
      { id: 'roundBale', x: 17, z: -179, turn: 0.8 }, { id: 'haycock', x: 25, z: -181 },
    ],
  },
  intro: mdwIntro({
    par: 4,
    tagline: 'Dev practice spot: the hay and the stone walls.',
    steps: ['Ahead: the wall, the gate, a stile and a broken end, on the out-of-bounds edge.', 'Behind them: a stack, a cart, a bale and a haycock.', 'Test spots: sp-wall, sp-hay, sp-camera.'],
    blurb: 'Dev only (VP1): the meadow side props.',
  }),
});
