// The chosen shapes on real holes, for rig.cjs (suggested spots, SPEC). — Agent: artist
const noBig = [/    bigProps: \[[\s\S]*?\],? *(\/\/[^\n]*)?\n  \},/, '  },'], bare = [/  scenery: \{[\s\S]*?\n  \},\n/, '  scenery: {},\n'];
const clear = pts => [/forest: \{/, `forest: { clear: ${JSON.stringify(pts)},`];
const P = (id, x, z, turn = 0, scale = 1) => ({ id, x, z, turn, scale });
const cw = (first, n, cabins) => [{ towers: [...(first ? [[first, 0]] : []), ...Array.from({ length: n }, (_, i) => ['pylon', i])], cabins }];
const line1 = { edit: [noBig, clear([{ pts: [{ x: 26, z: -20 }, { x: 60, z: -240 }], w: 14 }, { pts: [{ x: 60, z: -240 }, { x: 46, z: -360 }, { x: 34, z: -480 }], w: 18 }])],
  props: [P('mountainStation', 17, 14, Math.PI - 0.2), P('pylon', 58, -235, 0.1), P('pylon', 46, -350, 0.1), P('pylon', 34, -470, 0.1), P('pylon', 22, -600, 0.1)], cable: cw('mountainStation', 4, 8) };
module.exports = { out: process.env.OUT ?? '/tmp/mountain-props', jobs: {
  setCable: { hole: 'alp-04', w: 640, h: 330, edit: [bare], props: [P('mountainStation', -30, -262, 0.95), P('pylon', 0, -238, 0.75), P('valleyStation', 28, -258, -0.5)], cable: [{ towers: [['mountainStation', 0], ['pylon', 0]], cabins: 1, sag: 0.02 }], views: [{ out: 'setCable', cam: [0, 11, -182, 0, 11, -250, 46], aim: [0, 400] }] },
  c01: { hole: 'alp-01', ...line1, views: [{ out: 'c01' }] },
  film: { hole: 'alp-01', dpr: 1, ...line1, views: [{ out: 'film', film: { frames: 48, step: 0.25, clip: { x: 0, y: 225, width: 390, height: 260 } } }] },
  c06: { hole: 'alp-06', edit: [noBig, clear([{ pts: [{ x: 74, z: -150 }, { x: 54, z: -268 }, { x: 36, z: -420 }], w: 18 }])], props: [P('pylon', 78, -120, 0.15), P('pylon', 55, -268, 0.12), P('pylon', 38, -410, 0.12)], cable: cw(null, 3, 6), views: [{ out: 'c06' }] },
  setRock: { hole: 'alp-04', w: 640, h: 330, edit: [bare], props: [P('boulder', -24, -248), P('slab', -5, -240), P('needle', 9, -250), P('cliff', 30, -256, -0.15)], views: [{ out: 'setRock', cam: [2, 7, -190, 2, 6, -250, 38], aim: [0, 400] }] },
  setHut: { hole: 'alp-04', w: 640, h: 330, edit: [bare], props: [P('aFrame', -25, -244, 0.3), P('logHut', -7, -246, 0.3), P('woodPile', 10, -242, 0.2), P('chapel', 29, -254, -0.45)], views: [{ out: 'setHut', cam: [2, 9, -186, 2, 10.5, -250, 42], aim: [0, 400] }] },
  r05: { hole: 'alp-05', edit: [noBig, [/  rocks: \[[\s\S]*?\n  \],\n/, ''], ['pine(24, -146, 1.3), pine(22, -124, 1.1), ', '']], props: [P('boulder', 37, -160, 0.4, 1.1), P('boulder', 60, -140, 2), P('slab', 21, -146, 0, 0.7), P('needle', 36, -196, 0.4, 0.8)], views: [{ out: 'r05', at: [2, -66], aim: [24, -210] }] },
  h02: { hole: 'alp-02', edit: [noBig, clear([{ pts: [{ x: -40, z: -396 }, { x: 40, z: -424 }], w: 20 }])], props: [P('aFrame', 26, -434, -0.2, 1.15), P('crag', -40, -394, 0.3)], views: [{ out: 'h02', at: [-4, -232], aim: [-6, -358] }] },
  h07: { hole: 'alp-07', edit: [noBig, clear([{ pts: [{ x: -110, z: -474 }, { x: 0, z: -474 }], w: 34 }])], props: [P('logHut', -20, -480, -0.25, 1.15), P('woodPile', -44, -478, 0.1, 1.15), P('logHut', -98, -476, 0.4, 1.15)], views: [{ out: 'h07', at: [14, -262], aim: [-42, -410] }] },
  h08: { hole: 'alp-08', edit: [noBig, clear([{ pts: [{ x: -125, z: -318 }, { x: -80, z: -290 }], w: 30 }])], props: [P('chapel', -120, -322, 0.8)], views: [{ out: 'h08', at: [18, -205], aim: [-56, -292] }, { out: 'h08t', aim: [-59, -295], at: [0, -1] }] },
  c09: { hole: 'alp-09', edit: [noBig, clear([{ pts: [{ x: -140, z: -530 }, { x: 40, z: -545 }], w: 24 }])], props: [P('valleyStation', -47, -562, 0.9), P('pylon', 30, -590, 1.3), P('pylon', 130, -625, 1.3), P('chapel', -104, -560, 0.5), P('chalet', -78, -592, 0.4), P('aFrame', -128, -546, 0.7), P('logHut', 4, -556, -0.2), P('woodPile', 22, -552, -0.3), P('chaletTall', 56, -572, -0.5)], cable: cw('valleyStation', 2, 5), views: [{ out: 'c09', at: [20, -385], aim: [-30, -485] }, { out: 'c09w', cam: [-10, 14, -440, -36, 7, -560, 60] }] },
  // a real cliff under the tee. From the tee the game's camera then looks at the ground (SPEC §8), so this picture is a free camera
  k06: { hole: 'alp-06', edit: [noBig, ['-19 * ss(12, 140, -z)', '-19 * ss(12, 36, -z)'], [/  rocks: \[.*\n/, '']], props: [P('cliff', -26, -31, Math.PI + 0.15, 1.15), P('cliff', 0, -33, Math.PI, 1.15), P('cliff', 26, -31, Math.PI - 0.15, 1.15)], views: [{ out: 'k06', cam: [24, 9, -118, -2, 9, -30, 52] }] },
  // hole 2 again (owner: not sure about the tall stones)
  ...Object.fromEntries(Object.entries({ A: [], B: [P('boulder', -40, -392, 0.4, 0.8)], C: [P('crag', -40, -394, 0.3)] }).map(([k, rocks]) => ['h02' + k, { hole: 'alp-02', edit: [noBig, clear([{ pts: [{ x: -40, z: -396 }, { x: 40, z: -424 }], w: 20 }])], props: [P('aFrame', 26, -434, -0.2, 1.15), ...rocks], views: [{ out: 'h02' + k, at: [-4, -232], aim: [-6, -358] }] }])),
  // hole 4: boulders in and beside the creek, no chalets
  h04: { hole: 'alp-04', edit: [noBig], props: [P('boulder', 24, -402, 0.5, 0.65), P('boulder', -3, -404, 2.4, 0.6), P('boulder', 40, -432, 1.2, 0.8), P('boulder', -34, -352, 3.6, 0.8)], views: [{ out: 'h04', at: [2, -342], aim: [28, -522] }, { out: 'h04d', at: [4, -262], aim: [4, -400] }, { out: 'h04w', cam: [-30, 12, -340, 12, 1, -405, 56] }] },
  // hole 5 without the tall stone
  r05n: { hole: 'alp-05', edit: [noBig, [/  rocks: \[[\s\S]*?\n  \],\n/, ''], ['pine(24, -146, 1.3), pine(22, -124, 1.1), ', '']], props: [P('boulder', 37, -160, 0.4, 1.1), P('boulder', 60, -140, 2), P('slab', 21, -146, 0, 0.7)], views: [{ out: 'r05n', at: [2, -66], aim: [24, -210] }] },
} };
