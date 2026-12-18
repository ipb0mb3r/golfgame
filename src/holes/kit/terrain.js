// The course kit's ground (L3, from mtn-course.js buildMtnHole): a spec's heightAt and surfaceAt, built from the
// engine's terrain helpers. Data only: surfaces are named here, how they play is the engine's (core/surfaces.js).
// The spec fields are listed in build.js. `spec.ob` is the final OB box (build.js grows it around the green).
import { ss, ell } from '../../core/terrain.js';
import { polyDist, smin, blobR, blobBeyond, smoothLine, meander, smoothClosed, outlineGap, isBlobGreen, grownBlob, blobBox, ellBox, rockEll, rockBox, lineBox, outsideBox } from './geom.js';

// S24: a deep-rough strip's default half-width (m)
export const DEEP_ROUGH_W = 4;

// The ground of one hole: { heightAt, surfaceAt } and the pieces the builder and the forest reuse
export function courseTerrain(spec) {
  const fringeW = spec.fringe ?? 2.2;
  const G = spec.green;
  const base = spec.base ?? (() => 0);
  const hills = spec.hills ?? [], bunkers = spec.bunkers ?? [], ponds = spec.ponds ?? [], rocks = spec.rocks ?? [];
  const fairways = (spec.fairways ?? []).map(f => (f.pts.length > 2 ? { ...f, pts: smoothLine(f.pts) } : f));
  const paths = spec.paths ?? [];
  const creek = spec.creek ? { ...spec.creek, pts: meander(smoothLine(spec.creek.pts), spec.creek.meander ?? {}) } : null;
  const OB = spec.ob;
  const banks = spec.banks ?? 0.03;
  const tee = spec.tee, pad = spec.teePad ?? { h: 0.4, r: 4.5 };

  // the green's own outline size, ellipse "radius" (1 = on the edge)
  // a blob green (owner, 2026-11-24: greens are often blobs, beans, lobes) when it has lobes or a wobble;
  // otherwise the plain ellipse, exactly as before (the Mountain 9 greens)
  const gBlob = isBlobGreen(G), GF = gBlob ? grownBlob(G, fringeW) : null;
  // L3: beyond GE_EDGE the green's "radius" only feeds smoothsteps that are surely at their end (the bank's 2.4 and
  // the green's own 1 + bank), so outside its box it reads as Infinity: the same heights, no blob maths
  const GE_EDGE = Math.max(2.4, 1 + (G.bank ?? 0.9)), GE_BOX = gBlob ? blobBox(G, GE_EDGE) : ellBox(G, GE_EDGE);
  const gE = gBlob ? (x, z) => (outsideBox(GE_BOX, x, z) ? Infinity : blobR(x, z, G)) : (x, z) => (outsideBox(GE_BOX, x, z) ? Infinity : Math.sqrt(ell(x, z, G)));
  const roughs = spec.roughs ?? [];
  const deepRoughs = spec.deepRoughs ?? []; // S24
  deepRoughs.forEach((d, i) => {
    const num = v => Number.isFinite(v);
    const ok = d && (d.pts ? Array.isArray(d.pts) && d.pts.length >= 2 && d.pts.every(q => num(q?.x) && num(q?.z)) && (d.w === undefined || (num(d.w) && d.w > 0))
      : ['cx', 'cz', 'rx', 'rz'].every(k => num(d[k])) && d.rx > 0 && d.rz > 0);
    if (!ok) throw new Error(`hole "${spec.id}": deepRoughs[${i}] must be a blob { cx, cz, rx, rz, rot?, wob?, seed?, lobes? } or a strip { pts: [{ x, z }, ...], w? }`);
  });
  // L3: every feature's box, worked out once (geom.js blobBox / ellBox / lineBox): outside it the feature is not there
  const DR = deepRoughs.map(d => (d.pts ? { d, box: lineBox(d.pts, d.w ?? DEEP_ROUGH_W) } : { d, box: blobBox(d, 1) }));
  const inDeepRough = (x, z) => DR.some(({ d, box }) => !outsideBox(box, x, z) && (d.pts ? polyDist(x, z, d.pts).d < (d.w ?? DEEP_ROUGH_W) : blobR(x, z, d) < 1));
  const blend = spec.blend ?? 12; // m: how round the joints between fairway legs are
  // Signed distance to the fairway edge (< 0 = on the fairway). Every segment of every fairway is a
  // rounded strip; they are joined with a smooth minimum so legs flow into each other (L4), and the
  // edge wobbles a little along its length (f.wob, default 0.08) so it reads as a blob, not a ruler.
  // Segments of every fairway spine, precomputed (no allocation per lookup: the painter calls this
  // millions of times)
  const SEG = [];
  fairways.forEach((f, i) => {
    let run = 0;
    for (let k = 1; k < f.pts.length; k++) {
      const a = f.pts[k - 1], b = f.pts[k], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
      SEG.push({ ax: a.x, az: a.z, dx, dz, L2: dx * dx + dz * dz || 1e-9, L, wa: a.w ?? 0, wb: b.w ?? 0, run, i, wob: f.wob ?? 0.08, k: f.blend ?? blend });
      run += L;
    }
  });
  // A fairway with blend: 0 is an island (owner, hole 5): it never melts into the others, so the
  // rough between them stays visible. Islands join the rest with a plain minimum, after the blend.
  function fairwayGapRaw(x, z) {
    let gap = Infinity, island = Infinity;
    for (const g of SEG) {
      if (g.k === 0) {
        const u = Math.min(1, Math.max(0, ((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.L2));
        const px = g.ax + g.dx * u - x, pz = g.az + g.dz * u - z;
        island = Math.min(island, Math.sqrt(px * px + pz * pz) - (g.wa + (g.wb - g.wa) * u));
        continue;
      }
      const u = Math.min(1, Math.max(0, ((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.L2));
      const px = g.ax + g.dx * u - x, pz = g.az + g.dz * u - z;
      const d2 = px * px + pz * pz, w = g.wa + (g.wb - g.wa) * u;
      // far from this strip: it can't change the answer (the blend reaches at most k beyond its edge)
      if (gap < 1e8 && Math.sqrt(d2) - w * 1.3 > gap + g.k) continue;
      const along = g.run + g.L * u;
      const wob = 1 + g.wob * (0.6 * Math.sin(along / 17 + g.i * 1.7 + (x > 0 ? 0 : 2)) + 0.4 * Math.sin(along / 7.3 + g.i));
      gap = smin(gap, Math.sqrt(d2) - w * wob, g.k);
    }
    return Math.min(gap, island);
  }
  // Cached on a 1 m grid over the course (bilinear in between): every lookup is a few multiplies
  const GS = 2; // m per cell
  const GX0 = spec.ob.x0 - 12, GZ0 = spec.ob.z0 - 12, GW = Math.ceil((spec.ob.x1 - spec.ob.x0 + 24) / GS) + 1, GH = Math.ceil((spec.ob.z1 - spec.ob.z0 + 24) / GS) + 1;
  const GRID = new Float32Array(GW * GH);
  const GX1 = GX0 + (GW - 1) * GS, GZ1 = GZ0 + (GH - 1) * GS;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) GRID[j * GW + i] = SEG.length ? Math.min(fairwayGapRaw(GX0 + i * GS, GZ0 + j * GS), 1e4) : 1e4;
  // Map study: fairways drawn as outlines (spec.fairwayShapes: [{ pts }]), joined to any spine fairways
  const shapes = (spec.fairwayShapes ?? []).map(f => smoothClosed(f.pts, f.rounds ?? 4));
  if (shapes.length) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    for (const sh of shapes) GRID[j * GW + i] = Math.min(GRID[j * GW + i], outlineGap(GX0 + i * GS, GZ0 + j * GS, sh));
  }
  // Map study: the playable land (spec.land: { pts }), a clearing in the forest. Outside it is out of bounds
  // (painted dark, filled with scenery trees): the hole reads as a real place, not a field.
  const land = spec.land ? smoothClosed(spec.land.pts, spec.land.rounds ?? 4) : null;
  const LGRID = land ? new Float32Array(GW * GH) : null;
  if (land) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) LGRID[j * GW + i] = outlineGap(GX0 + i * GS, GZ0 + j * GS, land);
  // X20: the grid cell of (x, z), without allocating (the same numbers the old clamp-to-grid array
  // gave): gO = the cell's first index, gTx / gTz = where in the cell, gOut = the distance outside the grid. Inside
  // the grid gOut is exactly 0, as Math.hypot(0, 0) is, so the costly hypot runs only outside.
  let gO = 0, gTx = 0, gTz = 0, gOut = 0;
  const gridCell = (x, z) => {
    const cx = Math.min(Math.max(x, GX0), GX1), cz = Math.min(Math.max(z, GZ0), GZ1);
    gOut = cx === x && cz === z ? 0 : Math.hypot(x - cx, z - cz);
    const fx = (cx - GX0) / GS, fz = (cz - GZ0) / GS;
    const i = Math.min(fx | 0, GW - 2), j = Math.min(fz | 0, GH - 2);
    gTx = fx - i; gTz = fz - j; gO = j * GW + i;
  };
  const bilerp = A => (A[gO] * (1 - gTx) + A[gO + 1] * gTx) * (1 - gTz) + (A[gO + GW] * (1 - gTx) + A[gO + GW + 1] * gTx) * gTz;
  const fairwayGap = (x, z) => {
    // outside the grid (scenery far beyond OB): the edge value plus the distance to the edge
    gridCell(x, z);
    return bilerp(GRID) + gOut;
  };
  const landGap = land ? (x, z) => { gridCell(x, z); return bilerp(LGRID) + gOut; } : null;
  // owner (2026-11-25): land.open = blobs where no tree grows (in play or scenery), so a view (a pasture, a windmill)
  // is seen from the course
  const opens = land?.length ? spec.land.open ?? [] : [];
  const inOpen = (x, z) => opens.some(b => blobR(x, z, b) < 1);
  // S24 deep rough as a perimeter band: deepBand = m, or { w, wob, seed } for a width that swells and thins (a blob, not a ring)
  const DB = land ? spec.land.deepBand ?? 0 : 0, dbW = typeof DB === 'number' ? DB : DB.w, dbWob = DB.wob ?? 0, dbK = DB.seed ?? 1;
  const DEEP_JOIN = spec.land?.deepJoin ?? 18; // m: how round the join between the layer and a deep-rough blob is
  const bandW = (x, z) => dbW * (1 + dbWob * (0.6 * Math.sin(x / 21 + dbK) + 0.4 * Math.sin(z / 17 + 2.3 * dbK)));

  // the creek's distance and half-width, cached on the same 1 m grid as the fairway
  const CD = creek ? new Float32Array(GW * GH) : null, CW = creek ? new Float32Array(GW * GH) : null;
  if (creek) {
    const P = creek.pts;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = GX0 + i * GS, z = GZ0 + j * GS;
      let bd = Infinity, bw = 0;
      for (let k = 1; k < P.length; k++) {
        const a = P[k - 1], b = P[k], dx = b.x - a.x, dz = b.z - a.z;
        const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1e-9)));
        const px = a.x + dx * u - x, pz = a.z + dz * u - z, d2 = px * px + pz * pz;
        if (d2 < bd) { bd = d2; bw = (a.w ?? 0) + ((b.w ?? 0) - (a.w ?? 0)) * u; }
      }
      CD[j * GW + i] = Math.sqrt(bd); CW[j * GW + i] = bw;
    }
  }
  // L3: the creek's box: beyond it the cached distance (within 2 cells' reach of the true one) is surely past the
  // water, its lip and its banks, so the creek adds nothing there
  let creekBox = null;
  if (creek) {
    const wMax = Math.max(0, ...creek.pts.map(p => p.w ?? 0));
    creekBox = lineBox(creek.pts, wMax + Math.max(0, creek.bank ?? 3, creek.lipW ?? 2.5) + 2 * GS);
  }
  const creekAt = (x, z) => {
    if (!creek || outsideBox(creekBox, x, z)) return null;
    gridCell(x, z);
    return { d: bilerp(CD) + gOut, w: bilerp(CW) };
  };

  // The ground before tee and green smoothing
  // X20: every term below is the same sum as before, in the same order. A term is skipped only when
  // it surely adds exactly nothing, so the heights keep every bit (tests/terrain-exact.test.js):
  //   - a hill far away (beyond 6.3 radii its bump t is below 4.3e-18 of its height, beyond 7.7
  //     radii below 1e-26; exp(-40) = 4.25e-18, exp(-60) = 8.8e-27) when the height h so far is large
  //     enough that adding t can't change a bit (|t| < |h| 2^-55 is below half the spacing of
  //     doubles around h, so h + t rounds back to h);
  //   - a rock, bunker or pond whose smoothstep is surely at its end (1 - 1 = 0 is added).
  const HILL_NEAR = 40, HILL_TAIL_NEAR = 4.3e-18, HILL_FAR = 60, HILL_TAIL_FAR = 1e-26, HALF_ULP = 2 ** -55;
  const ROCK_EDGE2 = 1.25 * 1.25 * (1 + 1e-9);
  // L3: the boxes (beyond them a term adds exactly nothing): a rock's raised ground ends at 1.25 radii, a bunker's
  // hollow at 1.12, a pond's bowl at 1.15; a rock surface at 1, a bunker's sand at 1, a pond with its lip at 1 + lipW
  const ROCK_H = rocks.map(r => rockBox(r, 1.25 * (1 + 1e-6))), ROCK_S = rocks.map(r => rockBox(r, 1));
  const BUNKER_H = bunkers.map(b => blobBox(b, 1.12)), BUNKER_S = bunkers.map(b => blobBox(b, 1));
  const POND_H = ponds.map(p => blobBox(p, 1.15)), POND_S = ponds.map(p => blobBox(p, Math.max(1, 1 + (p.lipW ?? 2.5) / Math.min(p.rx, p.rz))));
  const PATH_S = paths.map(p => lineBox(p.pts, p.w ?? 1.4)), ROUGH_S = roughs.map(r => blobBox(r, 1));
  const GREEN_S = gBlob ? blobBox(GF, 1) : ellBox(G, 1, fringeW);
  function rawHeight(x, z, ge) {
    let h = base(x, z);
    for (const b of hills) {
      const dx = x - b.x, dz = z - b.z, q = (dx * dx + dz * dz) / (b.r * b.r);
      if (q > HILL_NEAR && Math.abs(h) * HALF_ULP > Math.abs(b.h) * (q > HILL_FAR ? HILL_TAIL_FAR : HILL_TAIL_NEAR)) continue;
      h += b.h * Math.exp(-q); // = bump(x, z, b)
    }
    // hills, not fields: the rough rises gently into banks away from the fairway and the green
    const gap = fairwayGap(x, z);
    if (gap > 8) h += banks * (gap - 8) * ss(1.4, 2.4, ge);
    // rock outcrops
    for (let i = 0; i < rocks.length; i++) {
      const r = rocks[i];
      if (outsideBox(ROCK_H[i], x, z)) continue;
      const e = rockEll(x, z, r); // turned by r.rot (like a bunker); without rot exactly ell()
      if (e > ROCK_EDGE2) continue;
      h += r.h * (1 - ss(0.4, 1.25, Math.sqrt(e)));
    }
    return h;
  }
  // The green: a smooth surface at the raw height of its centre + raise, plus its contours
  const gBase = rawHeight(G.cx, G.cz, gE(G.cx, G.cz)) + (G.raise ?? 0);
  const teeY = rawHeight(tee.x, tee.z, gE(tee.x, tee.z)) + pad.h;
  const creekDepth = creek ? creek.depth ?? 1.3 : 0, creekBank = creek ? creek.bank ?? 3 : 0;
  function heightAt(x, z) {
    const ge = gE(x, z);
    let h = rawHeight(x, z, ge);
    // the green and its surrounds: blend to the green surface (a raised green gets a bank)
    const gw = 1 - ss(1.0, 1.0 + (G.bank ?? 0.9), ge);
    if (gw > 0) h = h * (1 - gw) + (gBase + (G.contour ? G.contour(x, z) : 0)) * gw;
    // the tee box: a flat pad
    const td = Math.max(Math.abs(x - tee.x), Math.abs(z - tee.z));
    const tw = 1 - ss(pad.r, pad.r + 9, td);
    if (tw > 0) h = h * (1 - tw) + teeY * tw;
    // bunkers are hollows of their own depth, with a sloped face
    for (let i = 0; i < bunkers.length; i++) {
      const b = bunkers[i];
      if (!outsideBox(BUNKER_H[i], x, z) && !blobBeyond(x, z, b, 1.12)) h -= (b.depth ?? 0.6) * (1 - ss(0.25, 1.12, blobR(x, z, b)));
    }
    // ponds and lakes sit in a bowl
    for (let i = 0; i < ponds.length; i++) {
      const p = ponds[i];
      if (!outsideBox(POND_H[i], x, z) && !blobBeyond(x, z, p, 1.15)) h -= (p.depth ?? 2.2) * (1 - ss(0.55, 1.15, blobR(x, z, p)));
    }
    // the creek runs in a channel: water at the bottom, sloped banks (the lip) on each side
    if (creek && !outsideBox(creekBox, x, z)) {
      gridCell(x, z);
      const cw = bilerp(CW), cd = bilerp(CD) + gOut;
      h -= creekDepth * (1 - ss(cw, cw + creekBank, cd));
    }
    return h;
  }

  function surfaceAt(x, z) {
    if (x < OB.x0 || x > OB.x1 || z < OB.z0 || z > OB.z1) return 'ob';
    if (Math.abs(x - tee.x) < 3.5 && Math.abs(z - tee.z) < 4) return 'tee';
    if (land && landGap(x, z) > 0) return 'ob';
    // water first (a creek running into a lake is one body of water), then the lips around it
    const c = creek ? creekAt(x, z) : null;
    let lip = null;
    for (let i = 0; i < ponds.length; i++) {
      if (outsideBox(POND_S[i], x, z)) continue;
      const e = blobR(x, z, ponds[i]);
      if (e < 1) return 'water';
      if (!lip && e < 1 + (ponds[i].lipW ?? 2.5) / Math.min(ponds[i].rx, ponds[i].rz)) lip = ponds[i].lip ?? 'rough';
    }
    if (c && c.d < c.w) return 'water';
    if (c && c.d < c.w + (creek.lipW ?? 2.5)) return creek.lip ?? 'rough';
    if (lip) return lip;
    for (let i = 0; i < bunkers.length; i++) if (!outsideBox(BUNKER_S[i], x, z) && blobR(x, z, bunkers[i]) < 1) return 'sand';
    if (outsideBox(GREEN_S, x, z)) { /* beyond the fringe */ } else if (gBlob) {
      if (blobR(x, z, G) < 1) return 'green';
      if (blobR(x, z, GF) < 1) return 'fringe';
    } else {
      if (ell(x, z, G) < 1) return 'green';
      if (ell(x, z, G, fringeW) < 1) return 'fringe';
    }
    for (let i = 0; i < rocks.length; i++) if (!outsideBox(ROCK_S[i], x, z) && rockEll(x, z, rocks[i]) < 1) return 'rock';
    for (let i = 0; i < paths.length; i++) {
      if (outsideBox(PATH_S[i], x, z)) continue;
      const d = polyDist(x, z, paths[i].pts); if (d.d < (paths[i].w ?? 1.4)) return 'rock';
    }
    if (deepRoughs.length && inDeepRough(x, z)) return 'deepRough'; // S24
    for (let i = 0; i < roughs.length; i++) if (!outsideBox(ROUGH_S[i], x, z) && blobR(x, z, roughs[i]) < 1) return 'rough'; // L6: rough that bites into the fairway
    if (fairwayGap(x, z) < 0) return 'fairway';
    // owner's option B (2026-11-25): a band of deep rough just inside the clearing's edge, between the rough and OB
    if (dbW > 0) {
      // the layer and the deep-rough blobs join with a ROUNDED fillet (owner, 2026-11-25: "no sharp angles, everything
      // round"): a smooth minimum of their signed distances (m), so no inside corner where a blob meets the layer
      let f = -landGap(x, z) - bandW(x, z);
      for (const d of deepRoughs) if (!d.pts) f = smin(f, (blobR(x, z, d) - 1) * Math.min(d.rx, d.rz), DEEP_JOIN);
      if (f < 0) return 'deepRough';
    }
    return 'rough';
  }

  return { heightAt, surfaceAt, G, OB, tee, bunkers, ponds, rocks, creek, fairways, deepRoughs, land, landGap, inOpen };
}
