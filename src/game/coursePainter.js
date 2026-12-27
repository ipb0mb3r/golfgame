// Paints the course onto a canvas: used as the ground texture and for the minimap.
import { createRng } from '../core/rng.js';
import { parseColour, sceneLight, fullPalette } from '../core/biome.js';
import { TUNE, GROUND_LOOK, COZY_LOOK } from '../core/config.js';
import { shadowLook, warmShadow } from '../core/cozy.js';
import { landColour, paintedSurfaces } from '../core/lookPreview.js';
import { SURFACE_LOOKS } from '../core/surfaces.js';
import { naturalShadow } from '../core/naturals.js';
import { paintRes, groundLevel, kindOf, KIND, KINDS, baseKinds, groundKindsAA, groundColour, surfaceMask, treeShadows, blobShadows, lineShadows, edgeStrips, restoreEdge, shadowFalloff, toLine, shadowColour, landNear } from '../core/ground.js';

// AP5: every colour comes from the hole's biome set (DESIGN §8b): surface → palette key (L3: from the surface registry,
// core/surfaces.js look.paint; fairway and green are striped, painted by their own rule below).
// A surface not listed is painted as rough; the ground outside OB is deepRough.
// S24: the deepRough SURFACE is the optional key roughDeep (its fallback: the rough, darker), not the OB ground's key.
export const SURFACE_KEYS = Object.fromEntries(Object.entries(SURFACE_LOOKS).filter(([, l]) => !l.striped).map(([s, l]) => [s, l.paint]));
// The set's palette as [r, g, b] 0..255 per key, for painting the course map (VA2: with the set's land colour beyond OB)
const paintPalette = biome => {
  const p = Object.fromEntries(Object.entries(fullPalette(biome.palette)).map(([k, c]) => [k, parseColour(c)])), land = landColour(biome);
  return land ? { ...p, deepRough: parseColour(land) } : p; // the OB ground is painted with the deepRough key
};
// p = the palette as [r, g, b] 0..255 per key
const GREEN_STYLES = {
  // Diagonal stripes (hole 1): the green's two shades
  stripes: p => (x, z) => (Math.floor((x - z) / 2.5) & 1) ? p.greenA : p.greenB,
  // Grid lines every 2 m, the classic way to help read the slopes (hole 2)
  grid: p => (x, z) => {
    const fx = ((x % 2) + 2) % 2, fz = ((z % 2) + 2) % 2;
    return (fx < 0.17 || fz < 0.17) ? p.gridLine : p.gridFill;
  },
};

// AP6: the ground (DESIGN §8b "The ground material"). → { canvas, mask, level, stripe, green }:
// canvas = the painted course map (the terrain's colour and the minimap), mask = the shader's surface mask
// (level 2, else null; core/ground.js surfaceMask). Level 0 (?tune=GROUND_DETAIL:0) = the flat look of before AP6.
// GB4: maxTexture = the renderer's MAX_TEXTURE_SIZE; the map is painted at fewer px per m when it would not fit (paintRes).
export function paintGround(hole, surfaceAt, biome, { green: greenOverride = null, level = groundLevel(TUNE.GROUND_DETAIL), maxTexture = 0 } = {}) {
  const green = greenOverride ?? hole.scenery.paint.green, stripe = hole.scenery.paint.stripe;
  surfaceAt = paintedSurfaces(hole, surfaceAt); // VA1: the oval tee (looks only)
  if (level === 0) return { canvas: paintCourse(hole, surfaceAt, biome, { green, maxTexture }), mask: null, level, stripe, green };
  const { map } = hole, { border } = hole.scenery.paint;
  const { res, W, H } = paintRes(map, hole.scenery.paint.res, maxTexture);
  // the physics kind at a point in map pixels (u, v); the plain border is OB
  const kindAt = (u, v) => (border && (u < 2 || v < 2 || u >= W - 2 || v >= H - 2)) ? KIND.ob : kindOf(surfaceAt(map.x0 + u / res, map.z0 + v / res));
  const base = baseKinds(W, H, kindAt);
  // AP6 follow-up: smooth edges (owner on #125; the hard per-pixel path and its switch went in AP7e)
  const { kinds, depth, mix } = groundKindsAA(base, W, H, res, kindAt);
  const p = paintPalette(biome);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(W, H), opts = { level, stripe, green, depth: 0 }, rgb = [0, 0, 0], sum = [0, 0, 0], NK = KINDS.length;
  for (let j = 0; j < H; j++) {
    const z = map.z0 + (j + 0.5) / res;
    for (let i = 0; i < W; i++) {
      const k = j * W + i, x = map.x0 + (i + 0.5) / res, m = mix ? mix.at[k] : -1; opts.depth = depth[k];
      let c;
      if (m < 0) c = groundColour(p, kinds[k], x, z, opts, rgb);
      else { // a mixed pixel: each kind's colour by the share of the pixel it covers
        c = sum.fill(0);
        for (let q = 0; q < NK; q++) {
          const w = mix.w[m * NK + q]; if (!w) continue;
          const cq = groundColour(p, q, x, z, opts, rgb);
          c[0] += cq[0] * w; c[1] += cq[1] * w; c[2] += cq[2] * w;
        }
      }
      img.data[k * 4] = c[0]; img.data[k * 4 + 1] = c[1]; img.data[k * 4 + 2] = c[2]; img.data[k * 4 + 3] = 255;
    }
  }
  const shade = shadowLook(TUNE);
  if (shade.extend) lipBand(img.data, kinds, W, H, res, shade.blob);
  ctx.putImageData(img, 0, 0);
  // soft shadows under the trees in play, multiplied into the ground (no real-time shadows: phone budget)
  const spots = treeShadows(hole.obstacles, sceneLight(biome, hole.scenery).sunPos);
  const edges = keepEdges(ctx, res);
  paintShadowSpots(ctx, spots, { map, res, p, shade });
  // VP2: the stump's (round) and the log's (long and narrow); the oak's is a tree's; MP2: the rocks' (round, the cliff's long)
  const sun = sceneLight(biome, hole.scenery).sunPos, low = (hole.obstacles ?? []).filter(o => o.type === 'stump' || o.type === 'log' || o.type === 'rock').map(naturalShadow);
  paintShadowSpots(ctx, blobShadows(low.filter(t => !t.pts), sun), { map, res, p, shade });
  paintShadowLines(ctx, lineShadows(low.filter(t => t.pts), sun), { map, res, p, shade });
  edges.restore();
  return { canvas, mask: level === 2 ? surfaceMask(kinds, W, H, undefined, mix) : null, level, stripe, green, res };
}

