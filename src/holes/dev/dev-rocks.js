// MP2: dev only. A practice spot with the mountain's rocks IN PLAY (DESIGN §4 "The mountain's rocks"): the boulder, the slab,
// the crag (a rocky peak) and the cliff down one wide hole. Not a real hole: in no set and no menu, only ?hole=dev-rocks and
// the test spots ?scenario=rk-… (scenarios.js). Checked by tests/rocks.test.js.
import { makeAlpHole, alpIntro, bigBoulder, slab, crag, cliff } from '../alpine/course.js';

export const DEV_ROCKS_ID = 'dev-rocks';

export default makeAlpHole({
  id: DEV_ROCKS_ID, number: 1, name: 'Dev · The rocks', par: 4, difficulty: 1,
  tee: { x: 0, z: 0 }, cup: { x: 0, z: -290 },
  aimTarget: { x: 0, z: -190 },
  teePad: { h: 1.2, r: 5 },
  base: (x, z) => 0.05 * x + 0.5 * Math.sin(x / 21 + 0.4) * Math.cos(z / 29),
  green: { cx: 0, cz: -290, rx: 13, rz: 11, raise: 0.2, contour: () => 0 },
  land: { pts: [[-16, 22], [16, 22], [36, -20], [52, -80], [54, -200], [40, -314], [-40, -314], [-54, -200], [-52, -80], [-36, -20]], forest: 1.2 },
  fairwayShapes: [{ pts: [[-8, -34], [8, -34], [14, -80], [12, -140], [14, -200], [10, -264], [-10, -264], [-14, -200], [-12, -140], [-14, -80]] }],
  ob: { x0: -60, x1: 60, z0: -320, z1: 28 },
  obstacles: [
    bigBoulder(-28, -92, { turn: 0.5, scale: 0.8 }),
    slab(28, -96, { scale: 0.8 }),
    crag(-30, -190, { turn: 0.3 }),
    cliff(31, -194, { turn: -0.2 }),
  ],
  intro: alpIntro({
    par: 4,
    tagline: "Dev practice spot: the mountain's rocks, all in play.",
    steps: ['Left: the boulder, then the rocky peak. Right: the flat rock, then the cliff.', 'Balls bounce off all four. A ball that lands on one rolls down it.', 'Test spots: rk-boulder, rk-slab, rk-crag, rk-cliff, and rk-behind-boulder, -slab, -crag, -cliff.'],
    blurb: 'Dev only (MP2): the rocks in play.',
  }),
});
