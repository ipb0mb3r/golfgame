// MP1: dev only. A practice spot that shows the mountain's huts, church, stations and pylon and a cableway with moving
// cabins (DESIGN §8b "Mountain huts and the cableway") the way a real hole places them: the huts in a row beyond the green,
// the line down the right side and round behind them, from the mountain station beside the course to the valley station.
// Not a real hole: in no set and no menu, only ?hole=dev-mountain-props and the test spots ?scenario=mp-huts | mp-cable |
// mp-station | mp-valley, and ?hole=dev-open-line | ?scenario=mp-open (scenarios.js). Colour checks: add &biome=test-mountain-meadow or &biome=test-mountain-island.
// Checked by tests/mountain-props.test.js and tests/cableway.test.js.
import { makeAlpHole, alpIntro } from '../alpine/course.js';

export const DEV_MOUNTAIN_PROPS_ID = 'dev-mountain-props';

export const DEV_OPEN_LINE_ID = 'dev-open-line'; // the same spot, its line open at both ends (it runs on out of sight)

const spot = (id, name, towers, cabins) => makeAlpHole({
  id, number: 1, name, par: 3, difficulty: 1,
  tee: { x: 0, z: 0 }, cup: { x: 0, z: -118 },
  teePad: { h: 2, r: 5 },
  base: (x, z) => 0.4 * Math.sin(x / 19 + 0.6) * Math.cos(z / 27),
  hills: [{ x: -5, z: -170, r: 60, h: 3 }], // the rise the huts stand on
  green: { cx: 0, cz: -118, rx: 13, rz: 11, raise: 0.2, contour: () => 0 },
  land: {
    pts: [[-16, 20], [16, 20], [30, -10], [42, -40], [42, -90], [34, -128], [10, -142], [-24, -142], [-44, -124], [-44, -70], [-30, -20]],
    forest: 1, open: [{ cx: 0, cz: -168, rx: 62, rz: 32 }, { cx: 54, cz: -70, rx: 22, rz: 110 }, { cx: -10, cz: -230, rx: 90, rz: 45 }],
  },
  fairwayShapes: [{ pts: [[-10, -24], [12, -24], [30, -50], [28, -90], [12, -104], [-14, -104], [-28, -84], [-24, -50]] }],
  ob: { x0: -60, x1: 60, z0: -165, z1: 26 },
  scenery: {
    bigProps: [
      { id: 'aFrame', x: -34, z: -164, turn: 0.3 }, { id: 'logHut', x: -15, z: -164, turn: 0.2 },
      { id: 'woodPile', x: 3, z: -161 }, { id: 'chapel', x: 24, z: -166, turn: -0.4 },
    ],
    cableway: {
      towers, cabins,
    },
  },
  intro: alpIntro({
    par: 3,
    tagline: 'Dev practice spot: the mountain huts and the cable car.',
    steps: ['Ahead: an A-frame, a log hut, firewood and the church.', 'Right: the cable car.', 'Test spots: mp-huts, mp-cable, mp-station, mp-valley, mp-open.'],
    blurb: 'Dev only (MP1): the mountain props and the cableway.',
  }),
});

export default spot(DEV_MOUNTAIN_PROPS_ID, 'Dev · Mountain props', [
  { id: 'mountainStation', x: 62, z: -28 }, { id: 'pylon', x: 58, z: -122 },
  { id: 'pylon', x: 38, z: -212 }, { id: 'valleyStation', x: -68, z: -232 },
], 8);
export const devOpenLine = spot(DEV_OPEN_LINE_ID, 'Dev · A cable car passing by', [{ id: 'pylon', x: 66, z: -60 }, { id: 'pylon', x: 52, z: -190 }], 3);
