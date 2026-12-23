// VA1 / VA2: the look (config/lookPreview.js), pure part. On by default (owner pick, VA2); each function returns the
// look from before when its ?tune= key is 0. Looks only: no physics, aim or warning code reads any of this.
import { TUNE, HORIZON_AT, HORN_PEAKS_LOOK, TEE_BOX, GROVES } from './config.js';
import { createRng } from './rng.js';
import { teeAim } from './eventProps.js';

const TAU = Math.PI * 2, on = v => v >= 0.5;

// How far (rad, + = to the right) the hole's backdrop and clouds are turned round it. 0 = not turned.
export function horizonTurn(hole, biome, tune = TUNE) {
  const at = HORIZON_AT[biome.backdrop];
  if (!on(tune.HORIZON_TURN) || !at) return 0;
  const d = teeAim(hole), H = HORN_PEAKS_LOOK.hero;
  const front = biome.backdrop === 'hornPeaks' ? H.ang + H.hook * H.r / H.dist : 0; // where its front (the big peak's leaning tip) stands unturned
  return at[((hole.number ?? 1) - 1) % at.length] + Math.atan2(d.dx, -d.dz) - front;
}
// (x, z) turned by `turn` round (0, 0), the same way (a point ahead at −z moves right, to +x, for turn > 0)
export const turned = (x, z, turn) => (turn ? { x: x * Math.cos(turn) - z * Math.sin(turn), z: x * Math.sin(turn) + z * Math.cos(turn) } : { x, z });

// The set's own colour ('#rrggbb') for the ground beyond OB (palette `land`), or null = drawn in deepRough / farGround
// as before (the set has no `land`, or ?tune=LAND_COLOR:0)
export const landColour = (biome, tune = TUNE) => (on(tune.LAND_COLOR) ? biome.palette.land ?? null : null);

// The surfaces as PAINTED: with TEE_OVAL the tee box's corners take the surface just outside the box. The real
// surfaceAt (the lies) is never changed.
export function paintedSurfaces(hole, surfaceAt, tune = TUNE) {
  if (!on(tune.TEE_OVAL)) return surfaceAt;
  const { hx, hz } = TEE_BOX, t = hole.tee;
  return (x, z) => {
    const s = surfaceAt(x, z);
    if (s !== 'tee') return s;
    const u = (x - t.x) / hx, v = (z - t.z) / hz;
    if (u * u + v * v <= 1) return s;
    const k = 1.05 / Math.max(Math.abs(u), Math.abs(v)), out = surfaceAt(t.x + u * k * hx, t.z + v * k * hz);
    return out === 'tee' ? 'rough' : out;
  };
}

export const grovesOn = (tune = TUNE) => on(tune.TREE_GROVES);
// The hole's own seed, from its id, so every hole has its own groves and always the same ones
const seedOf = id => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// The scenery trees gathered in groves: count = how many stand there today, area = the hole's scenery.trees (xSpan, zTop,
// zSpan, exclude), free(x, z) = a scenery tree may stand here (beyond OB, off the beach, clear of the props), ob(x, z) = beyond OB.
// → { spots: [[x, z, size, pick]], rng }: pick (0..1) chooses the tree's kind, so a grove is mostly one kind.
export function groveSpots(id, count, area, free, ob, G = GROVES) {
  const r = createRng(seedOf(id)), max = Math.round(count * G.share), spots = [], groves = [];
  const around = (x, z, d) => { for (let i = 0; i < 8; i++) if (!ob(x + Math.cos(i / 8 * TAU) * d, z + Math.sin(i / 8 * TAU) * d)) return false; return true; };
  // a tree fits where a scenery tree may stand and its canopy keeps off the course
  const fits = (x, z, s) => free(x, z) && !area.exclude(x, z) && around(x, z, Math.max(0, G.canopyR * s - G.overhang));
  const pick = r2 => (r2 < 0 ? r2 + 1 : r2 % 1);
  for (let n = 0; n < G.tries && spots.length < max; n++) {
    const x = (r() - 0.5) * area.xSpan, z = area.zTop - r() * area.zSpan, keep = r(), lone = r() < G.lone, u = r();
    const R = lone ? 0 : G.radius[0] + u * u * G.radius[1], gap = G.gap[0] + r() * G.gap[1], kind = r();
    const B = R * (G.narrow[0] + r() * G.narrow[1]), way = r() * TAU, cw = Math.cos(way), sw = Math.sin(way); // an oval grove: half-width, direction
    if (area.exclude(x, z) || !free(x, z) || groves.some(g => Math.hypot(g.x - x, g.z - z) < g.R + R + gap)) continue;
    if (keep > G.far && around(x, z, G.near)) continue;
    if (lone) {
      const s = G.loneSize[0] + r() * G.loneSize[1];
      if (fits(x, z, s)) { spots.push([x, z, s, kind]); groves.push({ x, z, R }); }
      continue;
    }
    const trees = [], giant = r() < G.giant.chance ? G.giant.size[0] + r() * G.giant.size[1] : 0;
    for (let k = 0, want = Math.round(R * B / G.perTree) + 2; k < want * 5 && trees.length < want; k++) {
      const a = r() * TAU, q = k ? Math.sqrt(r()) : 0, along = Math.cos(a) * q * R, over = Math.sin(a) * q * B, tx = x + along * cw - over * sw, tz = z + along * sw + over * cw, other = r() < G.mix;
      let s = Math.max(G.size.min, G.size.centre + (G.size.edge - G.size.centre) * q + (r() - 0.5) * 2 * G.size.vary);
      if (!k && giant) s = giant;
      if (trees.some(t => Math.hypot(t[0] - tx, t[1] - tz) < G.room * (t[2] + s) / 2) || !fits(tx, tz, s)) continue;
      trees.push([tx, tz, s, other ? pick(kind + 0.5) : kind]);
    }
    if (!trees.length) continue;
    spots.push(...trees.slice(0, max - spots.length));
    groves.push({ x, z, R });
  }
  return { spots, rng: r };
}
