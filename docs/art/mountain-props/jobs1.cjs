// Round 1 pictures for rig.cjs: options A, B and C stand in the same spot and are shown one at a time. — Agent: artist
const K = ['A', 'B', 'C'], all = f => K.flatMap(f), per = f => K.map(k => ({ only: k, ...f(k) }));
const noBig = [/    bigProps: \[[\s\S]*?\],? *(\/\/[^\n]*)?\n  \},/, '  },'], bare = [/  scenery: \{[\s\S]*?\n  \},\n/, '  scenery: {},\n'];
const clear = pts => [/forest: \{/, `forest: { clear: ${JSON.stringify(pts)},`];
const P = (id, x, z, turn = 0, scale = 1) => ({ id, x, z, turn, scale });
// close-ups: the row stands on hole 4's first fairway, only for the photo
const close = (out, row, cam) => ({ hole: 'alp-04', w: 640, h: 330, edit: [bare], props: all(k => row.map(([id, x, z, t = 0, s = 1]) => P(id + k, x, z, t, s))), views: per(k => ({ out: out + k, cam, aim: [0, 400] })) });
const cabinShot = k => ({ k, towers: [['station', 0], ['pylon', 0]], cabins: [[0, 0.5, 1]], sag: 0.02 });
const way = k => ({ k, towers: [['station', 0], ['pylon', 0], ['pylon', 1], ['pylon', 2]], cabins: [[0, 0.42, 0], [0, 0.8, 1], [1, 0.45, 0], [2, 0.5, 1]] });
module.exports = { pieces: 'options.js', out: process.env.OUT ?? '/tmp/mountain-props', jobs: {
  close1: { ...close('close-cable', [['station', -20, -262, 0.95], ['pylon', 26, -246, 0.75]], [2, 11, -188, 2, 11, -250, 44]), cable: K.map(cabinShot) },
  close2: close('close-rock', [['boulder', -24, -248], ['slab', -5, -240, 0.1], ['needle', 9, -250], ['cliff', 30, -256, -0.15]], [2, 7, -190, 2, 6, -250, 38]),
  close3: close('close-hut', [['shelter', -25, -244, 0.3], ['hayHut', -7, -246, 0.3], ['rack', 10, -242, 0.2], ['chapel', 29, -254, -0.45]], [2, 9, -186, 2, 10.5, -250, 42]),
  p01: { hole: 'alp-01', edit: [noBig, clear([{ pts: [{ x: 26, z: -20 }, { x: 60, z: -240 }], w: 14 }, { pts: [{ x: 60, z: -240 }, { x: 46, z: -360 }, { x: 34, z: -480 }], w: 18 }])],
    props: all(k => [P('station' + k, 17, 14, Math.PI - 0.2), P('pylon' + k, 58, -235, 0.1), P('pylon' + k, 46, -350, 0.1), P('pylon' + k, 34, -470, 0.1)]), cable: K.map(way), views: per(k => ({ out: 'p01' + k })) },
  p05: { hole: 'alp-05', edit: [noBig, [/  rocks: \[[\s\S]*?\n  \],\n/, ''], ['pine(24, -146, 1.3), pine(22, -124, 1.1), ', '']], props: all(k => [P('boulder' + k, 37, -152, 0.4, 1.25), P('boulder' + k, 58, -140, 2, 1), P('slab' + k, 24, -122, -0.5, 0.8), P('needle' + k, 52, -186, 0.4), P('needle' + k, 74, -178, 1.4, 1.1)]),
    views: per(k => ({ out: 'p05' + k, at: [2, -66], aim: [34, -210] })) },
  p07: { hole: 'alp-07', edit: [noBig, clear([{ pts: [{ x: -90, z: -474 }, { x: 0, z: -474 }], w: 34 }])], props: all(k => [P('hayHut' + k, -14, -476, -0.25, 1.35), P('rack' + k, -42, -476, 0.15, 1.35), P('rack' + k, -70, -472, 0.35, 1.35)]),
    views: per(k => ({ out: 'p07' + k, at: [14, -262], aim: [-42, -410] })) },
  p08: { hole: 'alp-08', edit: [noBig, clear([{ pts: [{ x: -110, z: -330 }, { x: -60, z: -345 }], w: 22 }])], props: all(k => [P('chapel' + k, -98, -338, 0.7)]), views: per(k => ({ out: 'p08' + k, at: [18, -205], aim: [-56, -292] })) },
} };