// The soft shadows (core/ground.js treeShadows / blobShadows ellipses), multiplied into the painted map. CZL1: shade =
// core/cozy.js shadowLook (the warmer tint, × SHADOW_BLOB on the strength; COZY:0 = today's look)
function paintShadowSpots(ctx, spots, { map, res, p, shade }) {
  if (!spots.length || !(shade.blob > 0)) return;
  const [sr, sg, sb] = warmShadow(shadowColour(p), shade.warm), { centre, mid, midAt } = GROUND_LOOK.shadow;
  const a = v => Math.min(1, v * shade.blob);
  ctx.globalCompositeOperation = 'multiply';
  for (const t of spots) {
    ctx.save();
    ctx.translate((t.x - map.x0) * res, (t.z - map.z0) * res); ctx.rotate(t.angle); ctx.scale(t.rx * res, t.rz * res);
    const gr = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 1);
    gr.addColorStop(0, `rgba(${sr},${sg},${sb},${a(centre)})`); gr.addColorStop(midAt, `rgba(${sr},${sg},${sb},${a(mid)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// CZL1 (SPEC §1.5): the sand just under a bunker's grass edge darkened by up to COZY_LOOK.shadow.lipDark × blob, fading
// over lipBand m into the sand, so the bunker sits in the ground
function lipBand(data, kinds, W, H, res, blob) {
  const S = COZY_LOOK.shadow, sand = KIND.sand, lip = KIND.lip, n = W * H;
  if (!(blob > 0) || !kinds.some(k => k === sand || k === lip)) return;
  const land = new Uint8Array(n), wet = [KIND.water, KIND.bank, sand, lip];
  for (let k = 0; k < n; k++) land[k] = wet.includes(kinds[k]) ? 0 : 1;
  const near = landNear(land, W, H, S.lipBand * res);
  for (let k = 0; k < n; k++) {
    if (kinds[k] !== sand && kinds[k] !== lip) continue;
    const f = 1 - Math.min(1, S.lipDark * blob * Math.min(1, 2 * near[k]));
    data[k * 4] *= f; data[k * 4 + 1] *= f; data[k * 4 + 2] *= f;
  }
}

// CZL1 (SPEC §1.5): the soft shadows under the scenery trees, the big props and some small props (things = [{ x, z, r }],
// or VP1 { pts, r } = a long, narrow one along a line: a wall, a gate, a cart),
// scene.js buildScene's shadowThings), painted onto the course map at hole load, before its first upload. Only with
// COZY on (core/cozy.js shadowLook extend); the minimap shows them too, as it does the in-play trees' shadows.
export function paintMoreShadows(ground, hole, biome, things) {
  const shade = shadowLook(TUNE);
  if (!shade.extend || !things.length || !ground.res) return;
  const p = paintPalette(biome);
  const sun = sceneLight(biome, hole.scenery).sunPos, ctx = ground.canvas.getContext('2d'), o = { map: hole.map, res: ground.res, p, shade };
  const edges = keepEdges(ctx, ground.res);
  paintShadowSpots(ctx, blobShadows(things.filter(t => !t.pts), sun), o);
  paintShadowLines(ctx, lineShadows(things.filter(t => t.pts), sun), o);
  edges.restore();
}

// X73: the map's edges as they are now; restore() takes the shadows painted since off them again (core/ground.js)
function keepEdges(ctx, res) {
  const { width: W, height: H } = ctx.canvas, m = Math.round(GROUND_LOOK.shadow.edge * res);
  const kept = edgeStrips(W, H, m).map(s => ({ s, before: ctx.getImageData(s.x, s.y, s.w, s.h).data }));
  return {
    restore() {
      for (const { s, before } of kept) {
        const img = ctx.getImageData(s.x, s.y, s.w, s.h);
        restoreEdge(img.data, before, s, W, H, m);
        ctx.putImageData(img, s.x, s.y);
      }
    },
  };
}

// VP1: the long shadows (core/ground.js lineShadows), worked out per pixel of the map, so a wall's corner is no darker
// than the rest of it
function paintShadowLines(ctx, lines, { map, res, p, shade }) {
  if (!(shade.blob > 0)) return;
  const tint = warmShadow(shadowColour(p), shade.warm), { width: W, height: H } = ctx.canvas;
  for (const { pts, r } of lines) {
    const px = pts.map(q => (q[0] - map.x0) * res), pz = pts.map(q => (q[1] - map.z0) * res), R = r * res;
    const x0 = Math.max(0, Math.floor(Math.min(...px) - R)), x1 = Math.min(W, Math.ceil(Math.max(...px) + R));
    const y0 = Math.max(0, Math.floor(Math.min(...pz) - R)), y1 = Math.min(H, Math.ceil(Math.max(...pz) + R));
    if (x1 <= x0 || y1 <= y0) continue; // all of it off the painted map
    const img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0), line = pts.map((_, i) => [px[i], pz[i]]);
    for (let y = y0, k = 0; y < y1; y++) for (let x = x0; x < x1; x++, k += 4) {
      const a = Math.min(1, shadowFalloff(toLine(line, x + 0.5, y + 0.5) / R) * shade.blob);
      if (a > 0) for (let c = 0; c < 3; c++) img.data[k + c] *= 1 - a + a * tint[c] / 255;
    }
    ctx.putImageData(img, x0, y0);
  }
}

// The flat painted course of before AP6 (GROUND_DETAIL 0), unchanged.
// biome = the hole's biome set (src/biomes/). `green` (optional) replaces the hole's own green style:
// the putt-grid setting (M4, core/menu.js greenStyle)
export function paintCourse(hole, surfaceAt, biome, { green: greenOverride = null, maxTexture = 0 } = {}) {
  const { map } = hole, { stripe, border } = hole.scenery.paint;
  const green = greenOverride ?? hole.scenery.paint.green;
  const { res, W, H } = paintRes(map, hole.scenery.paint.res, maxTexture);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const r = createRng(7);
  const p = paintPalette(biome);
  const colors = Object.fromEntries(Object.entries(SURFACE_KEYS).map(([s, k]) => [s, p[k]]));
  const greenColor = GREEN_STYLES[green](p);
  for (let j = 0; j < H; j++) {
    const z = map.z0 + (j + 0.5) / res;     // row 0 = far end (behind the green)
    for (let i = 0; i < W; i++) {
      const x = map.x0 + (i + 0.5) / res;
      // optional plain border: it gets stretched past the map by the terrain mesh
      const edge = border && (i < 2 || j < 2 || i >= W - 2 || j >= H - 2);
      const s = edge ? 'ob' : surfaceAt(x, z);
      const n = edge ? 0 : (r() - 0.5) * 10;
      let c;
      switch (s) {
        case 'fairway': c = (Math.floor(z / stripe) & 1) ? p.fairwayA : p.fairwayB; break;
        case 'green': c = greenColor(x, z); break;
        default: c = colors[s] || colors.rough;
      }
      const k = (j * W + i) * 4;
      img.data[k] = c[0] + n; img.data[k + 1] = c[1] + n; img.data[k + 2] = c[2] + n * 0.5; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
