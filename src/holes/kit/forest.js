// The course kit's forest (L3, from mtn-course.js): the trees in play a spec's `forest` plants.
import { createRng } from '../../core/rng.js';
import { createHolePlay } from '../../core/play.js';
import { polyDist, greenBox } from './geom.js';
import { pine } from './pieces.js';
import { clearOfNaturals } from '../../core/naturals.js';
import { NATURALS } from '../../core/config.js';



// Playtest 1, L2: "many more trees close to the course". Tree lines along both sides of every
// fairway, on rough only, a few rows deep, big and varied (some taller than a drive's peak).
// forest: { gap (m beyond the fairway edge, default 7), rows (default 2), spacing (m, default 11),
//   size: [min, max] (default [1.1, 1.7]), seed, clear: [{ pts, w }] corridors kept free (brave lines),
//   keep (m: distance kept from water, sand, green, tee; default 6) }
// Trees that would block the default tee shot are left out (K8 / validateHole), so the hole stays fair.
export function plantForest(hole, spec, fairways, edge = null) {
  const f = spec.forest, r = createRng(f.seed ?? 7);
  const gap = f.gap ?? 7, rows = f.rows ?? 2, spacing = f.spacing ?? 11, [s0, s1] = f.size ?? [1.1, 1.7];
  const keep = f.keep ?? 6, OB = spec.ob;
  const clear = f.clear ?? [];
  const spots = [];
  // Map study (owner): with a land outline, trees in play stand in CLUMPS of 1–3 along the edge of the clearing,
  // a few metres inside it, at irregular gaps, so the edge reads as a living tree line, not a row
  if (edge) {
    const L = edge.land, [g0, g1] = f.edgeGap ?? [5, 16], [i0, i1] = f.inset ?? [3, 9];
    let run = g0 + r() * (g1 - g0);
    for (let i = 0; i < L.length; i++) {
      const a = L[i], b = L[(i + 1) % L.length], seg = Math.hypot(b.x - a.x, b.z - a.z);
      let t = 0;
      while (run <= seg - t) {
        t += run;
        const ux = (b.x - a.x) / seg, uz = (b.z - a.z) / seg, px = a.x + ux * t, pz = a.z + uz * t;
        const side = edge.landGap(px - uz * 4, pz + ux * 4) < edge.landGap(px + uz * 4, pz - ux * 4) ? 1 : -1; // the inward normal
        const n = 1 + Math.floor(r() * (f.clump ?? 3));
        for (let k = 0; k < n; k++) {
          const d = i0 + r() * (i1 - i0), along = (r() - 0.5) * 7;
          spots.push({ x: px + ux * along - uz * d * side, z: pz + uz * along + ux * d * side, s: s0 + r() * (s1 - s0) });
        }
        run = g0 + r() * (g1 - g0);
      }
      run -= seg - t;
    }
  }
  for (const fw of edge ? [] : fairways) {
    for (let k = 1; k < fw.pts.length; k++) {
      const a = fw.pts[k - 1], b = fw.pts[k], L = Math.hypot(b.x - a.x, b.z - a.z);
      const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
      for (let d = 0; d < L; d += spacing) {
        const t = d / L, w = (a.w ?? 0) + ((b.w ?? 0) - (a.w ?? 0)) * t;
        for (const side of [-1, 1]) for (let row = 0; row < rows; row++) {
          const off = w + gap + row * 8 + r() * 5;
          const along = d + (r() - 0.5) * spacing * 0.8;
          spots.push({ x: a.x + ux * along - uz * off * side, z: a.z + uz * along + ux * off * side, s: s0 + r() * (s1 - s0) });
        }
      }
    }
  }
  const far = (x, z, d) => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      const sf = hole.surfaceAt(px, pz);
      if (sf !== 'rough' && sf !== 'deepRough' && sf !== 'ob' && sf !== 'rock') return false;
    }
    const at = hole.surfaceAt(x, z);
    return at === 'rough' || at === 'deepRough'; // S24: trees may stand in deep rough too
  };
  // Behind the green (owner, 2026-11-18, GENRE_NOTES screenshot 3): an arc of trees on the rough
  // around the back of the green, framing the target. Far enough back (backGap m beyond the fringe)
  // that a ball running a little long is a chip, never stuck behind trunks; never between the
  // approach and the green (the arc only covers the back half, seen from where approaches come from).
  const G = spec.green, back = f.back ?? {};
  if (back !== false && f.back !== false) {
    const from = spec.approachFrom ?? (spec.playLine ? spec.playLine[spec.playLine.length - 2] : spec.tee);
    const ax = G.cx - from.x, az = G.cz - from.z, aL = Math.hypot(ax, az), bx = ax / aL, bz = az / aL;
    const R = greenBox(G).R + 2.2 + (back.gap ?? 13), span = back.span ?? 1.35; // ±77°
    for (let row = 0; row < (back.rows ?? 2); row++) {
      const rr = R + row * 8, n = Math.round(2 * span * rr / (back.spacing ?? 9));
      for (let i = 0; i <= n; i++) {
        const a = -span + 2 * span * i / n + (r() - 0.5) * 0.08;
        const c = Math.cos(a), sn = Math.sin(a), dx = bx * c - bz * sn, dz = bx * sn + bz * c;
        const d = rr + (r() - 0.5) * 4;
        spots.push({ x: G.cx + dx * d, z: G.cz + dz * d, s: s0 + r() * (s1 - s0) });
      }
    }
  }
  let trees = spots
    .filter(t => t.x > OB.x0 + 3 && t.x < OB.x1 - 3 && t.z > OB.z0 + 3 && t.z < OB.z1 - 3)
    .filter(t => Math.hypot(t.x - hole.tee.x, t.z - hole.tee.z) > 16)
    .filter(t => far(t.x, t.z, keep * 0.5) && far(t.x, t.z, keep))
    .filter(t => !clear.some(c => polyDist(t.x, t.z, c.pts).d < c.w))
    .filter(t => !edge?.inOpen(t.x, t.z));
  const open = clearOfNaturals(hole.obstacles, NATURALS.treeGap); // VP2: no planted tree in the great oak's crown, nor over the log or the stump
  if (open) trees = trees.filter(t => open(t.x, t.z));
  // thin out trees that stand on top of each other
  const out = [];
  for (const t of trees) if (!out.some(o => Math.hypot(o.x - t.x, o.z - t.z) < 5.5)) out.push(t);
  trees = out.map(t => pine(+t.x.toFixed(1), +t.z.toFixed(1), +t.s.toFixed(2)));
  // fairness: the default tee shot must not hit a tree (validateHole checks the same, K8)
  for (let n = 0; n < 40; n++) {
    const probe = { ...hole, obstacles: [...hole.obstacles, ...trees] };
    const play = createHolePlay(probe, { seed: 1 });
    play.reset({ wind: { x: 0, z: 0 } });
    const w = play.treeCheck(); // both arcs (X14: shotWarning is the full-power arc only now)
    if (!w) break;
    const i = w.index - hole.obstacles.length;
    if (i < 0) break; // a hand-placed obstacle: validateHole will name it
    trees.splice(i, 1);
  }
  return trees;
}
