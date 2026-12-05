// L4 (Gate B scal S1): the run-time quality ladder. Pure (no Three.js, no DOM).
// The rungs are config QUALITY_RUNGS (config/quality.js): 0 = today's look, 3 = the lightest. A hole is built at
// one rung, picked when it is built (pickRung, with core/triEstimate.js's estimate of each rung), and keeps it
// for the whole hole. Looks and performance only: no rung changes a collider, heightAt, surfaceAt or anything
// the physics, the aim or the warnings read, so no shot moves.
import { QUALITY_RUNGS, QUALITY, TERRAIN_LOD, PERF_BUDGET } from './config.js';

export const TOP_RUNG = QUALITY_RUNGS.length - 1;
export const GRAPHICS = Object.freeze(Object.keys(QUALITY.floor)); // the Settings choices: auto, high, medium, low

// ?quality= → 'auto', a rung number 0..TOP_RUNG, or null (missing or not understood)
export function parseQuality(text) {
  if (text == null) return null;
  const t = String(text).trim().toLowerCase();
  if (t === 'auto') return 'auto';
  if (/^\d$/.test(t) && Number(t) <= TOP_RUNG) return Number(t);
  return null;
}

// What the player asked for → { from, exact }: start at rung `from`; exact = never step down from it.
// choice = a Graphics setting ('auto' | 'high' | 'medium' | 'low') or a rung number (?quality=0..3, exact).
export function qualityChoice(choice) {
  if (Number.isInteger(choice) && choice >= 0 && choice <= TOP_RUNG) return { from: choice, exact: true };
  const key = Object.hasOwn(QUALITY.floor, choice) ? choice : 'auto';
  return { from: QUALITY.floor[key], exact: QUALITY.forced.includes(key) };
}

// The rung a hole is built at. estimateAt(rung) → { tee, flyover } (triangles, core/triEstimate.js; called only for
// the rungs it needs, lowest first), budget = PERF_BUDGET, choice = as qualityChoice, floor = the lowest rung the
// fps safety net allows (Auto / Medium only). → { rung, fits, estimate } (estimate = the picked rung's, or null
// when it was forced without one). Over budget even at the top rung: the top rung, fits false.
// Draw calls are not estimated: no rung changes how many there are (each kind of object stays one draw call).
export function pickRung(estimateAt, budget = PERF_BUDGET, choice = 'auto', floor = 0) {
  const c = qualityChoice(choice);
  if (c.exact) return { rung: c.from, fits: null, estimate: null };
  let e = null;
  for (let r = Math.min(TOP_RUNG, Math.max(c.from, floor)); r <= TOP_RUNG; r++) {
    e = estimateAt(r);
    if (fitsBudget(e, budget)) return { rung: r, fits: true, estimate: e };
  }
  return { rung: TOP_RUNG, fits: false, estimate: e };
}
export const fitsBudget = (e, budget = PERF_BUDGET) => Math.max(e.tee, e.flyover) <= budget.triangles;

// A rung's terrain-mesh detail (core/terrainMesh.js buildTerrainMesh's lod): TERRAIN_LOD itself on rung 0
export function terrainLod(rung) {
  const t = QUALITY_RUNGS[rung].terrain;
  if (t.tol === TERRAIN_LOD.tol && t.roughTol === TERRAIN_LOD.roughTol && t.farScale === 1) return TERRAIN_LOD;
  return Object.freeze({ ...TERRAIN_LOD, ...t });
}

// A scenery tree's fixed draw in [0, 1) from where it stands (no random stream is touched, so every other draw of
// the scene stays where it was)
export function treeRank(x, z) {
  let h = Math.imul(Math.round(x * 16) | 0, 73856093) ^ Math.imul(Math.round(z * 16) | 0, 19349663);
  h = Math.imul(h ^ (h >>> 13), 2654435761);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// (x, z) → is this scenery tree drawn at the rung? stakes = the hole's scenery.stakes (the OB box). Trees within
// trees.from m of the OB box are always drawn (the frame round the hole); farther ones keep the share trees.keep.
export function sceneryTreeKept(rung, stakes) {
  const t = QUALITY_RUNGS[rung].trees;
  if (t.keep >= 1) return () => true;
  const xs = stakes.xs ?? [-stakes.x, stakes.x], x0 = Math.min(...xs), x1 = Math.max(...xs);
  const z0 = Math.min(stakes.z0, stakes.z1), z1 = Math.max(stakes.z0, stakes.z1);
  return (x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) <= t.from || treeRank(x, z) < t.keep;
}

// The small props' drawing numbers at a rung, from the live tunables (TUNE): { maxTris, farKeep, drawDist }
export function smallPropLimits(rung, tune) {
  const p = QUALITY_RUNGS[rung].props;
  return { maxTris: tune.PROP_MAX_TRIS * p.maxTris, farKeep: tune.PROP_FAR_KEEP * p.farKeep, drawDist: tune.PROP_DRAW_DIST * p.drawDist };
}

// The renderer at a rung: the pixel-ratio cap (with ?tune=DPR_CAP) and MSAA (with ?tune=ANTIALIAS)
export const dprCapAt = (rung, tune) => Math.min(tune.DPR_CAP, QUALITY_RUNGS[rung].dprCap ?? Infinity);
export const msaaAt = (rung, tune) => tune.ANTIALIAS >= 0.5 && QUALITY_RUNGS[rung].msaa;
// The rung that sets MSAA when the page loads: the rung the choice forces, else 0 (Auto keeps MSAA on: a canvas
// can't turn it off later)
export const msaaRung = choice => { const c = qualityChoice(choice); return c.exact || c.from > 0 ? c.from : 0; };

// The fps safety net (QUALITY.fpsNet): frames = the frame times (s) of a hole's first fpsNet.seconds s of play.
// → true when that hole was too slow: its median frame time is longer than 1 / PERF_BUDGET.fpsFloor (the median, so
// one hiccup such as a garbage collection doesn't count), with at least fpsNet.minFrames frames measured.
export function tooSlow(frames, budget = PERF_BUDGET) {
  if (frames.length < QUALITY.fpsNet.minFrames) return false;
  const sorted = [...frames].sort((a, b) => a - b), mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return median > 1 / budget.fpsFloor;
}
