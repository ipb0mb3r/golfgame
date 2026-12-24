// VP1: the real footprint of a hand-placed piece, and the "real OB edge" rule (DESIGN §8b "Side props"). Pure (no
// Three.js, no DOM), tested in tests/side-props.test.js.
// Owner's rule: no man-made prop is ever in play. Most big props and fences keep well outside the OB stakes' BOX. A piece
// whose library entry says `ob: 'edge'` (the walls and the gate) may instead stand up to the real OB edge, inside that
// box too: every part of its outline seen from above (roof, steps and loose stones included), grown by `margin` m, must
// be on 'ob' ground. An outline is a convex polygon [[x, z], …], counter-clockwise in (x, z).

// The convex hull of points [[x, z], …] (monotone chain)
export function convexHull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = list => {
    const h = [];
    for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 1e-12) h.pop(); h.push(q); }
    return h.slice(0, -1);
  };
  return [...chain(p), ...chain(p.reverse())];
}
// A point (lx, lz) of a piece (m at 1×) in the world: scaled, turned about y as Three.js does, moved to (x, z)
export function placePoint({ x, z, turn = 0, scale = 1 }, lx, lz) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [x + (lx * c + lz * s) * scale, z + (-lx * s + lz * c) * scale];
}
export const placeOutline = (p, outline) => outline.map(([lx, lz]) => placePoint(p, lx, lz));
// The outline of a straight run a → b, `half` m to each side of its line and past both ends (a fence leg)
export function runOutline([ax, az], [bx, bz], half) {
  const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L * half, uz = (bz - az) / L * half;
  return convexHull([[ax - ux - uz, az - uz + ux], [ax - ux + uz, az - uz - ux], [bx + ux + uz, bz + uz - ux], [bx + ux - uz, bz + uz + ux]]);
}

// m from (x, z) to the outline (0 inside it)
export function toOutline(outline, x, z) {
  let inside = true, best = Infinity;
  for (let i = 0; i < outline.length; i++) {
    const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % outline.length], dx = bx - ax, dz = bz - az;
    if (dx * (z - az) - dz * (x - ax) < 0) inside = false;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return inside ? 0 : best;
}
// In-play ground under an outline or within `margin` m of it: the spot nearest to the outline { x, z, s (the surface),
// d (m from the outline, 0 = under it) }, or null when all of it is out of bounds. Read on a grid of `step` m, and all
// along the outline and its margin line, so a corner is never missed between two grid points.
export function inPlayUnder(surfaceAt, outline, margin, step) {
  let hit = null;
  const look = (x, z) => {
    const d = toOutline(outline, x, z);
    if (d > margin + 1e-9 || (hit && d >= hit.d)) return;
    const s = surfaceAt(x, z);
    if (s !== 'ob') hit = { x, z, s, d };
  };
  for (let i = 0; i < outline.length; i++) {
    const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % outline.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / step));
    const ox = (bz - az) / L * margin, oz = -(bx - ax) / L * margin; // outward
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; look(x, z); look(x + ox, z + oz); }
    for (let k = 0; k < 8; k++) look(ax + Math.cos(k * Math.PI / 4) * margin, az + Math.sin(k * Math.PI / 4) * margin); // round the corner
  }
  const xs = outline.map(p => p[0]), zs = outline.map(p => p[1]);
  for (let x = Math.min(...xs) - margin; x <= Math.max(...xs) + margin; x += step) for (let z = Math.min(...zs) - margin; z <= Math.max(...zs) + margin; z += step) look(x, z);
  return hit;
}
// The rule's error text for one piece or wall leg (where = its field, what to call it)
export const inPlayError = (where, hit, margin) => `${where} would stand in play: ${hit.d > 0 ? `the ${hit.s} at (${hit.x.toFixed(1)}, ${hit.z.toFixed(1)}) is ${hit.d.toFixed(2)} m from it (it keeps ${margin} m)` : `part of it is on the ${hit.s} at (${hit.x.toFixed(1)}, ${hit.z.toFixed(1)})`}. Every part of it must be on out-of-bounds ground: move it out, or pull the land outline in`;
