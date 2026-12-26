// MP1: the cableway of a hole (DESIGN §8b "The cableway", docs/art/mountain-props/SPEC.md §4). Pure (no Three.js, no DOM),
// tested in tests/cableway.test.js; numbers: config CABLEWAY; drawing: src/game/cableway.js. Looks only: no collider.
//   scenery.cableway: { towers: [{ id, x, z, turn?, scale? }, …], cabins? }
// The towers are big props in the order of the line: pylons, and a station at either end or both. Left out, `turn` follows
// the line: a station's open front faces the next tower, a pylon stands across the line.
// Two cables join the towers. The cabins run on ONE loop: down one cable, round the end, up the other, round the other end.
// Nobody may ever see a cabin turn round an end, so each end is either a station (the cabin turns inside, under its floor)
// or a pylon that the ground hides from everywhere a camera can be (cablewayEndError).
import { BIG_PROPS, CABLEWAY as C, TUNABLES } from './config.js';
import { HANG } from './mountainPropShapes.js';
import { bigPropsError, footprintOf, placedFormatError, placeBigProps } from './bigProps.js';
import { convexHull, inPlayUnder, placePoint, toOutline } from './footprint.js';
import { flyoverPath, flyoverRoute } from './views.js';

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
// The way round an end tower, from its side `from` (±1) to the other, both cable ends left out
function turnPoints(tower, from, away) {
  const [gap, y, z] = HANG[tower.id], arc = (h, z0, dir) => Array.from({ length: 9 }, (_, i) => at3(tower, from * gap * Math.cos(i * Math.PI / 8), h, z0 + dir * gap * Math.sin(i * Math.PI / 8)));
  if (!isStation(tower.id)) return arc(y, z, away).slice(1, -1);
  const [low, zLow] = C.dock.at(-1), leg = side => C.dock.slice(0, -1).map(([h, d]) => at3(tower, side * gap, h, d));
  return [...leg(from), ...arc(low, zLow, -1), ...leg(-from).reverse()];
}
// which way (±1 along its z) an end pylon's loop bulges: away from its neighbour
const awayOf = (t, next) => { const [x, z] = [next.x - t.x, next.z - t.z]; return x * Math.sin(t.turn) + z * Math.cos(t.turn) > 0 ? -1 : 1; };

// The whole line. towers = placed towers (y and the effective scale: placeBigProps). → {
//   loop: { pts: [[x, y, z], …] (closed: the last joins the first), at: m along the loop at each point, length },
//   lines: the drawn cables, open polylines [[x, y, z], …] }
export function layCableway(towers) {
  const n = towers.length, sides = sidesOf(towers), last = towers[n - 1];
  const track = k => { const out = []; for (let i = 0; i + 1 < n; i++) out.push(...spanPoints(towers, sides, i, k).slice(i ? 1 : 0)); return out; };
  const a = track(1), b = track(-1), far = turnPoints(last, sides[n - 1], awayOf(last, towers[n - 2])), near = turnPoints(towers[0], -sides[0], awayOf(towers[0], towers[1]));
  const pts = [...a, ...far, ...[...b].reverse(), ...near], at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + dist(pts[i - 1], pts[i]));
  // drawn: into a station up to its wheel; round a pylon's end the whole bend
  const wheel = (t, side) => { const [gap, y] = HANG[t.id]; return at3(t, side * gap, y, C.wheelZ); };
  const lines = [a, b].map((l, j) => { const k = j ? -1 : 1; return [...(isStation(towers[0].id) ? [wheel(towers[0], k * sides[0])] : []), ...l, ...(isStation(last.id) ? [wheel(last, k * sides[n - 1])] : [])]; });
  if (!isStation(last.id)) lines.push([a.at(-1), ...far, b.at(-1)]);
  if (!isStation(towers[0].id)) lines.push([b[0], ...near, a[0]]);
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
// core/nearProps.js: { positions, indices, w, lo, hi, tris, segments: [{ box, ranges }] }. One sees past a cable: `open`.
export function cableGeometry(lines) {
  const positions = [], indices = [], segments = [], r = C.r;
  for (const pts of lines) {
    const base = positions.length / 3;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1, l = Math.hypot(h, dy) || 1;
      const nx = -dz / h * r, nz = dx / h * r, ux = -dy / l * dx / h * r, uy = h / l * r, uz = -dy / l * dz / h * r; // across, and square to the cable
      for (const [s, t] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) positions.push(p[0] + nx * s + ux * t, p[1] + uy * t, p[2] + nz * s + uz * t);
      if (!i) return;
      const from = indices.length, q = base + (i - 1) * 4;
      for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; indices.push(q + k, q + j, q + j + 4, q + k, q + j + 4, q + k + 4); }
      const o = pts[i - 1];
      segments.push({ ranges: [[from, indices.length]], box: { x: o[0], z: o[2], turn: -Math.atan2(p[2] - o[2], p[0] - o[0]), x0: 0, x1: Math.hypot(p[0] - o[0], p[2] - o[2]), z0: -r, z1: r, y0: Math.min(o[1], p[1]) - r, y1: Math.max(o[1], p[1]) + r, open: true } });
    });
  }
  const n = positions.length / 3;
  return { positions, indices, w: Array(n).fill(0.35), lo: Array(n).fill('low'), hi: Array(n).fill('high'), tris: indices.length / 3, segments };
}

