// src/core/config/quality.js: The run-time quality ladder (L4, Gate B scal S1, DESIGN §8b "Phone performance budget").
// Part of the tunables, split by concern (L2); src/core/config.js re-exports every file, so import from there.
// Looks and performance only: nothing the physics, the aim or the warnings read (colliders, heightAt, surfaceAt)
// changes with a rung, so a rung never moves a shot.
//
// Rung 0 is today's look. Each later rung lowers, in this order: the scenery trees far beyond OB, the small
// props, the terrain mesh's detail away from the play area, then the screen (DPR cap, MSAA). Things in play are
// never thinned: the trees inside OB (colliders), the green, hazards, the aim line and the landing marker.
//   trees:   scenery trees (all beyond OB, K8) farther than `from` m outside the OB stakes' box keep only the share
//            `keep` (a fixed draw per tree, core/quality.js treeRank, so the same trees stay on every load);
//            the frame within `from` m of OB is always drawn whole.
//   props:   small props: × on PROP_MAX_TRIS (the per-pick triangle cap) and on PROP_FAR_KEEP (the share drawn
//            beyond PROP_THIN_FROM m), and × on PROP_DRAW_DIST.
//   terrain: the terrain mesh (core/terrainMesh.js) away from the play area: TERRAIN_LOD.tol (how close a coarse
//            tile stays to heightAt) and .roughTol (when an off-play tile gets 0.5 m cells), and × on the far
//            ring's cell size (scenery.mesh's far step). The play area + one tile of margin keeps its 1 m / 0.5 m cells.
//   dprCap:  the most pixels per CSS pixel (on top of ?tune=DPR_CAP; null = no extra cap).
//   msaa:    false turns MSAA off. A WebGL canvas can only set it when it is made, so it follows the rung the
//            Graphics setting or ?quality= forces when the page loads (Auto keeps it on).
//   finish:  CZL1, the cozy finishing pass (config/cozy.js): 'full' = grade + vignette + glow, 'noBloom' = no glow (its
//            ¼-resolution passes are skipped), 'grade' = the warm grade only (no vignette, no glow). COZY:0 = no pass.
//   motion:  CZL2, a world that moves (config/motion.js): × on the fluff and wind-line counts, × on the grass gusts, life (butterflies,
//            birds, smoke) and the water shimmer on / off. The sway, flag and clouds stay on every rung (they are cheap).
const rung = r => Object.freeze({ ...r, trees: Object.freeze(r.trees), props: Object.freeze(r.props), terrain: Object.freeze(r.terrain), motion: Object.freeze(r.motion) });
export const QUALITY_RUNGS = Object.freeze([
  rung({ name: 'High', trees: { from: Infinity, keep: 1 }, props: { maxTris: 1, farKeep: 1, drawDist: 1 }, terrain: { tol: 0.01, roughTol: 0.12, farScale: 1 }, dprCap: null, msaa: true, finish: 'full', motion: { fluff: 1, wisps: 1, gusts: 1, life: true, shimmer: true } }),
  rung({ name: 'Tall trees thinned', trees: { from: 15, keep: 0.6 }, props: { maxTris: 1, farKeep: 1, drawDist: 1 }, terrain: { tol: 0.01, roughTol: 0.12, farScale: 1 }, dprCap: null, msaa: true, finish: 'full', motion: { fluff: 1, wisps: 1, gusts: 1, life: true, shimmer: true } }),
  rung({ name: 'Medium', trees: { from: 10, keep: 0.45 }, props: { maxTris: 0.6, farKeep: 0.6, drawDist: 0.85 }, terrain: { tol: 0.02, roughTol: 0.2, farScale: 1.5 }, dprCap: null, msaa: true, finish: 'noBloom', motion: { fluff: 0.5, wisps: 0.5, gusts: 0, life: true, shimmer: true } }),
  rung({ name: 'Low', trees: { from: 5, keep: 0.3 }, props: { maxTris: 0.35, farKeep: 0.4, drawDist: 0.7 }, terrain: { tol: 0.03, roughTol: 0.3, farScale: 2 }, dprCap: 1.5, msaa: false, finish: 'grade', motion: { fluff: 0, wisps: 0, gusts: 0, life: false, shimmer: false } }),
]);

// The Graphics setting (Settings, core/menu.js GRAPHICS) and ?quality= (one visit):
//   auto    the lowest rung whose triangle estimate fits PERF_BUDGET (rung 0 on every hole within budget)
//   high    rung 0, even over budget; medium / low: at least rung 2 / 3 (Medium still steps down further if needed)
//   ?quality=0..3 forces that rung exactly (the owner's compare links); ?quality=auto = Auto
export const QUALITY = Object.freeze({
  floor: Object.freeze({ auto: 0, high: 0, medium: 2, low: 3 }),
  forced: Object.freeze(['high']), // these never step down
  // The fps safety net (Auto and Medium): when the fps measured over the first `seconds` s of play on a hole (not under
  // its card or the flyover) stays below PERF_BUDGET.fpsFloor (core/quality.js tooSlow), the NEXT hole starts one rung
  // lower. Never mid-hole, never back up within a visit. Switched on and off by the tunable FPS_NET (?tune=FPS_NET:0).
  fpsNet: Object.freeze({ seconds: 5, minFrames: 30 }),
});
