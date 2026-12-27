// MP1: the shapes of the mountain's props (DESIGN §8b "Mountain huts and the cableway", the artist's owner-approved spec
// docs/art/mountain-props/SPEC.md, PR #321). Pure (no Three.js, no DOM), tested in tests/mountain-props.test.js, which
// compares every vertex with the artist's reference geometry (docs/art/mountain-props/pieces.js).
// Same form as core/meadowPropShapes.js: a piece → { body: [parts] }, a part { positions, indices, w, lo, hi }, a vertex's
// colour = mix(slot lo, slot hi, w) (sRGB). Metres AS DRAWN (library size 1), y up, the foot centre at the origin, front
// facing +z. Three groups, by what the game does with them:
//   MOUNTAIN_SHAPES  man-made, beside the course only (library bigProps, ob: 'edge')
//   CABIN, HANG      the cableway's cabin and where each tower holds the two cables (core/cableway.js)
//   ROCK_SHAPES      MP2: the rocks in play, each a list of stones; what is drawn is also what the ball hits (core/rocks.js)
import { TAU, rnd, P, xf, box, bar, lathe, lump } from './propParts.js';

// ---- paints ----
const WOOD = (p, w = null) => P(p, 'dark', 'wood', w), DARK = p => P(p, 'dark'), RED = p => P(p, 'red'), WHITE = p => P(p, 'white'), GLASS = p => P(p, 'glass');
const ROOF = p => P(p, 'roof', 'white', 0.12), STONE = (p, w = null) => P(p, 'rockLow', 'rock', w), GOLD = p => P(p, 'gold'), STEEL = p => P(p, 'steel', 'white', 0.35);

// ---- parts ----
// a gable prism (its top closed, its bottom open), w across, d deep, from y to y + h
const gable = (x, y, z, w, h, d) => xf({ positions: [-w / 2, 0, -d / 2, w / 2, 0, -d / 2, 0, h, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2, 0, h, d / 2], indices: [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4], w: [0, 0, 1, 0, 0, 1] }, { x, y, z });
// a roof of two thick slabs meeting at the ridge: overhang o, slab t thick
const roofs = (x, y, z, w, h, d, o, t) => { const a = Math.atan2(h, w / 2), L = (w / 2 + o) / Math.cos(a); return [-1, 1].map(s => xf(box(0, -t / 2, 0, L, t, d + 2 * o), { rz: -s * a, x: x + s * L / 2 * Math.cos(a), y: y + h - L / 2 * Math.sin(a) + t * 0.6, z })); };
// a drum lying along z (a wheel seen from the front)
const disc = (x, y, z, r, t, n = 12) => xf(lathe([[0, -t / 2, 0], [r, -t / 2, 0], [r, t / 2, 1], [0, t / 2, 1]], n), { x, y, z, rx: Math.PI / 2 });
const flowerbox = (x, y, z, w) => [P(box(x, y, z, w, 0.5, 0.7), 'mossLow', 'moss'), RED(box(x, y + 0.45, z, w * 0.9, 0.4, 0.6))];
// n log courses, every other one a little shorter, so the corners read as crossed logs
const logs = (x, y, z, w, d, n, h = 1) => Array.from({ length: n }, (_, i) => WOOD(box(x, y + (i + 0.5) * h, z, w - (i % 2) * 0.5, h * 0.92, d - ((i + 1) % 2) * 0.5), 0.25 + (i % 2) * 0.55));
const flagPole = (x, z, h) => [WOOD(bar([x, 0, z], [x, h, z], 0.35), 0.8), RED(box(x + 1.7, h - 1.2, z, 3.2, 2.2, 0.15)), WHITE(box(x + 1.7, h - 1.2, z, 1.5, 0.45, 0.25)), WHITE(box(x + 1.7, h - 1.2, z, 0.45, 1.5, 0.25))];
const roofStones = (y, w, d) => [[-w, d], [w * 0.9, -d], [w, d * 0.8], [-w * 0.9, -d * 0.9]].map(([x, z], i) => STONE(lump(x, y, z, 0.7, 0.45, 0.7, i + 2, { split: false }), 0.8));

