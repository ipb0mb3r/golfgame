// GB8 (scal S1/S2): the triangles a hole draws, worked out without Three.js, so node --test checks every hole
// against PERF_BUDGET.triangles (DESIGN §8b "Phone performance budget"). Pure (no Three.js, no DOM).
//
// It counts what src/game/scene.js builds, from the same code: the terrain and water meshes (core/terrainMesh.js,
// core/water.js), the scenery-tree spots and the props' clearings (core/sceneLayout.js), the tree, prop, fence
// and backdrop shapes (core/trees.js, smallPropShapes.js, bigPropShapes.js, ...), and the small props the game
// would draw from the tee camera and along the flyover (core/smallProps.js visibleSmallProps). The Three.js
// primitives scene.js uses (spheres, cylinders, cones) are counted by their formulas below. The ball, flag, cup
// and aim marks (src/game/props.js) are the small per-view constant OVERLAY_TRIS, measured with
// tools/perf-check.mjs. Calibrated against perf-check on every hole (PR for GB8: within 1 %).
//
// The frame is about every scene triangle: each kind of object is one instanced or merged mesh that spans the
// hole, so frustum culling keeps or drops it whole and from the tee nearly all of them are in view. A model
// piece (AP3) is counted as its procedural fallback (the shape drawn when its file is missing).
import { TUNE, CABLEWAY, PERF_BUDGET, HORN_PEAKS_LOOK, HAZE_HILLS_LOOK, OCEAN_LOOK } from './config.js';
import { LIBRARY } from '../biomes/library.js';
import { holeTreeLooks } from './biome.js';
import { buildTerrainMesh } from './terrainMesh.js';
import { waterSurface } from './water.js';
import { naturalOf, naturalShape } from './naturals.js';
import { treeParts, sceneryTree, canopyAspect, triangles } from './trees.js';
import { cloudPuffs, hornRange, ridgeLayer } from './backdrop.js';
import { sceneLayout, gradientSceneryPicks } from './sceneLayout.js';
import { scatterSmallProps, smallPropPart, visibleSmallProps } from './smallProps.js';
import { bigPropsFor, placeBigProps } from './bigProps.js';
import { layCableway, cableGeometry } from './cableway.js';
import { bigPropShape } from './bigPropShapes.js';
import { cowGroups } from './cowShape.js';
import { layFence } from './fences.js';
import { placeEventProps } from './eventProps.js';
import { eventPropShape } from './eventPropShapes.js';
import { aimView, flyoverRoute, flyoverPath } from './views.js';
import { terrainLod, sceneryTreeKept, smallPropLimits, pickRung, qualityChoice } from './quality.js';

// Three.js primitive triangle counts (r187 SphereGeometry skips the degenerate pole triangles; CylinderGeometry
// draws 2 per side segment and 1 per segment on each closed cap; a cone has 1 per side segment (the tip) and its base; PolyhedronGeometry
// splits each of the 20 faces into (detail + 1)² triangles)
export const sphereTris = (w, h) => w * (2 * h - 2);
export const cylinderTris = radial => 4 * radial;
export const coneTris = radial => 2 * radial;
export const icosaTris = detail => 20 * (detail + 1) ** 2;
// The builders in scene.js, by library piece (their segment counts)
const PIECE_TRIS = {
  onTrees: { roundTree: cylinderTris(10) + icosaTris(2) },
  offTrees: { coneTree: cylinderTris(6) + coneTris(7) },
  rocks: { roundBoulder: icosaTris(2) },
  furniture: { ballMarkers: sphereTris(12, 8) },
};
const STAKE_TRIS = cylinderTris(6), HILL_TRIS = sphereTris(20, 12), FLAT_PUFF_TRIS = sphereTris(12, 8);
const DOME_TRIS = sphereTris(32, 16), TOON_PUFF_TRIS = icosaTris(2), FAR_GROUND_TRIS = 2;
// The ball, its shadow, the flag, pole and cup, and the aim marks in each view (src/game/props.js), measured:
// perf-check minus everything above was 1052-1252 in the tee view and -136..536 at the flyover peak on the holes
// without small props (which marks show depends a little on the hole); the largest is kept
export const OVERLAY_TRIS = Object.freeze({ tee: 1252, flyover: 536 });
// A piece drawn from a model file: its procedural fallback
const procedural = (group, id) => (LIBRARY[group][id].model ? LIBRARY[group][id].fallback : id);
const nonIndexed = part => part.positions.length / 9;
const FLYOVER_DT = 0.1; // s between the flyover frames sampled for the small props' peak

