// Obstacles (Phase K, DESIGN §4 "Obstacles"): tree trunks, tree leaves (canopies) and boulders.
// A hole lists them as data:
//   { type: 'tree', x, z, trunkR, trunkH, canopyR, canopyH }
//   { type: 'boulder', x, z, r, sink? }
//   { type: 'stump', x, z, turn?, scale? }   VP2: the hollow stump (sizes: config NATURALS.hollowStump × scale)
//   { type: 'log', x, z, turn?, scale? }     VP2 / VG5: the hollow log (NATURALS.hollowLog × scale), lying along local x
// makeColliders() turns that list into the shapes the physics, the aim warning and the renderer all
// use, so what you see is exactly what the ball hits (K5):
//   trunk    a vertical cylinder of radius trunkR from the ground (at x, z) up to trunkH, with a
//            flat top (K10) that a falling ball lands on
//   canopy   an ellipsoid centred on the top of the trunk: canopyR across, canopyH tall
//            (so the leaves start canopyH / 2 below the top of the trunk)
//   boulder  a sphere of radius r, sunk into the ground by sink × r (default BOULDER_SINK)
//   stump    a trunk without leaves: a vertical cylinder with a flat top
//   rock     { type: 'rock', look, x, z, turn?, scale? }  MP2: the mountain's rocks, each one to six convex `stones` (core/rocks.js)
//   log      a lying cylinder with flat ends along the line a → b (lieLog)
//   root     a bar with round ends a → b (a capsule): only in the `roots` of the great oak and the stump, never on its own
// The ball is a sphere of radius BALL_R whose lowest point is ball.pos, so the tests below use its
// centre (pos.y + BALL_R) and grow solid shapes by BALL_R. The leaves are not grown: the ball is in
// the leaves when its centre is.
import { BALL_R, BOULDER_SINK, NATURALS, TUNE } from './config.js';
import { makeRock, segStone, stoneSkin, stoneFar } from './rocks.js';

export function makeColliders(hole, heightAt) {
  return (hole.obstacles ?? []).map((o, i) => {
    const y0 = heightAt(o.x, o.z);
    if (o.type === 'tree') {
      const top = y0 + o.trunkH;
      const tree = {
        type: 'tree', i, x: o.x, z: o.z, y0, r: o.trunkR, top,
        canopy: { x: o.x, y: top, z: o.z, rx: o.canopyR, ry: o.canopyH / 2 },
      };
      return o.look === 'greatOak' ? { ...tree, roots: rootsOf('greatOak', o, i, 'trunk', y0, heightAt) } : tree;
    }
    if (o.type === 'stump') {
      const k = o.scale ?? 1, S = NATURALS.hollowStump, reach = Math.max(...NATURALS.roots.hollowStump.at.map(q => q[1])) * k;
      return { type: 'stump', i, x: o.x, z: o.z, y0, r: S.r * k, top: y0 + S.h * k, reach, roots: rootsOf('hollowStump', o, i, 'stump', y0, heightAt) };
    }
    if (o.type === 'log') return { type: 'log', i, x: o.x, z: o.z, y0, ...lieLog(o, heightAt) };
    if (o.type === 'rock') return makeRock(o, i, heightAt);
    const r = o.r;
    return { type: 'boulder', i, x: o.x, z: o.z, y0, r, y: y0 + r * (1 - (o.sink ?? BOULDER_SINK)) };
  });
}

// The roots of the great oak or the stump, as solid bars. Each follows the ground: its outer end is as deep under the ground
// there as on flat ground (the drawing does the same, naturals.js placeNatural).
function rootsOf(id, o, i, kind, y0, heightAt) {
  const R = NATURALS.roots[id], k = o.scale ?? 1, turn = o.turn ?? 0;
  return R.at.map(([a, out]) => {
    const ux = Math.cos(a - turn), uz = Math.sin(a - turn), x = o.x + ux * out * k, z = o.z + uz * out * k; // (turn: as rotation.y)
    return { type: 'root', kind, i, r: R.r * k, turn: turn - a, a: { x: o.x + ux * R.from * k, y: y0 + R.high * k, z: o.z + uz * R.from * k }, b: { x, y: heightAt(x, z) - R.deep * k, z } };
  });
}