// a chalet on a stone base, open at the front, a red cable wheel inside, a round sign in the gable
const station = () => [
  STONE(box(0, 0.55, 0, 11.2, 1.7, 17), 0.75), ...[-6.55, 6.55].map(x => STONE(box(x, 2, 0, 1.9, 4.6, 17), 0.75)), ...[-6.4, 6.4].map(x => WOOD(box(x, 8, 0, 1.4, 7.6, 16))), WOOD(box(0, 8, -7.4, 13, 7.6, 1.2)), P(box(0, 6.6, 2.5, 11.6, 10.6, 0.3), 'inside'),
  WOOD(gable(0, 11.7, -7.6, 14.4, 4.4, 0.8), 0.8), WOOD(gable(0, 11.7, 6.4, 14.4, 4.4, 0.8), 0.8), WOOD(box(0, 11.9, 7.4, 15, 1, 1)),
  ...roofs(0, 11.7, 0, 14.4, 4.6, 16, 2, 0.8).map(ROOF),
  RED(disc(0, 10.1, 3.4, 2.8, 0.7)), WHITE(disc(0, 10.1, 3.9, 1.75, 0.3)), RED(disc(0, 10.1, 4.2, 0.75, 0.5, 8)), WHITE(disc(0, 14.1, 7, 1.15, 0.3, 10)), RED(disc(0, 14.1, 7.25, 0.65, 0.2, 8)),
  ...[-1, 1].flatMap(s => [GLASS(box(s * 7.15, 8, -2, 0.2, 2.4, 3)), GLASS(box(s * 7.15, 8, 3.6, 0.2, 2.4, 3)), ...flowerbox(0, 0, 0, 3.4).map(p => xf(p, { ry: Math.PI / 2, x: s * 7.4, y: 6.4, z: -2 }))]),
];

