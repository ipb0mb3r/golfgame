// MP1: the cableway of a hole (DESIGN §8b "The cableway", docs/art/mountain-props/SPEC.md §4). Pure (no Three.js, no DOM),
// tested in tests/cableway.test.js; numbers: config CABLEWAY; drawing: src/game/cableway.js. Looks only: no collider.
//   scenery.cableway: { towers: [{ id, x, z, turn?, scale? }, …], cabins? }
// The towers are big props in the order of the line: pylons, and a station at either end or both. Left out, `turn` follows
// the line: a station's open front faces the next tower, a pylon stands across the line.
// Two cables join the towers. The cabins run on ONE loop: down one cable, round the end, up the other, round the other end.
// Nobody may ever see a cabin turn round an end. So an end is either a station (the cabin turns inside the house, behind
// its dark doorway) or OPEN: a line that ends at a pylon runs on past it by itself (cablewayPlan), straight ahead, on more
// pylons, until it is CABLEWAY.open.far m from the whole course; over the last stretch the cables and the cabins fade out.
import { BIG_PROPS, CABLEWAY as C, TUNABLES } from './config.js';
import { HANG } from './mountainPropShapes.js';
import { bigPropsError, footprintOf, placedFormatError, placeBigProps, toBox } from './bigProps.js';
import { bigPropShape } from './bigPropShapes.js';
import { convexHull, inPlayUnder, placeOutline, placePoint, toOutline } from './footprint.js';
import { flyoverRoute } from './views.js';

const isStation = id => id === 'mountainStation' || id === 'valleyStation';
const TAU = Math.PI * 2, wrap = a => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI;

// The format of scenery.cableway (validateHole): → an error message or null
export function cablewayFormatError(cw) {
  if (cw === undefined) return null;
  const at = 'scenery.cableway';
  if (!cw || typeof cw !== 'object' || Array.isArray(cw)) return `${at} must be { towers: [{ id, x, z, turn, scale }, …], cabins }`;
  for (const k of Object.keys(cw)) if (!['towers', 'cabins'].includes(k)) return `${at} has an unknown key "${k}" (known: towers, cabins)`;
  if (!Array.isArray(cw.towers) || cw.towers.length < 2) return `${at}.towers must list at least 2 towers, in the order of the line`;
  const e = placedFormatError(cw.towers, 'cableway.towers');
  if (e) return e;
  for (const [i, t] of cw.towers.entries()) {
    if (!Object.hasOwn(HANG, t.id)) return `${at}.towers[${i}] (${t.id}) is not a cableway tower (use ${Object.keys(HANG).join(', ')})`;
    if (isStation(t.id) && i > 0 && i < cw.towers.length - 1) return `${at}.towers[${i}] (${t.id}): a station can only be the first or the last tower; use a pylon between them`;
  }
  if (cw.cabins !== undefined && !(Number.isInteger(cw.cabins) && cw.cabins >= 1 && cw.cabins <= C.maxCabins)) return `${at}.cabins must be a whole number, 1–${C.maxCabins} (got ${cw.cabins})`;
  return null;
}

// The towers as big props, each with its turn: its own, else along the line. → [{ id, x, z, turn, scale? }]
export const cablewayTowers = cw => (cw?.towers ?? []).map((t, i, all) => {
  const way = q => { const L = Math.hypot(q.x - t.x, q.z - t.z) || 1; return [(q.x - t.x) / L, (q.z - t.z) / L]; };
  const a = all[i - 1], b = all[i + 1], to = b ? way(b) : way(a), from = a && b ? way(a) : [0, 0]; // an end faces its only neighbour, a tower in between splits its bend evenly
  return { ...t, turn: t.turn ?? Math.atan2(to[0] - from[0], to[1] - from[1]) };
});