// VG5: how a log lies: its middle line runs from a to b, along local +x = (cos turn, −sin turn) in (x, z), as steep as the
// ground from end to end, and as low as the lowest ground under it needs, so there is never a gap below that line.
// → { r, a, b (the ends of the middle line), y (its middle), turn, pitch (rad, + = its +x end is higher), scale,
//     reach (m from (x, z) to the farthest solid point, seen from above), slope, uneven (m the ground under it rises above
//     the lowest place: both checked by validateHole) }
export function lieLog(o, heightAt) {
  const L = NATURALS.hollowLog, scale = o.scale ?? 1, turn = o.turn ?? 0, half = L.half * scale;
  const ux = Math.cos(turn), uz = -Math.sin(turn), ground = t => heightAt(o.x + ux * t, o.z + uz * t);
  const h0 = ground(-half), h1 = ground(half), slope = (h1 - h0) / (2 * half), pitch = Math.atan(slope);
  let low = 0, high = 0; // the ground beside the straight line through the two ends
  for (let t = -half; t <= half; t += L.step) {
    const d = ground(t) - ((h0 + h1) / 2 + slope * t);
    low = Math.min(low, d); high = Math.max(high, d);
  }
  const y = (h0 + h1) / 2 + low + L.axis * scale, flat = half * Math.cos(pitch), up = half * Math.sin(pitch), r = L.r * scale;
  return {
    r, turn, pitch, scale, y, slope, uneven: high - low, reach: Math.hypot(flat, r),
    a: { x: o.x - ux * flat, y: y - up, z: o.z - uz * flat }, b: { x: o.x + ux * flat, y: y + up, z: o.z + uz * flat },
  };
}
// The point of a log's (or a root's) middle line nearest to (x, y, z)
function logPoint({ a, b }, x, y, z) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)));
  return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t };
}

// How far (x, y, z) is outside a log or a root (negative = inside), and the way straight out: { d, x, y, z }
function skin(o, x, y, z) {
  const q = logPoint(o, x, y, z);
  let nx = x - q.x, ny = y - q.y, nz = z - q.z;
  if (o.type === 'root') {
    const l = Math.hypot(nx, ny, nz);
    return l < 1e-9 ? { d: -o.r, ...logSide(o) } : { d: l - o.r, x: nx / l, y: ny / l, z: nz / l };
  }
  // a log: beside its body, beyond a flat end, or round the edge between them
  const { a, b } = o, L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, uz = (b.z - a.z) / L;
  const mx = x - (a.x + b.x) / 2, my = y - (a.y + b.y) / 2, mz = z - (a.z + b.z) / 2, s = mx * ux + my * uy + mz * uz, e = Math.sign(s) || 1;
  nx = mx - ux * s; ny = my - uy * s; nz = mz - uz * s;
  const l = Math.hypot(nx, ny, nz), side = l < 1e-9 ? logSide(o) : { x: nx / l, y: ny / l, z: nz / l }, out = l - o.r, past = Math.abs(s) - L / 2;
  if (out > 0 && past > 0) { const d = Math.hypot(out, past), p = past / d * e, q2 = out / d; return { d, x: side.x * q2 + ux * p, y: side.y * q2 + uy * p, z: side.z * q2 + uz * p }; }
  return out > past ? { d: out, ...side } : { d: past, x: ux * e, y: uy * e, z: uz * e };
}