// ---- where it may stand ----
// The strips of ground under the line, seen from above: one convex outline per span, as wide as the cabins, and the bend
// round an end pylon. towers = placed towers (y is not read).
export function cablewayStrips(towers) {
  const { halfW, halfD } = C.cabin;
  const ends = (t, extra = 0) => { const [gap, , z] = HANG[t.id], half = gap + halfW / t.scale; return [-half, half].map(x => placePoint(t, x, z + extra)); };
  return towers.slice(1).map((b, i) => {
    const a = towers[i], bend = (t, next) => (isStation(t.id) ? [] : ends(t, awayOf(t, next) * (HANG[t.id][0] + halfD / t.scale)));
    return convexHull([...ends(a), ...ends(b), ...(i === 0 ? bend(a, b) : []), ...(i === towers.length - 2 ? bend(b, a) : [])]);
  });
}
// Where no scenery tree may stand: under the line and CABLEWAY.treeClear m beside it. (x, z) → true when a tree may; null
// when there is no cableway.
export function cablewayClear(towers) {
  if (!towers.length) return null;
  const strips = cablewayStrips(towers);
  return (x, z) => strips.every(s => toOutline(s, x, z) > C.treeClear);
}
const f1 = v => v.toFixed(1);

// The rules that need the set and the library (checkHoleLooks). Towers: like every big prop with ob: 'edge' (offered by the
// set, in the scale range, no part of them in play). Then each span: long enough, its towers turned along it, nothing under it in play, not
// across the line of play, the cabins clear of the ground and of the trees in play. → an error message or null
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
  const strips = cablewayStrips(drawn), route = flyoverRoute(hole), sides = sidesOf(drawn), trees = (hole.obstacles ?? []).filter(o => o.type === 'tree');
  for (const [i, strip] of strips.entries()) {
    const a = drawn[i], b = drawn[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), span = `${F}: the line from tower ${i} (${a.id}) to tower ${i + 1} (${b.id})`;
    if (L < C.minSpan) return `${span} is ${f1(L)} m long (at least ${C.minSpan} m)`;
    for (const [j, t, o] of [[i, a, b], [i + 1, b, a]]) {
      const along = Math.atan2(o.x - t.x, o.z - t.z), off = isStation(t.id) ? wrap(t.turn - along) : wrap(2 * (t.turn - along)) / 2;
      if (Math.abs(off) > C.maxTurn) return `${name(j)} is turned ${Math.abs(off).toFixed(2)} rad off the line (at most ${C.maxTurn}): ${isStation(t.id) ? 'its open front must face the next tower' : 'the cables run along its z'}; ${cw.towers[j].turn === undefined ? 'the line bends too sharply here: move the towers, or add one' : 'leave out \`turn\`, then it follows the line'}`;
    }
    const hit = inPlayUnder(hole.surfaceAt, strip, BIG_PROPS.edgeClear, C.spanStep);
    if (hit) return `${span} would hang over the course: the ${hit.s} at (${f1(hit.x)}, ${f1(hit.z)}) is ${hit.d > 0 ? `${hit.d.toFixed(2)} m from` : 'under'} it. Cables and cabins stay over out-of-bounds ground (their strip is ${f1(2 * (HANG.pylon[0] + C.cabin.halfW))} m wide): move the towers out`;
    for (let k = 1; k < route.length; k++) {
      const p = route[k - 1], q = route[k], n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z));
      for (let s = 0; s <= n; s++) if (toOutline(strip, p.x + (q.x - p.x) * s / n, p.z + (q.z - p.z) * s / n) === 0) return `${span} crosses the line of play (${k === 1 ? 'from the tee' : 'to the flag'}) near (${f1(p.x + (q.x - p.x) * s / n)}, ${f1(p.z + (q.z - p.z) * s / n)}): keep it beside the course`;
    }
    for (const k of [1, -1]) {
      const pts = spanPoints(drawn, sides, i, k);
      for (const [x, y, z] of pts) {
        const low = y - C.cabin.down;
        if (Math.min(Math.hypot(x - a.x, z - a.z) - HANG[a.id][2], Math.hypot(x - b.x, z - b.z) - HANG[b.id][2]) > C.near) {
          const over = low - hole.heightAt(x, z);
          if (over < C.clear) return `${span}: a cabin would be ${over < 0 ? `${f1(-over)} m under the ground` : `only ${f1(over)} m over the ground`} at (${f1(x)}, ${f1(z)}) (at least ${C.clear} m): add a pylon, or move a tower to higher ground`;
        }
        for (const t of trees) {
          const top = hole.heightAt(t.x, t.z) + t.trunkH + t.canopyH / 2;
          if (top > low - C.treeGap && Math.hypot(t.x - x, t.z - z) < t.canopyR + C.cabin.halfW + C.treeGap) return `${span}: a cabin would brush the tree in play at (${t.x}, ${t.z}): keep the line farther out, or clear that tree (forest.clear)`;
        }
      }
    }
  }
  const { length } = layCableway(drawn).loop, n = cw.cabins ?? C.cabins;
  if (length / n < C.minGap) return `${F}.cabins: ${n} cabins on a ${f1(length)} m loop are ${f1(length / n)} m apart (at least ${C.minGap} m): use ${Math.max(1, Math.floor(length / C.minGap))} or fewer`;
  return null;
}
// the towers as the game draws them at the default size, on the physics ground
export const placedTowers = (hole, list, library) => placeBigProps(list.map(t => ({ ...t, scale: (t.scale ?? 1) * library.bigProps[t.id].size * TUNABLES.BIG_PROP_SCALE.def })), hole.heightAt);