// hole = a ready hole (sets.js readyHole), play = createHolePlay(hole) after play.reset() (its terrain, the ball on
// the tee and its default aim),
// biome = the resolved set (core/biome.js resolveBiome). → { tee, flyover, parts: { name: tris }, budget,
// over: ['tee' | 'flyover'] }
// opts (L4): rung = the quality rung (core/quality.js, default 0 = today's look); terrainTris = the triangles of
// the terrain mesh at that rung when the caller has already built it (the game does), else it is built here.
export function estimateTriangles(hole, play, biome, budget = PERF_BUDGET, { rung = 0, terrainTris = null } = {}) {
  const terrain = play.terrain, heightAt = terrain.heightAt, sc = hole.scenery;
  const layout = sceneLayout(hole, terrain, biome), shore = layout.shore;
  const parts = {};
  parts.farGround = FAR_GROUND_TRIS;
  parts.terrain = terrainTris ?? buildTerrainMesh(hole, terrain, terrainLod(rung)).index.length / 3;
  const water = waterSurface(hole, terrain);
  parts.water = water && (TUNE.WATER_LINES > 0 || TUNE.WATER_TINT > 0) ? water.index.length / 3 : 0;
  parts.teeMarkers = 2 * PIECE_TRIS.furniture[procedural('furniture', biome.furniture.teeMarkers)];
  const st = sc.stakes;
  let stakes = 0;
  for (let z = st.z0; z > st.z1; z -= st.step) stakes += (st.xs ?? [-st.x, st.x]).length;
  parts.stakes = stakes * STAKE_TRIS;
  parts.treesInPlay = inPlayTrees(play.obstacles, hole, biome);
  parts.rocks = play.obstacles.filter(o => o.type === 'boulder').length * PIECE_TRIS.rocks[procedural('rocks', biome.rocks[0])];
  const spots = layout.trees.spots, kept = sceneryTreeKept(rung, st); // L4: a rung may thin the trees far beyond OB
  parts.sceneryTrees = LIBRARY.offTrees[biome.offTrees[0]].gradient
    ? gradientSceneryPicks(spots, biome.offTrees, st).filter(p => kept(p.x, p.z)).reduce((n, p) => n + sceneryTris(p.id, p.far), 0)
    : spots.filter(([x, z]) => kept(x, z)).length * PIECE_TRIS.offTrees[biome.offTrees[0]];
  parts.backdrop = backdropTris(sc, biome, shore);
  parts.bigProps = bigPropTris(layout.bigList, biome, heightAt);
  if (layout.towers.length) parts.cableway = cableGeometry(layCableway(placeBigProps(layout.towers, heightAt)).lines).tris + (sc.cableway.cabins ?? CABLEWAY.cabins) * LIBRARY.cableway.cabin.tris; // MP1 (its towers are big props)
  parts.fences = bigPropsFor(layout.fenceAsked, biome.fences).keep.reduce((n, f) => n + layFence(f.id, f.points, heightAt, TUNE.FENCE_SCALE).tris, 0);
  parts.eventProps = placeEventProps(bigPropsFor(layout.eventAsked, biome.eventProps).keep, heightAt).reduce((n, p) => n + eventPropShape(p.id).tris, 0);
  const scene = Object.values(parts).reduce((a, b) => a + b, 0);
  const small = smallPropsDrawn(hole, play, biome, layout, smallPropLimits(rung, TUNE));
  const tee = scene + small.tee + OVERLAY_TRIS.tee, flyover = scene + small.flyover + OVERLAY_TRIS.flyover;
  const over = [['tee', tee], ['flyover', flyover]].filter(([, v]) => v > budget.triangles).map(([k]) => k);
  return { tee, flyover, parts: { ...parts, smallPropsTee: small.tee, smallPropsFlyover: small.flyover }, budget: budget.triangles, over };
}

// L4: the quality rung a hole is built at (core/quality.js pickRung), worked out the way node --test does it: the
// ball on the tee with its default aim (play.prepare from the tee, as play.reset() puts it, but without drawing a
// new wind, so the game's random numbers are untouched; the caller's play.reset() comes after), each rung's
// estimate from the lowest allowed up. The terrain mesh of each rung is built once and handed back, so the game
// draws the picked rung's mesh without building it again. choice / floor = as pickRung.
// → { rung, fits, estimate, mesh (the picked rung's core/terrainMesh.js mesh, or null when it was forced) }
export function pickHoleRung(hole, play, biome, { choice = 'auto', floor = 0, budget = PERF_BUDGET } = {}) {
  if (qualityChoice(choice).exact) return { ...pickRung(null, budget, choice, floor), mesh: null };
  const b = play.ball.pos, tee = play.tee;
  b.x = tee.x; b.z = tee.z;
  play.prepare();
  const meshes = new Map(), meshAt = r => {
    const lod = terrainLod(r);
    if (!meshes.has(lod)) meshes.set(lod, buildTerrainMesh(hole, play.terrain, lod));
    return meshes.get(lod);
  };
  const pick = pickRung(r => estimateTriangles(hole, play, biome, budget, { rung: r, terrainTris: meshAt(r).index.length / 3 }), budget, choice, floor);
  return { ...pick, mesh: meshAt(pick.rung) };
}

const sceneryCache = new Map();
const sceneryTris = (id, far) => { const k = `${id}${far}`; if (!sceneryCache.has(k)) sceneryCache.set(k, triangles(sceneryTree(id, far))); return sceneryCache.get(k); };

