// Round 1 pictures for rig.cjs: options A, B and C stand in the same spot and are shown one at a time. — Agent: artist
const K = ['A', 'B', 'C'], all = f => K.flatMap(f), per = f => K.map(k => ({ only: k, ...f(k) }));
const noBig = [/bigProps: \[[\s\S]*?\n    \],/, ''], noFence = [/fences: \[[\s\S]*?\}\],/, ''];
const line = (ids, cx, z) => { const W = ids.reduce((s, q) => s + q[1], 0); let x = cx - W / 2; return ids.map(([id, w, turn = 0, dz = 0]) => { x += w; return { id, x: x - w / 2, z: z + dz, turn }; }); };
const clear = pts => [/forest: \{/, `forest: { clear: ${JSON.stringify(pts)},`];
module.exports = { pieces: 'options.js', out: process.env.OUT ?? '/tmp/meadow-props', jobs: {
  close: { hole: 'mdw-16', w: 640, h: 330, edit: [noFence, noBig],
    props: all(k => [...line([[`hay${k}_cock`, 8], [`hay${k}_bale`, 6.5, 0.9], [`hay${k}_stack`, 14, k === 'A' ? 0 : 0.25], [`hay${k}_cart`, 13, 0.35]], -72, -238)]),
    views: per(k => ({ out: 'close-hay' + k, cam: [-72, 7, -201, -72, 4, -238, 34] })) },
  closeW: { hole: 'mdw-16', w: 640, h: 330, edit: [noFence, noBig],
    props: all(k => line([[`wall${k}_panel`, 6.45], [`wall${k}_stile`, 6.45], [`wall${k}_gate`, 15], [`wall${k}_panel`, 6.45], [`wall${k}_end`, 9]], -72, -238)),
    views: per(k => ({ out: 'close-wall' + k, cam: [-72, 6, -199, -72, 4, -238, 34] })) },
  closeG: { hole: 'mdw-16', w: 640, h: 330, edit: [noFence, noBig],
    props: all(k => [{ id: 'oak' + k, x: -84, z: -238 }, { id: 'stump' + k, x: -62, z: -222, turn: 0.5 }, { id: 'trunk' + k, x: -84, z: -330, turn: 0.35 }]),
    views: [...per(k => ({ out: 'close-oak' + k, cam: [-76, 9, -176, -76, 12, -238, 36] })), ...per(k => ({ out: 'close-trunk' + k, cam: [-72, 10, -293, -84, 2, -330, 46] }))] },
  p03: { hole: 'mdw-03', edit: [clear([{ pts: [{ x: -42, z: -178 }, { x: -16, z: -198 }, { x: 12, z: -200 }, { x: 40, z: -186 }], w: 15 }])],
    props: all(k => [[-34, -203], [-18, -211], [-2, -213], [15, -212], [31, -205], [45, -193]].map(([x, z], i) => ({ id: `hay${k}_cock`, x, z, turn: i, scale: 1 + 0.12 * (i % 3) }))), views: per(k => ({ out: 'p03' + k, hud: false })) },
  p18: { hole: 'mdw-18', edit: [clear([{ pts: [{ x: 22, z: -462 }, { x: 62, z: -478 }, { x: 98, z: -462 }], w: 15 }]), [/      \{ id: 'featherFlag', x: 28[\s\S]*?x: 89, z: -447, turn: -0.9 \},\n/, '']],
    props: all(k => [{ id: `hay${k}_cart`, x: 47, z: -492, turn: 0.2 }, { id: `hay${k}_bale`, x: 66, z: -492, turn: 1.1 }, { id: `hay${k}_bale`, x: 73, z: -494, turn: 1.9 }, { id: `hay${k}_stack`, x: 90, z: -491 }, { id: `hay${k}_cock`, x: 106, z: -484 }]),
    views: per(k => ({ out: 'p18' + k, at: [40, -345], aim: [62, -432] })) },
  p01: { hole: 'mdw-01', edit: [['[-44, -150], [-30, -100], [-24, -48]', '[-44, -178], [-18, -146], [-17, -100], [-22, -48]'], clear([{ pts: [{ x: -14, z: -40 }, { x: -14, z: -152 }], w: 14 }])],
    props: all(k => [{ id: `wall${k}_gate`, x: -27, z: -138, turn: 0.5 }, ...[0, 1, 2].map(i => ({ id: `wall${k}_${['panel', 'stile', 'end'][i]}`, x: -37.5 - i * 6, z: -131 + i * 3.4, turn: i === 2 ? 0.5 + Math.PI : 0.5 })), { id: `wall${k}_panel`, x: -20.5, z: -116, turn: 1.5 }, { id: `wall${k}_panel`, x: -20.5, z: -109.5, turn: 1.6 }, { id: `wall${k}_end`, x: -20.7, z: -103, turn: -1.5 }]),
    views: per(k => ({ out: 'p01' + k })) },
  // the giants cast a big painted shadow, so each option loads its own hole
  ...Object.fromEntries(K.flatMap(k => [
    ['p13' + k, { hole: 'mdw-13', edit: [[/oak\(-38, -165[\s\S]*?oak\(-36.5, -195.5, 0.85\),/, '']],
      props: [{ id: 'oak' + k, x: -44, z: -178, turn: k === 'C' ? 0.3 : -0.3 }, { id: 'stump' + k, x: -25, z: -158, turn: 1, scale: 0.6 }],
      views: [{ out: 'p13' + k, at: [4, -85], aim: [-36, -205] }] }],
    ['p11' + k, { hole: 'mdw-11', edit: [[/\{ cx: -17.6[\s\S]*?seed: 113, depth: 1.4, blend: 0.5 \},/, '']],
      props: [{ id: 'trunk' + k, x: { A: -2, B: 0, C: -8 }[k], z: -191, turn: { A: 0.12, B: -0.06, C: 0.4 }[k] }],
      views: [{ out: 'p11' + k, at: [-3, -122], aim: [0, -228] }] }],
  ])),
  // flowers on the yellow land: buttercups stay in the rough, other colours beyond OB
  ...Object.fromEntries(Object.entries({ now: null, A: ['propB', 'propB'], B: ['propB', 'propSnow'], C: ['water', 'propSnow'] }).map(([k, s]) => ['fl' + k, { hole: 'mdw-16', w: 390, h: 844, edit: [noFence, noBig],
    setEdit: s && [[/      \{ id: 'flowerPatch', perHa: 60[^\n]*\n[^\n]*\n/, `      { id: 'flowerPatch', perHa: 60, cluster: { count: [3, 5], radius: 3 }, on: ['rough'] }, { id: 'flowerPatch', slots: { petal: 'propB' }, perHa: 30, cluster: { count: [2, 4], radius: 3 }, on: ['rough'] },
      ${[...new Set(s)].map(c => `{ id: 'flowerPatch', slots: { petal: '${c}' }, perHa: ${s[0] === s[1] ? 700 : 350}, cluster: { count: [2, 4], radius: 3 }, on: ['ob'] },`).join('')}\n`]],
    views: [{ out: 'fl' + k, at: [-36, -240], aim: [-120, -262], hud: false }] }])),
} };
