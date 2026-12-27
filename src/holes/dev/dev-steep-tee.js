// MP4: dev only. A tee right above a steep edge, for the aiming camera, the flyover and the flight camera (DESIGN §4
// "Camera"): the idea of alp-06 with a real cliff (docs/art/mountain-props/SPEC.md §8). The ground drops within 24 m in
// front of the tee, three cliff pieces stand in the face, the creek and the green lie below. Two holes, the same but for
// the drop: 19 m (?hole=dev-steep-tee) and 25 m (?hole=dev-steep-tee-25). Not real holes: in no set and no menu; test
// spots ?scenario=st-… (scenarios.js). Checked by tests/steep-tee.test.js.
import { ss } from '../../core/terrain.js';
import { makeAlpHole, alpIntro, cliff, TEE_DRESS } from '../alpine/course.js';

export const DEV_STEEP_TEE_ID = 'dev-steep-tee', DEV_STEEP_TEE_25_ID = 'dev-steep-tee-25';

const steepTee = (id, drop) => makeAlpHole({
  id, number: 1, name: `Dev · Steep tee, ${drop} m`, par: 3, difficulty: 1,
  tee: { x: 0, z: 0 }, cup: { x: 8, z: -194 },
  teePad: { h: 1.0, r: 4.5 },
  base: (x, z) => -drop * ss(12, 36, -z) + 0.4 * Math.sin(x / 17 + 0.9) * Math.cos(z / 27),
  hills: [{ x: 0, z: -300, r: 60, h: 18 }],
  land: { pts: [[-12, 14], [12, 14], [30, -14], [44, -40], [48, -110], [56, -170], [50, -228], [24, -252], [-18, -252], [-46, -232], [-56, -190], [-48, -130], [-44, -40], [-30, -14]], deepBand: { w: 7, wob: 0.75, seed: 61 } },
  fairwayShapes: [{ pts: [[-22, -148], [4, -144], [18, -158], [18, -186], [6, -192], [-12, -194], [-24, -180]] }],
  green: { cx: -1, cz: -201, rx: 15, rz: 12, rot: 0.5, wob: 0.06, seed: 62, blend: 0.5, lobes: [{ cx: 8, cz: -194, rx: 8.5, rz: 8 }, { cx: -9, cz: -207, rx: 10, rz: 9 }], raise: 0.4, contour: () => 0 },
  creek: { pts: [{ x: 70, z: -100, w: 2.4 }, { x: 44, z: -150, w: 2.6 }, { x: 34, z: -200, w: 2.8 }, { x: 40, z: -250, w: 3.0 }, { x: 60, z: -300, w: 3.2 }],
    depth: 1.1, bank: 5, lip: 'rock', lipW: 2.2, meander: { amp: 2, len: 60, wvar: 0.2, seed: 65 } },
  ob: { x0: -60, x1: 60, z0: -256, z1: 18 },
  forest: { size: [1.0, 1.6], seed: 161, keep: 5, edgeGap: [5, 15], inset: [3, 9], clump: 3, back: false },
  // Their front (+z) is turned to the green. They stand at the foot of the face: on the face itself the ground is steeper
  // than a rock may stand on. With the 19 m drop the middle one is smaller: at 1.15 its top hides the green from the tee
  obstacles: [-26, 0, 26].map(x => cliff(x, x ? -39 : -41, { turn: Math.PI, scale: x || drop > 20 ? 1.15 : 0.9 })),
  scenery: { eventProps: [TEE_DRESS.bench] },
  intro: alpIntro({
    par: 3,
    tagline: `Dev practice spot: a tee above a ${drop} m edge.`,
    steps: ['Aiming on the tee you see your ball, the green below and the peaks behind.', 'Turn the aim, change the club, try 🔍 Landing.', 'Test spots: st-tee, st-edge, st-foot-up, st-foot-green (and st25-… for the 25 m drop).'],
    blurb: 'Dev only (MP4): the camera above a steep edge.',
  }),
});

export default steepTee(DEV_STEEP_TEE_ID, 19);
export const devSteepTee25 = steepTee(DEV_STEEP_TEE_25_ID, 25);