// The end rule: a cabin turning round an end is never seen. A station hides it by itself. An end pylon must be hidden by the
// ground alone (trees may be thinned on a weak phone) from CABLEWAY.seen.up m over every spot in play, so from every lower
// camera too, and from the flyover. Slower than the rest (many views), so validateHole runs it with the shot checks (node --test, on every hole),
// not when a hole loads. → an error message or null
export function cablewayEndError(hole, library) {
  const cw = hole.scenery?.cableway;
  if (!cw) return null;
  const drawn = placedTowers(hole, cablewayTowers(cw), library), n = drawn.length, S = C.seen, H = hole.heightAt;
  const open = [[0, 1], [n - 1, n - 2]].filter(([i]) => !isStation(drawn[i].id));
  if (!open.length) return null;
  const eyes = [], b = hole.map, fly = flyoverPath(H, flyoverRoute(hole));
  for (let t = 0; t <= fly.duration; t += S.flyover) { const { pos } = fly.at(t); eyes.push([pos.x, pos.y, pos.z, 'the flyover']); }
  for (let x = b.x0; x <= b.x1; x += S.grid) for (let z = b.z0; z <= b.z1; z += S.grid) if (hole.surfaceAt(x, z) !== 'ob') eyes.push([x, H(x, z) + S.up, z, 'above the course']);
  eyes.push([hole.tee.x, H(hole.tee.x, hole.tee.z) + S.up, hole.tee.z, 'above the tee']);
  const hidden = (e, p) => { const L = Math.hypot(p[0] - e[0], p[2] - e[2]), k = Math.ceil(L / S.step); for (let j = k - 1; j > 0; j--) { const t = j / k; if (H(e[0] + (p[0] - e[0]) * t, e[2] + (p[2] - e[2]) * t) > e[1] + (p[1] - e[1]) * t) return true; } return false; };
  for (const [i, j] of open) {
    const t = drawn[i], bend = [-1, 1].flatMap(s => turnPoints(t, s, awayOf(t, drawn[j]))).filter((_, k) => k % 3 === 0);
    for (const e of eyes) for (const p of bend) if (!hidden(e, p)) return `scenery.cableway: the line has no hidden end at tower ${i} (${t.id}, at (${t.x}, ${t.z})): the cabins turn round there in full view of a camera ${e[3]} at (${f1(e[0])}, ${f1(e[2])}), ${f1(e[1] - H(e[0], e[2]))} m up. End the line at a mountainStation or valleyStation (the cabins turn inside it), or put this pylon where a hill hides it completely`;
  }
  return null;
}