export const MOUNTAIN_SHAPES = {
  mountainStation: () => ({ body: station() }),
  // the same house with a lower waiting room on its +x side, a bench and a clock on a post: the end of the line
  valleyStation: () => ({ body: [...station(),
    STONE(box(12, 1, -1.5, 9.4, 2.6, 11), 0.75), WOOD(box(11.8, 4.4, -1.5, 8.6, 4.6, 10)), ROOF(xf(box(0, 0, 0, 11.4, 0.8, 12.6), { x: 12.2, y: 7.5, z: -1.5, rz: -0.2 })),
    GLASS(box(12.4, 4.8, 3.6, 4, 2, 0.25)), ...flowerbox(12.4, 3.3, 3.9, 4.6),
    WOOD(bar([18, 0, 7], [18, 7.6, 7], 0.5)), WHITE(disc(18, 8.4, 7, 1.5, 0.5, 10)), DARK(box(18, 8.8, 7.32, 0.25, 1, 0.12)), DARK(box(18.35, 8.4, 7.32, 0.8, 0.25, 0.12)),
    WOOD(box(12, 1.6, 6, 4.6, 0.35, 1.3), 1), DARK(box(12, 0.8, 6, 3.6, 1.4, 0.6))] }),
  // two leaning timber legs on a stone foot; its wide side is x, so the cables run along z
  pylon: () => ({ body: [
    STONE(box(0, 0.4, 0, 9.5, 2.4, 5, 0.86), 0.7), ...[-1, 1].map(s => WOOD(bar([s * 4, 1, 0], [s * 1.9, 24.5, 0], 1.35, 1.5))), ...[8, 15.5].map(y => WOOD(box(0, y, 0, 8.4 - y * 0.2, 1, 1), 0.9)),
    WOOD(bar([-3.2, 8, 0], [2.3, 15.5, 0], 0.75), 0.6), WOOD(box(0, 24.2, 0, 10, 1.3, 1.5), 0.9),
    ...[-1, 1].flatMap(s => [RED(box(s * 5, 25.2, 0, 0.8, 1, 3.4)), WOOD(bar([s * 2.2, 21.6, 0], [s * 4.1, 24, 0], 0.7))]),
    ...roofs(0, 26.4, 0, 12, 1.8, 2.6, 0.8, 0.5).map(ROOF), WOOD(box(0, 25.8, 0, 0.9, 2.6, 0.9))] }),
  // roofs down to the ground, one window with flowers, a red flag with a white cross
  aFrame: () => ({ body: [
    STONE(box(0, 0.3, 0, 11, 2, 9.4), 0.7), WOOD(gable(0, 1.2, 0, 9.6, 10, 8.4), 0.7), ...roofs(0, 1.2, 0, 9.6, 10, 8.4, 0.9, 0.7).map(ROOF),
    DARK(box(0, 3, 4.3, 2.2, 3.6, 0.2)), GLASS(box(0, 7, 4.3, 1.5, 1.5, 0.2)), ...flowerbox(0, 5.7, 4.6, 2.4), ...flagPole(7.4, 3, 11)] }),
  // log walls on four mushroom-shaped stone feet, stones on the roof, wooden steps
  logHut: () => ({ body: [
    ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [STONE(xf(lathe([[1, -0.8, 0], [0.62, 1.6, 0.6]], 6), { x: a * 3.4, z: b * 2.8 })), STONE(xf(lathe([[0, 1.6, 0], [1.5, 1.6, 0.6], [1.3, 2.05, 1], [0, 2.05, 1]], 7), { x: a * 3.4, z: b * 2.8 }))])),
    ...logs(0, 2.05, 0, 9, 7.8, 5, 1), WOOD(gable(0, 7, 0, 8.6, 3.2, 7.4), 0.4), ...roofs(0, 7, 0, 8.6, 3.2, 7.4, 1.4, 0.65).map(ROOF),
    WOOD(box(0, 4.2, 4, 2.4, 3.8, 0.25), 1), ...[-1, 1].flatMap(s => [GLASS(box(s * 2.9, 4.8, 3.95, 1.3, 1.4, 0.2)), ...flowerbox(s * 2.9, 3.8, 4.15, 1.7)]),
    WOOD(box(0, 1.4, 4.9, 2.6, 0.4, 1.4), 1), WOOD(box(0, 0.5, 6, 2.6, 0.4, 1.4), 1), ...roofStones(8.9, 2.9, 2.6)] }),
  // three rows of cut logs, their ends to the front, under a sloping roof
  woodPile: () => ({ body: [
    ...[-6, 6].flatMap(x => [-1.3, 1.3].map(z => WOOD(bar([x, -0.6, z], [x, z > 0 ? 5.6 : 4.8, z], 0.55)))), P(box(0, 2.2, 0, 11.2, 4.2, 1.8), 'dark'),
    ...Array.from({ length: 27 }, (_, i) => { const row = Math.floor(i / 9); return P(disc(-4.8 + (i % 9) * 1.15 + (row % 2) * 0.55, 0.9 + row * 1.25, 0, 0.6, 2.5, 6), 'wood', 'cut', i % 3 ? 0.75 : 0.45); }),
    ROOF(xf(box(0, 0, 0, 14.4, 0.5, 5), { y: 5.4, rx: 0.22 }))] }),
  // white walls, a grey roof, a tower with a golden bell and a tall red spire
  chapel: () => ({ body: [
    STONE(box(0, 0.4, 0, 12, 1.8, 19), 0.7), WHITE(box(0, 5.1, -1.2, 10.4, 8, 15)), WHITE(gable(0, 9.1, -1.2, 10.4, 5.4, 15)), ...roofs(0, 9.1, -1.2, 10.4, 5.4, 15, 0.9, 0.6).map(ROOF),
    WHITE(box(0, 9, 6.4, 5.4, 16, 5.4)), DARK(box(0, 14.6, 6.4, 5.6, 2.8, 2.6)), DARK(box(0, 14.6, 6.4, 2.6, 2.8, 5.6)), GOLD(xf(lathe([[1.1, -1.1, 0], [0.8, 0.2, 1], [0, 1, 1]], 8), { y: 14.6, z: 9.1 })),
    RED(xf(lathe([[4.7, 17, 0], [1.9, 20, 0.5], [0, 30, 1]], 4, { turn: TAU / 8 }), { z: 6.4 })), GOLD(bar([0, 29.6, 6.4], [0, 32.6, 6.4], 0.35)), GOLD(box(0, 31.6, 6.4, 1.5, 0.35, 0.35)),
    WOOD(box(0, 3.1, 9.2, 2.4, 4.2, 0.3)), GLASS(disc(0, 9.2, 9.2, 1.1, 0.25, 8)), ...[-1, 1].flatMap(s => [-5.4, -1, 3].map(z => GLASS(box(s * 5.25, 5.4, z - 0.6, 0.2, 3.4, 1.5))))] }),
};
// The pieces much longer than they are deep (both lie along x): a narrow painted shadow and their own drop, as the
// meadow's LONG_PIECES
export const MOUNTAIN_LONG = Object.freeze(['pylon', 'woodPile']);

