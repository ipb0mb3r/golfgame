// Round 1 pictures (rig.cjs). — Agent: artist
const noBig = [/bigProps: \[[\s\S]*?\n    \],/, ''], noFence = [/fences: \[[\s\S]*?\}\],/, ''];
const jobs = {};
// close views: a line-up on the yellow land beside hole 16
const line = (ids, gap, dz = 0) => { const n = ids.length; return ids.map(([id, w, turn = 0, z = 0], i) => ({ id, x: -72 + ids.slice(0, i).reduce((s, q) => s + q[1], 0) + w / 2 - ids.reduce((s, q) => s + q[1], 0) / 2, z: -238 + z, turn, scale: 1 })); };
const close = (name, ids, cam) => { jobs[name] = { hole: 'mdw-16', w: 640, h: 330, dpr: 2, edit: [noFence, noBig], props: line(ids), views: [{ out: name, cam }] }; };
for (const k of ['A', 'B', 'C']) {
  close('close-hay' + k, [['hay' + k + '_cock', 8], ['hay' + k + '_bale', 6.5, 0.9], ['hay' + k + '_stack', 14, k === 'A' ? 0 : 0.25], ['hay' + k + '_cart', 13, 0.35]], [-72, 7, -201, -72, 4, -238, 34]);
  close('close-wall' + k, [['wall' + k + '_panel', 6.45], ['wall' + k + '_stile', 6.45], ['wall' + k + '_gate', 15], ['wall' + k + '_panel', 6.45], ['wall' + k + '_end', 9]], [-72, 7, -196, -72, 4, -238, 36]);
  close('close-giant' + k, [['oak' + k, 38], ['stump' + k, 12, 0, 12]], [-74, 9, -170, -72, 12, -238, 36]);
  close('close-trunk' + k, [['trunk' + k, 40, 0.15]], [-72, 9, -200, -72, 3, -238, 48]);
}
module.exports = { out: process.env.OUT, jobs };