// The whole line of a hole: its towers, plus, past every end that is a pylon, what the line runs on over (looks only):
//   → { towers: [{ id, x, z, turn, scale? }] (the run-on's pylons in their places in the line), first (the index of the
//     hole's own towers[0]), own (how many are the hole's own), ends: [start, end] = { x, z, turn, y (the ground) } where the run-on is
//     faded out completely and the cabins turn, or null at a station }
// The run-on goes straight on in the direction of the last span, until its end is CABLEWAY.open.far m from the hole's map
// box, so from everywhere in play and from the flyover too. Its pylons stand evenly, before the fade, on the drawn land.
export function cablewayPlan(cw, hole) {
  const own = cablewayTowers(cw), O = C.open, m = hole.scenery?.mesh;
  const onLand = (x, z) => !m || (x > m.xs[0][0] + O.land && x < m.xs.at(-1)[1] - O.land && z > m.zs[0][0] + O.land && z < m.zs.at(-1)[1] - O.land);
  const runOn = (t, next) => {
    if (!t || isStation(t.id)) return { more: [], end: null };
    const L = Math.hypot(t.x - next.x, t.z - next.z) || 1, ux = (t.x - next.x) / L, uz = (t.z - next.z) / L, turn = Math.atan2(-ux, -uz), at = r => ({ x: t.x + ux * r, z: t.z + uz * r, turn });
    let r = O.min;
    while (r < O.max && toBox(hole.map, t.x + ux * r, t.z + uz * r) < O.far) r += 10;
    const n = Math.max(0, Math.ceil((r - O.fade - O.slack) / O.span));
    return { more: Array.from({ length: n }, (_, k) => ({ id: 'pylon', ...at((r - O.fade) * (k + 1) / n) })).filter(p => onLand(p.x, p.z)), end: { ...at(r), y: hole.heightAt(t.x + ux * r, t.z + uz * r) } };
  };
  const a = runOn(own[0], own[1]), b = runOn(own.at(-1), own.at(-2));
  return { towers: [...a.more.reverse(), ...own, ...b.more], first: a.more.length, own: own.length, ends: [a.end, b.end] };
}
// How many cabins the whole loop carries: the hole's `cabins` hang between its own towers, the run-on keeps their spacing
export function cabinCount(cw, { towers, first, own, ends }) {
  const n = cw?.cabins ?? C.cabins, all = [ends[0], ...towers, ends[1]].filter(Boolean), sum = l => l.slice(1).reduce((t, p, i) => t + Math.hypot(p.x - l[i].x, p.z - l[i].z), 0);
  return Math.round(n * sum(all) / sum(towers.slice(first, first + own)));
}
// How much of the line is seen at (x, z): 1, and past an open end down to 0 shortly before the cabins turn there
export function lineFade(ends, x, z) {
  let a = 1;
  for (const e of ends) if (e) { const d = (e.x - x) * -Math.sin(e.turn) + (e.z - z) * -Math.cos(e.turn), t = Math.min(1, Math.max(0, (d - C.open.gone) / (C.open.fade - C.open.gone))); a = Math.min(a, t * t * (3 - 2 * t)); }
  return a;
}