// Earliest t in [0, 1] where the moving point a + t·(b − a) is within R of c, in 2D (x, z).
// 0 when it starts inside and is moving further in. null when it never gets that close.
function segCircle(ax, az, dx, dz, cx, cz, R) {
  const fx = ax - cx, fz = az - cz;
  const c = fx * fx + fz * fz - R * R, b = fx * dx + fz * dz;
  if (c <= 0) return b < 0 ? 0 : null; // inside: a hit only while still moving in (just bounced = moving out)
  const a = dx * dx + dz * dz;
  if (a < 1e-12) return null;
  const disc = b * b - a * c;
  if (b >= 0 || disc < 0) return null; // moving away, or passing wide
  const t = (-b - Math.sqrt(disc)) / a;
  return t <= 1 ? t : null;
}
// The same in 3D (a sphere)
function segSphere(ax, ay, az, dx, dy, dz, cx, cy, cz, R) {
  const fx = ax - cx, fy = ay - cy, fz = az - cz;
  const c = fx * fx + fy * fy + fz * fz - R * R, b = fx * dx + fy * dy + fz * dz;
  if (c <= 0) return b < 0 ? 0 : null;
  const a = dx * dx + dy * dy + dz * dz;
  if (a < 1e-12) return null;
  const disc = b * b - a * c;
  if (b >= 0 || disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / a;
  return t <= 1 ? t : null;
}

const TOUCH = 1e-5; // m: this near counts as touching, so a ball lying on the wood slides on instead of hitting it anew each step
// The same for a root: within R of its middle line (the round ends are spheres, the body a cylinder between them)
function segRoot(ax, ay, az, dx, dy, dz, o, R) {
  const q = logPoint(o, ax, ay, az), fx = ax - q.x, fy = ay - q.y, fz = az - q.z;
  if (Math.hypot(fx, fy, fz) <= R + TOUCH) return fx * dx + fy * dy + fz * dz < 0 ? 0 : null; // inside: as segCircle
  const { a, b } = o, L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, uz = (b.z - a.z) / L;
  let best = null;
  const ex = ax - a.x, ey = ay - a.y, ez = az - a.z, e = ex * ux + ey * uy + ez * uz, d = dx * ux + dy * uy + dz * uz;
  // the part of the start and of the move that is across the log
  const px = ex - ux * e, py = ey - uy * e, pz = ez - uz * e, vx = dx - ux * d, vy = dy - uy * d, vz = dz - uz * d;
  const A = vx * vx + vy * vy + vz * vz, B = px * vx + py * vy + pz * vz, disc = B * B - A * (px * px + py * py + pz * pz - R * R);
  if (A > 1e-12 && B < 0 && disc >= 0) {
    const t = (-B - Math.sqrt(disc)) / A, s = e + d * t;
    if (t >= 0 && t <= 1 && s >= 0 && s <= L) best = t;
  }
  for (const c of [a, b]) { const t = segSphere(ax, ay, az, dx, dy, dz, c.x, c.y, c.z, R); if (t !== null && (best === null || t < best)) best = t; }
  return best;
}

// The same for a log: it steps along the move by the ball's distance to the log, which can never step past its surface
function segLog(ax, ay, az, dx, dy, dz, o) {
  const len = Math.hypot(dx, dy, dz), q = skin(o, ax, ay, az);
  if (q.d <= BALL_R + TOUCH) return q.x * dx + q.y * dy + q.z * dz < 0 ? 0 : null; // inside: as segCircle
  if (q.d - BALL_R > len || len < 1e-9) return null;
  let t = (q.d - BALL_R) / len;
  for (let k = 0; k < 48 && t <= 1; k++) {
    const s = skin(o, ax + dx * t, ay + dy * t, az + dz * t);
    if (s.d - BALL_R < 1e-6) return s.x * dx + s.y * dy + s.z * dz < 0 ? t : null;
    t += (s.d - BALL_R) / len;
  }
  return null; // clear of it, or only skimming along it
}

// The first obstacle the ball meets moving from a to b (ball positions, i.e. its lowest point) in
// one step. Leaves count only in the air (`leaves` true) and only for trees not in `used` (one canopy
// hit per tree per shot, K3). Returns null or { t, kind: 'trunk' | 'boulder' | 'leaves' | 'stump' | 'log' | 'rock', o (a rock: the stone), cap, x, y, z }
// with the ball's position (lowest point) at the moment of contact. cap: true = the top of a trunk or a stump (K10).
export function firstHit(colliders, a, b, { leaves = true, used = null } = {}) {
  const ay = a.y + BALL_R, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  let best = null;
  const keep = (t, kind, o, cap = false) => { if (t !== null && (!best || t < best.t)) best = { t, kind, o, cap }; };
  for (const o of colliders) {
    if (o.type === 'tree' || o.type === 'stump') {
      const wood = o.type === 'tree' ? 'trunk' : 'stump', t = segCircle(a.x, a.z, dx, dz, o.x, o.z, o.r + BALL_R);
      // the side: the ball's lowest point must be below the top of the trunk where it meets it
      // (K10: it used to be the centre, which let a ball skimming just over the top slip in)
      if (t !== null && a.y + dy * t <= o.top) keep(t, wood, o);
      // K10: the top cap. A ball coming down onto the top of the trunk (its lowest point crossing
      // the top while over the trunk, grown by BALL_R like the side) lands on it instead of
      // dropping through. With the side test above, no way into the trunk is left open.
      if (dy < 0 && a.y >= o.top && b.y < o.top) {
        const tc = (o.top - a.y) / dy;
        if (Math.hypot(a.x + dx * tc - o.x, a.z + dz * tc - o.z) <= o.r + BALL_R) keep(tc, wood, o, true);
      }
      if (o.roots) for (const q of o.roots) keep(segRoot(a.x, ay, a.z, dx, dy, dz, q, q.r + BALL_R), wood, q); // VP2
      if (o.canopy && leaves && !used?.has(o.i)) {
        // an ellipsoid is a sphere once y is scaled by rx / ry
        const c = o.canopy, k = c.rx / c.ry;
        keep(segSphere(a.x, ay * k, a.z, dx, dy * k, dz, c.x, c.y * k, c.z, c.rx), 'leaves', o);
      }
    } else if (o.type === 'rock') {
      const R = o.reach + 2 * BALL_R + Math.abs(dx) + Math.abs(dz), ex = a.x - o.x, ez = a.z - o.z; // far from the whole rock, or high over it: a quick no
      if (ex * ex + ez * ez <= R * R && Math.min(a.y, b.y) <= o.top + BALL_R) for (const s of o.stones) keep(segStone(s, a.x, ay, a.z, dx, dy, dz), 'rock', s);
    } else if (o.type === 'log') keep(segLog(a.x, ay, a.z, dx, dy, dz, o), 'log', o);
    else keep(segSphere(a.x, ay, a.z, dx, dy, dz, o.x, o.y, o.z, o.r + BALL_R), 'boulder', o);
  }
  if (best) { best.x = a.x + dx * best.t; best.y = a.y + dy * best.t; best.z = a.z + dz * best.t; }
  return best;
}

// Unit normal of a solid obstacle at the ball whose lowest point is p (away from the obstacle).
// A trunk's normal is horizontal, except on its top (K10: the ball at or above the top), where it
// points straight up. `flat` (rolling ball): a boulder's or a log's normal is made horizontal too.
const onTop = (o, p) => (o.type === 'tree' || o.type === 'stump') && p.y >= o.top - 1e-6;
export function solidNormal(o, p, flat = false) {
  if (!flat && onTop(o, p)) return { x: 0, y: 1, z: 0 };
  if (o.type === 'log' || o.type === 'root' || o.type === 'stone') { // straight out of the wood or the stone; rolling: the flat part of that
    const n = (o.type === 'stone' ? stoneSkin : skin)(o, p.x, p.y + BALL_R, p.z), l = Math.hypot(n.x, n.z);
    return !flat ? n : l < 1e-3 && o.type === 'stone' ? { ...rollOff(o, p), y: 0 } : l < 1e-9 ? logSide(o) : { x: n.x / l, y: 0, z: n.z / l };
  }
  let nx = p.x - o.x, nz = p.z - o.z, ny = o.type === 'boulder' && !flat ? p.y + BALL_R - o.y : 0;
  let len = Math.hypot(nx, ny, nz);
  if (len < 1e-9) { nx = 1; ny = 0; nz = 0; len = 1; } // dead centre: any way out will do
  return { x: nx / len, y: ny / len, z: nz / len };
}

// The ball's distance outside a solid obstacle (negative = overlapping), for pushing it out.
export function solidGap(o, p) {
  if (onTop(o, p)) return Math.max(p.y - o.top, Math.hypot(p.x - o.x, p.z - o.z) - (o.r + BALL_R)); // on the top: nothing to push out
  if (o.type === 'tree' || o.type === 'stump') return Math.hypot(p.x - o.x, p.z - o.z) - (o.r + BALL_R);
  if (o.type === 'log' || o.type === 'root') return skin(o, p.x, p.y + BALL_R, p.z).d - BALL_R;
  if (o.type === 'stone') return stoneSkin(o, p.x, p.y + BALL_R, p.z).d - BALL_R;
  return Math.hypot(p.x - o.x, p.y + BALL_R - o.y, p.z - o.z) - (o.r + BALL_R);
}

const logSide = o => ({ x: Math.sin(o.turn), y: 0, z: Math.cos(o.turn) }); // straight across a log or a root (its local +z)
// The way (unit, flat) a ball that has stopped bouncing on top of an obstacle rolls off: out from its middle (a log or a
// root: from its middle line), or straight across / +x when it is dead centre
export function rollOff(o, p) {
  const long = o.type === 'log' || o.type === 'root', c = long ? logPoint(o, p.x, p.y + BALL_R, p.z) : o, x = p.x - c.x, z = p.z - c.z, l = Math.hypot(x, z);
  return l > 1e-6 ? { x: x / l, z: z / l } : long ? logSide(o) : { x: 1, z: 0 };
}
// VG5: what a ball can be wedged against: the logs, the roots with the trunk between them, and a rock's stones (MP2). [] on
// most holes.
export const wedges = colliders => colliders.flatMap(o => (o.type === 'log' ? [o] : o.type === 'rock' ? o.stones : o.roots ? [...o.roots, o] : []));
// Every solid part of one collider: itself with its roots, or a rock's stones
export const solidsOf = o => (o.type === 'rock' ? o.stones : o.roots ? [o, ...o.roots] : [o]);
// The ball out of every one of them it overlaps. Beside or under the belly it goes out sideways, never down into the ground
// (the wedge between the wood and the ground is where a ball could get stuck); on the upper half straight out. Moves p (the
// ball's lowest point). rolling: it stays on the ground.
export function freeOf(list, p, heightAt, rolling) {
  for (let k = 0, moved = true; k < 24 && moved; k++) {
    moved = false;
    for (const o of list) {
      if ((o.type === 'stone' && stoneFar(o, p.x, p.y, p.z, 1)) || solidGap(o, p) >= -1e-7) continue;
      moved = true;
      const n = solidNormal(o, p, rolling), gap = -solidGap(o, p);
      if (!rolling && n.y > 0) { p.x += n.x * gap; p.y += n.y * gap; p.z += n.z * gap; } else {
        const f = n.y ? solidNormal(o, p, true) : n, x = p.x, z = p.z, go = s => { p.x = x + f.x * s; p.z = z + f.z * s; return solidGap(o, p) >= -1e-8; };
        let lo = 0, hi = gap;
        for (let q = 0; q < 12 && !go(hi); q++) { lo = hi; hi *= 2; }
        for (let q = 0; q < 24 && hi - lo > 1e-7; q++) { const m = (lo + hi) / 2; if (go(m)) hi = m; else lo = m; }
        go(hi);
      }
      const gh = heightAt(p.x, p.z);
      if (rolling || p.y < gh) p.y = gh;
    }
  }
}

// FL1: the flagstick, a thin vertical cylinder standing in the cup (x, z, from the ground y0), radius
// TUNE.FLAG_R and height TUNE.FLAG_H (read live, so ?tune= works). It is NOT one of the hole's
// colliders: the aim warning (K4) never sees it, only the real ball does (ball.js).
export const makePole = cup => ({ x: cup.x, z: cup.z, y0: cup.y });
// The moment the ball moving from a to b (lowest points) in one step touches the pole's side: its
// lowest point below the top of the pole there. Returns null or { t, x, y, z }. A ball dropping onto
// the 2.5 cm top is not a case worth a cap (unlike a trunk's, K10).
// FL1 (PM on PR #72): is the drawn pole and flag shown? Always for full shots and chips. On a putt
// (putting: the putter is the club, or a putt is rolling) it is shown too, except while the ball is
// within TUNE.FLAG_PUTT_HIDE m of the cup (flat distance), so a short putt never rolls "through" a
// solid-looking pole. 0 = never hide. Looks only: putts ignore the pole either way. Allocates nothing.
export function pinShown(putting, ball, cup) {
  const r = TUNE.FLAG_PUTT_HIDE;
  if (!putting || !(r > 0)) return true;
  const dx = ball.x - cup.x, dz = ball.z - cup.z;
  return dx * dx + dz * dz > r * r;
}
export function poleHit(pole, a, b) {
  if (!(TUNE.FLAG_H > 0)) return null;
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const t = segCircle(a.x, a.z, dx, dz, pole.x, pole.z, TUNE.FLAG_R + BALL_R);
  if (t === null || a.y + dy * t > pole.y0 + TUNE.FLAG_H) return null;
  return { t, x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t };
}