// The trees in play (scene.js addObstacles): each look's trunk + canopy, a gradient piece per collider proportion
function inPlayTrees(obstacles, hole, biome) {
  const trees = obstacles.filter(o => o.type === 'tree');
  const looks = holeTreeLooks(trees, hole.obstacles ?? [], biome.onTrees);
  const data = hole.obstacles ?? [], naturals = obstacles.reduce((n, o) => n + (naturalOf(data[o.i]) ? naturalShape(naturalOf(data[o.i])).tris : 0), 0); // VP2: game/naturals.js
  return trees.reduce((n, o, k) => {
    const id = looks[k];
    if (naturalOf(data[o.i])) return n;
    if (!LIBRARY.onTrees[id].gradient) return n + PIECE_TRIS.onTrees[id];
    const p = treeParts(id, canopyAspect(id, o.canopy.rx, o.canopy.ry));
    return n + triangles(p.trunk) + triangles(p.canopy);
  }, naturals);
}

// The sky's and the backdrop's pieces (scene.js addBackdrop)
function backdropTris(sc, biome, shore) {
  const P = biome.palette, ridges = layers => layers.reduce((n, l) => n + nonIndexed(ridgeLayer(l, P)), 0);
  let n = 0;
  if (biome.backdrop === 'roundHills') n += sc.hills.count * HILL_TRIS;
  if (biome.sky === 'flatSky') n += sc.clouds.count * 4 * FLAT_PUFF_TRIS;
  if (biome.sky === 'gradientSky') n += DOME_TRIS + cloudPuffs().length * TOON_PUFF_TRIS;
  if (biome.backdrop === 'hornPeaks') n += nonIndexed(hornRange(P)) + ridges([HORN_PEAKS_LOOK.farRidge, HORN_PEAKS_LOOK.slopes]);
  if (biome.backdrop === 'hazeHills') n += ridges([HAZE_HILLS_LOOK.far, HAZE_HILLS_LOOK.near]);
  if (biome.backdrop === 'ocean') n += shore.bands.length * 2 + ridges([OCEAN_LOOK.ridge, OCEAN_LOOK.island]);
  return n;
}

// The big props the set draws (game/bigProps.js): every part of each copy, a cow its three groups
function bigPropTris(list, biome, heightAt) {
  return placeBigProps(bigPropsFor(list, biome.bigProps).keep, heightAt)
    .reduce((n, p) => n + (p.id === 'cow' ? cowGroups().tris : bigPropShape(p.id).tris), 0);
}

// The small props drawn (game/smallProps.js): from the tee's aim camera, and the most along the flyover
// lim = core/quality.js smallPropLimits (the rung's maxTris, farKeep, drawDist)
function smallPropsDrawn(hole, play, biome, layout, lim) {
  const rule = biome.smallProps;
  if (!rule?.pieces.length) return { tee: 0, flyover: 0 };
  const terrain = play.terrain, scaleOf = id => LIBRARY.smallProps[id].scale;
  const props = scatterSmallProps(hole, { heightAt: terrain.heightAt, surfaceAt: terrain.surfaceAt, rule, keep: layout.smallKeep, scaleOf });
  if (!props.length) return { tee: 0, flyover: 0 };
  const P = rule.pieces.map(p => smallPropPart(p.id)), part = pick => P[pick];
  const caps = rule.pieces.map((_, k) => Math.min(props.filter(p => p.pick === k).length, Math.floor(lim.maxTris / P[k].tris)));
  const opts = { ballClear: TUNE.PROP_BALL_CLEAR, drawDist: lim.drawDist, scale: TUNE.PROP_SCALE, maxTris: lim.maxTris, thinFrom: TUNE.PROP_THIN_FROM, farKeep: lim.farKeep,
    farBoost: pick => (rule.pieces[pick].id === 'flowerPatch' ? 2 : 1) };
  const ball = play.ball.pos;
  const from = view => {
    const d = { x: view.look.x - view.pos.x, y: view.look.y - view.pos.y, z: view.look.z - view.pos.z }, L = Math.hypot(d.x, d.y, d.z) || 1;
    const shown = visibleSmallProps(props, view.pos, ball, part, { ...opts, dir: { x: d.x / L, y: d.y / L, z: d.z / L } });
    const count = caps.map(() => 0);
    for (const i of shown) if (count[props[i].pick] < caps[props[i].pick]) count[props[i].pick]++;
    return count.reduce((n, c, k) => n + c * P[k].tris, 0);
  };
  const dx = play.target.x - ball.x, dz = play.target.z - ball.z, dl = Math.hypot(dx, dz) || 1;
  const tee = from(aimView(terrain.heightAt, { ball, dir: { x: dx / dl, z: dz / dl } }));
  const path = flyoverPath(terrain.heightAt, flyoverRoute(hole, play.target));
  let flyover = 0;
  for (let t = 0; t <= path.duration; t += FLYOVER_DT) flyover = Math.max(flyover, from(path.at(t)));
  return { tee, flyover };
}