// ---- the cableway ----
// a square red cabin with a band of windows; its origin is the point on the cable, it hangs 8 m down
export const CABIN = () => [
  STEEL(box(0, 0.1, 0, 0.7, 0.7, 2.6)), STEEL(bar([0, 0, 0], [0, -2.7, 0], 0.5)), RED(box(0, -6.6, 0, 4, 1.9, 5.8)), GLASS(box(0, -4.7, 0, 3.7, 2.1, 5.5)),
  ...[-1, 1].flatMap(s => [-1, 1].map(q => RED(box(s * 1.75, -4.7, q * 2.65, 0.55, 2.1, 0.55)))), ...[-1, 1].map(s => RED(box(s * 1.85, -4.7, 0, 0.35, 2.1, 0.5))),
  WHITE(box(0, -3.3, 0, 4.5, 0.8, 6.3, 0.72)), WHITE(box(0, -6.4, 0, 4.12, 0.5, 5.92)), DARK(box(0, -7.75, 0, 3.4, 0.5, 5))];
// where a tower holds the two cables, in its own frame: [half the gap (x), height (y), z]
export const HANG = Object.freeze({ mountainStation: Object.freeze([3.2, 10, 9]), valleyStation: Object.freeze([3.2, 10, 9]), pylon: Object.freeze([5.75, 25.5, 0]) });