// a tower's own point (lx, ly, lz) in the world
const at3 = (t, lx, ly, lz) => { const [x, z] = placePoint(t, lx, lz); return [x, t.y + ly * t.scale, z]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// which local x side of each tower the first cable takes (±1): always the nearer side of the next tower, so the two never cross
function sidesOf(towers) {
  const s = [-1], ends = (i, side) => at3(towers[i], side * HANG[towers[i].id][0], HANG[towers[i].id][1], HANG[towers[i].id][2]);
  for (let i = 1; i < towers.length; i++) {
    const cost = k => dist(ends(i - 1, s[i - 1]), ends(i, k)) + dist(ends(i - 1, -s[i - 1]), ends(i, -k));
    s.push(cost(1) < cost(-1) ? 1 : -1);
  }
  return s;
}
// One cable from tower i to the next, on side k (±1) of the line: CABLEWAY.pieces + 1 points, sagging
function spanPoints(towers, sides, i, k) {
  const [a, b] = [i, i + 1].map(j => { const [gap, y, z] = HANG[towers[j].id]; return at3(towers[j], k * sides[j] * gap, y, z); });
  const sag = C.sag * dist(a, b);
  return Array.from({ length: C.pieces + 1 }, (_, n) => { const t = n / C.pieces, p = a.map((v, j) => v + (b[j] - v) * t); p[1] -= sag * 4 * t * (1 - t); return p; });
}
// The way round an end, from its side `from` (±1) to the other, both cable ends left out: in a station straight in through
// its doorway and across behind the dark wall, at an open end a bend nobody sees (faded out)
function turnPoints(tower, from, away) {
  const [gap, y, z] = HANG[tower.id], station = isStation(tower.id), z0 = station ? C.dockZ : z, deep = station ? C.dockDeep : gap, dir = station ? -1 : away;
  const arc = Array.from({ length: 9 }, (_, i) => at3(tower, from * gap * Math.cos(i * Math.PI / 8), y, z0 + dir * deep * Math.sin(i * Math.PI / 8)));
  return station ? arc : arc.slice(1, -1);
}
// which way (±1 along its z) an open end's loop bulges: away from its neighbour
const awayOf = (t, next) => { const [x, z] = [next.x - t.x, next.z - t.z]; return x * Math.sin(t.turn) + z * Math.cos(t.turn) > 0 ? -1 : 1; };
// The line's points in order: an open end holds the cables like a pylon as high as the tower before it, or on higher ground
const endPoint = (e, t) => (e ? [{ id: 'pylon', ...e, y: Math.max(e.y ?? -Infinity, t.y), scale: t.scale }] : []);
const withEnds = (towers, [a, b]) => [...endPoint(a, towers[0]), ...towers, ...endPoint(b, towers.at(-1))];

// The whole line. placed = its towers, placed (y and the effective scale: placeBigProps), ends = cablewayPlan's. → {
//   loop: { pts: [[x, y, z], …] (closed: the last joins the first), at: m along the loop at each point, length },
//   lines: the two drawn cables, open polylines [[x, y, z], …] }
export function layCableway(placed, ends = [null, null]) {
  const towers = withEnds(placed, ends), n = towers.length, sides = sidesOf(towers), last = towers[n - 1];
  const track = k => { const out = []; for (let i = 0; i + 1 < n; i++) out.push(...spanPoints(towers, sides, i, k).slice(i ? 1 : 0)); return out; };
  const a = track(1), b = track(-1), far = turnPoints(last, sides[n - 1], awayOf(last, towers[n - 2])), near = turnPoints(towers[0], -sides[0], awayOf(towers[0], towers[1]));
  const pts = [...a, ...far, ...[...b].reverse(), ...near], at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + dist(pts[i - 1], pts[i]));
  // drawn: into a station through its dark wall
  const inside = (t, side) => (isStation(t.id) ? [at3(t, side * HANG[t.id][0], HANG[t.id][1], C.dockZ)] : []);
  const lines = [a, b].map((l, j) => { const k = j ? -1 : 1; return [...inside(towers[0], k * sides[0]), ...l, ...inside(last, k * sides[n - 1])]; });
  return { loop: { pts, at, length: at.at(-1) + dist(pts.at(-1), pts[0]) }, lines };
}
// The point s m along the loop → [x, y, z]
export function loopPoint({ pts, at, length }, s) {
  s = ((s % length) + length) % length;
  let lo = 0, hi = at.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (at[m] <= s) lo = m; else hi = m - 1; }
  const a = pts[lo], b = pts[(lo + 1) % pts.length], end = lo + 1 < at.length ? at[lo + 1] : length, t = end > at[lo] ? (s - at[lo]) / (end - at[lo]) : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
// Cabin i of n after the loop has run `run` m: its point on the cable and its turn about y (along the cable, read over
// its own length so it swings round a bend softly). It always hangs straight down.
export function cabinAt(loop, i, n, run) {
  const s = (i + 0.4) / n * loop.length + run, [x, y, z] = loopPoint(loop, s), a = loopPoint(loop, s - C.cabin.halfD), b = loopPoint(loop, s + C.cabin.halfD);
  return { x, y, z, turn: Math.atan2(b[0] - a[0], b[2] - a[2]) };
}
// A cabin as a box for core/nearProps.js (written into `box` when given: it moves every frame)
export function cabinBox(c, box = {}) {
  const { halfW, halfD, down, up } = C.cabin;
  return Object.assign(box, { x: c.x, z: c.z, turn: c.turn, x0: -halfW, x1: halfW, z0: -halfD, z1: halfD, y0: c.y - down, y1: c.y + up, open: false });
}
// The drawn cables as one merged part (core/bigPropShapes.js form, world space), four-sided, and its pieces for
// core/nearProps.js: { positions, indices, w, lo, hi, alpha, tris, segments: [{ box, ranges }] }. One sees past a cable: `open`.
// alpha: how much of each vertex is seen (lineFade).
export function cableGeometry(lines, ends = [null, null]) {
  const positions = [], indices = [], segments = [], alpha = [], r = C.r;
  for (const pts of lines) {
    const base = positions.length / 3;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1, l = Math.hypot(h, dy) || 1;
      const nx = -dz / h * r, nz = dx / h * r, ux = -dy / l * dx / h * r, uy = h / l * r, uz = -dy / l * dz / h * r; // across, and square to the cable
      for (const [s, t] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) positions.push(p[0] + nx * s + ux * t, p[1] + uy * t, p[2] + nz * s + uz * t);
      const seen = lineFade(ends, p[0], p[2]); alpha.push(seen, seen, seen, seen);
      if (!i) return;
      const from = indices.length, q = base + (i - 1) * 4;
      for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; indices.push(q + k, q + j, q + j + 4, q + k, q + j + 4, q + k + 4); }
      const o = pts[i - 1];
      segments.push({ ranges: [[from, indices.length]], box: { x: o[0], z: o[2], turn: -Math.atan2(p[2] - o[2], p[0] - o[0]), x0: 0, x1: Math.hypot(p[0] - o[0], p[2] - o[2]), z0: -r, z1: r, y0: Math.min(o[1], p[1]) - r, y1: Math.max(o[1], p[1]) + r, open: true } });
    });
  }
  const n = positions.length / 3;
  return { positions, indices, w: Array(n).fill(0.35), lo: Array(n).fill('low'), hi: Array(n).fill('high'), alpha, tris: indices.length / 3, segments };
}

