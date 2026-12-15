// Edelweiss Peaks: its test spots.
// Designer test spots (X8) for ?scenario=<id>: data only, merged by src/holes/scenarios.js (field list there).
// TL4: each course keeps its own spots here. Ids must be unique across every course and point at a hole of this
// course (tests/scenarios.test.js).
export default {
  // Edelweiss Peaks (course designer, docs/COURSE_PLAN_ALPINE.md): the key shot, a recovery spot and a putt per hole.
  'alp1-brave-drive': {
    hole: 'alp-01', ball: { x: 0, z: 0 }, aimAt: { x: -32, z: -322 }, strokes: 0, seed: 3101, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 1: down the creek side', text: 'A full Driver down the left, close to the creek and past the big spruce, flies down the hill to the bend: a wedge up the length of the green. Straight on runs through into the sand.',
  },
  'alp1-bunker': {
    hole: 'alp-01', ball: { x: -22, z: -362 }, strokes: 2, seed: 3102, lie: 'sand',
    name: 'Edelweiss 1: the front-right bunker', text: 'In the big bowl guarding the front right of the green: a splash across the green to the flag at the back.',
  },
  'alp1-putt': {
    hole: 'alp-01', ball: { x: -42, z: -358 }, strokes: 2, seed: 3103, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Edelweiss 1: up the long green', text: 'From the front lobe, a long putt uphill to the cup in the back lobe.',
  },
  'alp2-brave-drive': {
    hole: 'alp-02', ball: { x: 0, z: 0 }, aimAt: { x: 22, z: -250 }, strokes: 0, seed: 3201, wind: { x: 0, z: 0 }, lie: 'tee',
    name: 'Edelweiss 2: down the low side', text: 'Down the right, inside the lone pine, toward the creek side of the slope: the green opens up from there, with no bunker in the way.',
  },
  'alp2-bunker': {
    hole: 'alp-02', ball: { x: -18, z: -342 }, strokes: 2, seed: 3202, lie: 'sand',
    name: 'Edelweiss 2: the deep front-left bunker', text: 'In the deep bunker guarding the front left of the raised green: up and over the lip to the flag on the high back-left lobe.',
  },
  'alp2-putt': {
    hole: 'alp-02', ball: { x: 3, z: -350 }, strokes: 2, seed: 3203, wind: { x: 0, z: 0 }, lie: 'green',
    name: 'Edelweiss 2: up the tilted green', text: 'From the front-right lobe, uphill and across the slope to the cup on the high back-left lobe.',
  },
};