// ---- the rocks in play (MP2) ----
// ROCK_SHAPES[id]() → its stones, each { body: [painted parts], x, z (its middle), r (its reach), foot (m its drawing goes
// under the ground), ground: the stone whose ground it stands on (its own index, or another's) }. Every stone is convex:
// core/rocks.js makes the ball's solid from these same faces, so never add a dent.
// shade by height: dark foot, light head
const rise = p => { let lo = Infinity, hi = -Infinity; for (let i = 1; i < p.positions.length; i += 3) { lo = Math.min(lo, p.positions[i]); hi = Math.max(hi, p.positions[i]); } return { ...p, w: p.w.map((_, i) => Math.min(1, Math.max(0, (p.positions[i * 3 + 1] - lo) / (hi - lo)))) }; };
// a shape in stone, every face its own tone; the faces that look up get their own colour (moss, or pale stone on the slab)
function rocky(p, { cap = 'moss', at = 0.8, minY = 1, vary = 0.16 } = {}) {
  const shade = rnd(p.indices.length + Math.round(Math.abs(p.positions[0]) * 10));
  const side = { positions: [], indices: [], w: [] }, top = { positions: [], indices: [], w: [] }, q = rise(p);
  for (let i = 0; i < p.indices.length; i += 3) {
    const v = [0, 1, 2].map(k => { const j = p.indices[i + k]; return [...p.positions.slice(j * 3, j * 3 + 3), q.w[j]]; });
    const a = v[1].map((c, k) => c - v[0][k]), b = v[2].map((c, k) => c - v[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const up = Math.abs(n[1]) / (Math.hypot(...n) || 1), o = cap && up > at && (v[0][1] + v[1][1] + v[2][1]) / 3 > minY ? top : side;
    const tone = (shade() - 0.5) * 2 * vary;
    for (const c of v) { o.indices.push(o.positions.length / 3); o.positions.push(c[0], c[1], c[2]); o.w.push(o === top ? (cap === 'moss' ? 0.75 : 0.4) + tone : Math.max(0, Math.min(1, 0.08 + 0.72 * c[3] + tone))); }
  }
  return [P(side, 'rockLow', 'rock'), ...(top.w.length ? [P(top, cap === 'moss' ? 'mossLow' : 'rock', cap)] : [])];
}
// a ball-shaped stone of radius r, its middle `up` m above the ground
const ball = (x, z, r, up, seed, o = {}) => rocky(lump(x, up, z, r * 1.03, r * 1.03, r * 1.03, seed, { rough: 0.025 }), { at: 0.76, minY: up + r * 0.5, ...o });
// a turned shape whose top point (its last ring) is moved sideways by [dx, dz]
const domed = (p, n, [dx, dz]) => ({ ...p, positions: p.positions.map((v, i) => (i < p.positions.length - n * 3 ? v : i % 3 === 0 ? v + dx : i % 3 === 2 ? v + dz : v)) });
// an upright rock with nearly straight sides, r wide and h high; lean = where its top's highest point is
const post = (x, z, r, h, seed, n, lean) => rocky(domed(lathe([[r * 1.04, -2.5, 0], [r * 1.05, h * 0.3, 0.4], [r * 1.02, h * 0.7, 0.7], [r, h - r * 0.22, 0.9], [r * 0.78, h, 1], [0, h + r * 0.1, 1]], n, { bump: 0.035, seed, turn: seed }), n, lean), { at: 0.55, minY: h - r * 0.6 }).map(p => xf(p, { x, z }));
// A ledge rises toward the taller stones standing against it (its top point is 0.6 r that way, inside its rim): a ball on it
// always rolls away from them, never into the corner.
function leanOf(list, i) {
  const [x, z, r, h] = list[i];
  let dx = 0, dz = 0;
  for (const [X, Z, R, H] of list) { const l = Math.hypot(X - x, Z - z); if (H > h && l < R + r) { dx += (X - x) / l; dz += (Z - z) / l; } }
  const l = Math.hypot(dx, dz);
  return l ? [dx / l * r * 0.6, dz / l * r * 0.6] : [0, 0];
}
// [x, z, radius, height of the middle] / [x, z, radius, height of the rim], m
const BOULDER = [[0, 0, 6.2, 4], [7.2, 2.8, 2.5, 1.6], [-6.4, 3.4, 1.8, 1.1]];
const CRAG = [[0, 0, 5, 4.6], [-1, -0.6, 3.9, 8.4], [-0.3, -1.2, 2.8, 11.8], [-1.2, -1.4, 1.7, 14.4], [4.6, 1.8, 3, 2.8], [-4.8, 2.4, 2.4, 2]];
const CLIFF = [[-8.8, 0, 4.4, 13], [-1.4, -0.6, 4.8, 16], [6.8, 0.2, 4.6, 14], [-5.2, 4, 3.1, 7], [2.8, 4.1, 3.3, 8.4], [10.6, 3.4, 2.8, 6]];
const FOOT = 2.5;
export const ROCK_SHAPES = {
  // one ball-shaped rock with moss on top and two small stones beside it
  boulder: () => BOULDER.map(([x, z, r, up], i) => ({ body: ball(x, z, r, up, 3 + i, i ? { cap: null } : {}), x, z, r, foot: r - up, ground: i })),
  // a low round table, a little higher in the middle
  slab: () => [{ body: rocky(lathe([[6.9, -2, 0], [7.15, 1.1, 0.5], [6.75, 2, 1], [0, 2.45, 1]], 14, { bump: 0.02, seed: 4 }), { cap: 'pale', at: 0.9 }), x: 0, z: 0, r: 7, foot: 2, ground: 0 }],
  // a rocky peak in four mossy steps (they stand in each other, so on one ground) and two low stones beside it
  crag: () => CRAG.map(([x, z, r, h], i) => ({ body: post(x, z, r, h, 11 + i * 3, 9 - (i > 2), leanOf(CRAG, i)), x, z, r, foot: FOOT, ground: i < 4 ? 0 : i })),
  // six fat columns, three high at the back and three low in front
  cliff: () => CLIFF.map(([x, z, r, h], i) => ({ body: post(x, z, r, h, 3 + i, 9, leanOf(CLIFF, i)), x, z, r, foot: FOOT, ground: i })),
};