// ---- where it may stand ----
// The strips of ground under the line, seen from above: one convex outline per span, as wide as the cabins, also under an
// open end's run-on. towers = placed towers (y is not read), ends = cablewayPlan's.
export function cablewayStrips(towers, ends = [null, null]) {
  const all = withEnds(towers, ends), side = t => { const [gap, , z] = HANG[t.id], half = gap + C.cabin.halfW / t.scale; return [-half, half].map(x => placePoint(t, x, z)); };
  return all.slice(1).map((b, i) => convexHull([...side(all[i]), ...side(b)]));
}
// Where no scenery tree may stand: under the line and CABLEWAY.treeClear m beside it. (x, z) → true when a tree may; null
// when there is no cableway.
export function cablewayClear(towers, ends) {
  if (!towers.length) return null;
  const strips = cablewayStrips(towers, ends);
  return (x, z) => strips.every(s => toOutline(s, x, z) > C.treeClear);
}
const f1 = v => v.toFixed(1);
const OPEN_FIX = 'Turn the last span away from the course (move the last pylon out, or add one), or end the line at a mountainStation or valleyStation';

// The rules that need the set and the library (checkHoleLooks). Towers: like every big prop with ob: 'edge' (offered by the
// set, in the scale range, no part of them in play). Then each span: long enough, its towers turned along it, nothing under it in play, not
// across the line of play, the cabins clear of the ground and of the trees in play. An open end's run-on keeps the same
// rules, and it must get far enough away that nobody sees it end. → an error message or null
export function cablewayError(hole, set, library) {
  const cw = hole.scenery?.cableway;
  if (!cw) return null;
  const e = cablewayFormatError(cw), list = cablewayTowers(cw), F = 'scenery.cableway';
  if (e) return e;
  const te = bigPropsError(hole, list, set, library, [], 'cableway.towers');
  if (te) return te;
  const drawn = placedTowers(hole, list, library), name = i => `${F}.towers[${i}] (${list[i].id})`;
  const m = hole.scenery.mesh, [x0, x1, z0, z1] = m ? [m.xs[0][0], m.xs.at(-1)[1], m.zs[0][0], m.zs.at(-1)[1]] : [-Infinity, Infinity, -Infinity, Infinity];
  for (const [i, t] of drawn.entries()) {
    const r = footprintOf(t);
    if (t.x - r < x0 || t.x + r > x1 || t.z - r < z0 || t.z + r > z1) return `${name(i)} at (${t.x}, ${t.z}) stands off the drawn land (x ${x0} to ${x1}, z ${z0} to ${z1})`;
  }
  const plan = cablewayPlan(cw, hole), all = withEnds(placedTowers(hole, plan.towers, library), plan.ends), skip = plan.first + (plan.ends[0] ? 1 : 0); // skip: how many of `all` come before towers[0]
  const isOwn = k => k >= skip && k < skip + list.length, endOf = k => (k < skip ? 0 : list.length - 1); // which end a run-on belongs to
  for (const [k, t] of all.entries()) {
    if (isOwn(k)) continue;
    const i = endOf(k), hit = inPlayUnder(hole.surfaceAt, placeOutline(t, bigPropShape('pylon').outline), BIG_PROPS.edgeClear, BIG_PROPS.edgeStep);
    if (hit) return `${name(i)}: the line runs on past this open end, straight ahead, and would stand in play there: the ${hit.s} at (${f1(hit.x)}, ${f1(hit.z)}). ${OPEN_FIX}`;
  }
  for (const [e, end] of plan.ends.entries()) if (end && toBox(hole.map, end.x, end.z) < C.open.far) return `${name(e ? list.length - 1 : 0)}: the line runs on past this open end, but one would still see it stop at (${f1(end.x)}, ${f1(end.z)}), ${Math.round(toBox(hole.map, end.x, end.z))} m from the course (at least ${C.open.far} m). ${OPEN_FIX}`;
  const strips = cablewayStrips(all), route = flyoverRoute(hole), sides = sidesOf(all), trees = (hole.obstacles ?? []).filter(o => o.type === 'tree');
  for (const [i, strip] of strips.entries()) {
    const a = all[i], b = all[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), own = isOwn(i) && isOwn(i + 1), j0 = i - skip;
    const span = own ? `${F}: the line from tower ${j0} (${a.id}) to tower ${j0 + 1} (${b.id})` : `${F}: the line running on past the open end at tower ${endOf(isOwn(i) ? i + 1 : i)}`, fix = own ? '' : ` ${OPEN_FIX}`;
    if (L < C.minSpan) return `${span} is ${f1(L)} m long (at least ${C.minSpan} m)`;
    for (const [j, t, o] of own ? [[j0, a, b], [j0 + 1, b, a]] : []) {
      const along = Math.atan2(o.x - t.x, o.z - t.z), off = isStation(t.id) ? wrap(t.turn - along) : wrap(2 * (t.turn - along)) / 2;
      if (Math.abs(off) > C.maxTurn) return `${name(j)} is turned ${Math.abs(off).toFixed(2)} rad off the line (at most ${C.maxTurn}): ${isStation(t.id) ? 'its open front must face the next tower' : 'the cables run along its z'}; ${cw.towers[j].turn === undefined ? 'the line bends too sharply here: move the towers, or add one' : 'leave out \`turn\`, then it follows the line'}`;
    }
    const hit = inPlayUnder(hole.surfaceAt, strip, BIG_PROPS.edgeClear, C.spanStep);
    if (hit) return `${span} would hang over the course: the ${hit.s} at (${f1(hit.x)}, ${f1(hit.z)}) is ${hit.d > 0 ? `${hit.d.toFixed(2)} m from` : 'under'} it. Cables and cabins stay over out-of-bounds ground (their strip is ${f1(2 * (HANG.pylon[0] + C.cabin.halfW))} m wide): move the towers out${fix && `.${fix}`}`;
    for (let k = 1; k < route.length; k++) {
      const p = route[k - 1], q = route[k], n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z));
      for (let s = 0; s <= n; s++) if (toOutline(strip, p.x + (q.x - p.x) * s / n, p.z + (q.z - p.z) * s / n) === 0) return `${span} crosses the line of play (${k === 1 ? 'from the tee' : 'to the flag'}) near (${f1(p.x + (q.x - p.x) * s / n)}, ${f1(p.z + (q.z - p.z) * s / n)}): keep it beside the course${fix && `.${fix}`}`;
    }
    for (const k of [1, -1]) {
      const pts = spanPoints(all, sides, i, k);
      for (const [x, y, z] of pts) {
        const low = y - C.cabin.down;
        if (Math.min(Math.hypot(x - a.x, z - a.z) - HANG[a.id][2], Math.hypot(x - b.x, z - b.z) - HANG[b.id][2]) > C.near) {
          const over = low - hole.heightAt(x, z);
          if (over < C.clear) return `${span}: a cabin would be ${over < 0 ? `${f1(-over)} m under the ground` : `only ${f1(over)} m over the ground`} at (${f1(x)}, ${f1(z)}) (at least ${C.clear} m): add a pylon, or move a tower to higher ground${fix && `.${fix}`}`;
        }
        for (const t of trees) {
          const top = hole.heightAt(t.x, t.z) + t.trunkH + t.canopyH / 2;
          if (top > low - C.treeGap && Math.hypot(t.x - x, t.z - z) < t.canopyR + C.cabin.halfW + C.treeGap) return `${span}: a cabin would brush the tree in play at (${t.x}, ${t.z}): keep the line farther out, or clear that tree (forest.clear)${fix && `.${fix}`}`;
        }
      }
    }
  }
  const { length } = layCableway(all.slice(plan.ends[0] ? 1 : 0, plan.ends[1] ? -1 : undefined), plan.ends).loop, n = cabinCount(cw, plan), asked = cw.cabins ?? C.cabins;
  if (length / n < C.minGap) return `${F}.cabins: ${asked} cabins would hang ${f1(length / n)} m apart (at least ${C.minGap} m): use ${Math.max(1, Math.floor(asked * length / n / C.minGap))} or fewer`;
  return null;
}
// the towers as the game draws them at the default size, on the physics ground
export const placedTowers = (hole, list, library) => placeBigProps(list.map(t => ({ ...t, scale: (t.scale ?? 1) * library.bigProps[t.id].size * TUNABLES.BIG_PROP_SCALE.def })), hole.heightAt);
