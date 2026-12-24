// The chosen shapes on real holes, for rig.cjs (suggested spots, SPEC §7). — Agent: artist
const noBig = [/bigProps: \[[\s\S]*?\n    \],/, ''], noFence = [/fences: \[[\s\S]*?\}\],/, ''];
const clear = pts => [/forest: \{/, `forest: { clear: ${JSON.stringify(pts)},`];
const P = (id, x, z, turn = 0, scale = 1) => ({ id, x, z, turn, scale });
const row = [P('haycock', -97, -238), P('roundBale', -90.5, -238, 0.9), P('baleStack', -80, -238), P('hayCart', -66.5, -238, 0.35), P('hollowStump', -56, -236)];
const wallRow = [P('stoneWall', -93, -238), P('stoneWall', -87, -238), P('wallStile', -81, -238), P('fieldGate', -72, -238), P('stoneWall', -63, -238), P('wallEnd', -57, -238)];
const log = [P('hollowLog', -13, -192, 0.4)];
const lineup = (out, props, biome, cam = [-76, 8, -194, -76, 3.6, -238, 32]) => ({ hole: 'mdw-16', w: 640, h: 300, query: biome ? '&biome=' + biome : '', edit: [noFence, noBig], props, views: [{ out, cam }] });
module.exports = { out: process.env.OUT ?? '/tmp/meadow-props', jobs: {
  setHay: lineup('setHay', row), setWall: lineup('setWall', wallRow), setHayIsland: lineup('setHayIsland', row, 'island-day'), setWallAlpine: lineup('setWallAlpine', wallRow, 'alpine-day'),
  oak: lineup('oak', [P('greatOak', -78, -238)], '', [-78, 9, -178, -78, 12, -238, 36]),
  log: lineup('log', [P('hollowLog', -78, -238, 0.5)], '', [-78, 5, -212, -78, 2, -238, 36]),
  f01: { hole: 'mdw-01', edit: [['[-44, -150], [-30, -100], [-24, -48]', '[-44, -178], [-18, -146], [-17, -100], [-22, -48]'], clear([{ pts: [{ x: -14, z: -40 }, { x: -14, z: -152 }], w: 14 }])],
    props: [P('fieldGate', -27, -138, 0.5), P('stoneWall', -37.5, -131.8, 0.5), P('wallStile', -42.8, -129, 0.5), P('wallEnd', -48, -126, 0.5 + Math.PI), P('stoneWall', -21.3, -126, 1.35), P('wallEnd', -20.6, -120, 1.5)], views: [{ out: 'f01' }] },
  f11: { hole: 'mdw-11', edit: [[/\{ cx: -17.6[\s\S]*?seed: 113, depth: 1.4, blend: 0.5 \},/, '']], props: log, views: [{ out: 'f11', at: [-3, -122], aim: [0, -228] }] },
  f11k: { hole: 'mdw-11', edit: [[/\{ cx: -17.6[^\n]*\n/, '\n']], props: log, views: [{ out: 'f11k', at: [-3, -122], aim: [0, -228] }] },
  f13: { hole: 'mdw-13', edit: [[/oak\(-38, -165[\s\S]*?oak\(-36.5, -195.5, 0.85\),/, '']], props: [P('greatOak', -46, -178, -0.3), P('hollowStump', -25, -158, 1)], views: [{ out: 'f13', at: [4, -85], aim: [-36, -205] }] },
  f16: { hole: 'mdw-16', edit: [noFence, noBig], props: [P('roundBale', -58, -200, 0.4), P('roundBale', -72, -222, 1.3), P('roundBale', -60, -246, 2.2), P('roundBale', -84, -258, 0.9), P('roundBale', -70, -282, 1.8), P('hayCart', -92, -232, 0.6)], views: [{ out: 'f16', at: [-6, -150], aim: [-50, -250] }] },
  f18: { hole: 'mdw-18', edit: [clear([{ pts: [{ x: 22, z: -462 }, { x: 62, z: -478 }, { x: 98, z: -462 }], w: 15 }]), [/      \{ id: 'featherFlag', x: 28[\s\S]*?x: 89, z: -447, turn: -0.9 \},\n/, '']],
    props: [P('hayCart', 47, -492, 0.2), P('roundBale', 66, -492, 1.1), P('roundBale', 73, -494, 1.9), P('baleStack', 90, -491), P('haycock', 106, -484)], views: [{ out: 'f18', at: [40, -345], aim: [62, -432] }] },
} };
