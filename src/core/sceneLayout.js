// GB8: where a hole's scenery goes, pure (no Three.js, no DOM). src/game/scene.js draws exactly these spots and
// core/triEstimate.js counts their triangles, so the game and the node --test estimate share one placement.
// Moved here unchanged from scene.js (the same seeded streams, the same order of draws).
import { createRng } from './rng.js';
import { TUNE, SMALL_PROPS, BIG_PROPS, FENCES, OCEAN_LOOK, TREE_LOOK, TREE_VARIETY } from './config.js';
import { LIBRARY } from '../biomes/library.js';
import { oceanShore, parseSeaSide } from './backdrop.js';
import { isFarTree } from './trees.js';
import { holeBigProps, devBigPropsFences } from '../holes/dev/dev-big-props.js';
import { holeFences } from '../holes/dev/dev-fences.js';
import { holeEventProps } from '../holes/dev/dev-event-props.js';
import { bigPropsFor, bigPropsClear, footprintOf, scaleBigProps } from './bigProps.js';
import { cablewayPlan, cablewayClear, cabinCount } from './cableway.js';
import { fencesClear } from './fences.js';
import { scaleEventProps, eventPropsClear } from './eventProps.js';
import { naturalOf, naturalThings, clearOfNaturals } from './naturals.js';
import { eventPropShape } from './eventPropShapes.js';
import { clearOf, stakeThings } from './smallProps.js';
import { grovesOn, groveSpots } from './lookPreview.js';

const TAU = Math.PI * 2;

// The OB box from the stake lines (the stakes stand on the OB line; the far end is the last stake row)
export function obBox(hole) {
  const st = hole.scenery.stakes, xs = st.xs ?? [-st.x, st.x];
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: st.z1, z1: st.z0 };
}

// The ocean's shore for this hole (only with the ocean backdrop, else null): the sea side(s) from the hole
// (scenery.seaSide) or the piece's default
export function holeShore(hole, terrain, biome) {
  if (biome.backdrop !== 'ocean') return null;
  const sc = hole.scenery, sides = parseSeaSide(sc.seaSide ?? LIBRARY.backdrops.ocean.seaSide);
  const ends = parts => [parts[0][0], parts[parts.length - 1][1]];
  const [x0, x1] = ends(sc.mesh.xs), [z0, z1] = ends(sc.mesh.zs);
  return oceanShore({ ob: obBox(hole), heightAt: terrain.heightAt, extent: { x0, x1, z0, z1 }, groundY: sc.ground.y, reach: sc.cameraFar, sides, cz: sc.hills.cz });
}

// (x, z) → true where every given rule allows a tree (each a function or null); null when there is none
function allOf(rules) {
  const r = rules.filter(Boolean);
  return r.length ? (x, z) => r.every(f => f(x, z)) : null;
}

// The decoration trees' spots [x, z, size] (K8: only outside the OB line), then without the beach / sea (AP6a)
// and the big props' clearings (AP7e: dropped after they are all picked, so the other trees keep their places).
// → { spots, rng }: rng is the same seeded stream, which the plain (non-gradient) trees go on drawing from.
export function sceneryTreeSpots(t, surfaceAt, shore, freeOfBig) {
  const r = createRng(42);
  const spots = [];
  let guard = 0;
  while (spots.length < t.count && guard++ < 20000) {
    const x = (r() - 0.5) * t.xSpan, z = t.zTop - r() * t.zSpan;
    if (t.exclude(x, z)) continue;
    spots.push([x, z, 0.8 + r() * 0.7]);
  }
  for (let i = spots.length - 1; i >= 0; i--) if (surfaceAt(spots[i][0], spots[i][1]) !== 'ob') spots.splice(i, 1);
  if (shore) for (let i = spots.length - 1; i >= 0; i--) if (shore.outward(spots[i][0], spots[i][1]) > -OCEAN_LOOK.gap / 2) spots.splice(i, 1);
  if (freeOfBig) for (let i = spots.length - 1; i >= 0; i--) if (!freeOfBig(spots[i][0], spots[i][1])) spots.splice(i, 1);
  return { spots, rng: r };
}

// AP7a / AP7b: the gradient scenery trees: each spot's piece (seeded pick, so neighbours differ), far or not,
// width, lean, turn, lean direction and its two shade draws (scene.js shadeOf reads them in that order).
export function gradientSceneryPicks(spots, offTrees, stakes) {
  const V = TREE_VARIETY, r = createRng(V.seed + 1), ids = offTrees.filter(id => LIBRARY.offTrees[id].gradient);
  return spots.map(([x, z, s, pick]) => { // pick (VA1 groves) = the kind chosen with the spot; the draw is made either way
    const u = r(), id = ids[Math.floor((pick ?? u) * ids.length) % ids.length], far = isFarTree(id, stakes, x, z), wide = V.width[0] + r() * V.width[1];
    const lean = (TREE_LOOK[id].lean ?? V.sceneryLean) * r();
    const yaw = r() * TAU, leanDir = r() * TAU;
    return { x, z, s, id, far, wide, lean, yaw, leanDir, shade: [r(), r()] };
  });
}

// Everything the scene places from the hole and its set: the big props, fences and event props it draws, the
// scenery-tree spots clear of them, and the small props' keep(x, z) rule (or null when the set has none).
export function sceneLayout(hole, terrain, biome) {
  const sc = hole.scenery, shore = holeShore(hole, terrain, biome);
  // AP7e: the big props this set draws (the hole's own, plus the dev overlay with ?biome=test-big-props): no
  // scenery tree within BIG_PROPS.treeClear m of their footprints, nor in each one's sight corridor to the tee
  const ownBig = scaleBigProps(hole, holeBigProps(hole, biome.id), TUNE.BIG_PROP_SCALE, LIBRARY);
  // MP1: the cableway's towers are big props like the others, after the hole's own; all of them or none (a line with a
  // tower the set doesn't offer, or one BIG_PROP_SCALE would put in play, is not drawn at all)
  // (an end that is a pylon runs on past it: the plan's extra pylons and its two ends)
  const plan = cablewayPlan(sc.cableway, hole), line = scaleBigProps(hole, plan.towers, TUNE.BIG_PROP_SCALE, LIBRARY);
  const towers = line.clipped.length || bigPropsFor(line.keep, biome.bigProps).skipped.length ? [] : line.keep;
  const bigList = [...ownBig.keep, ...towers], bigClipped = [...ownBig.clipped, ...(towers.length ? [] : line.clipped)];
  const bigKept = bigPropsFor(bigList, biome.bigProps).keep;
  // AP7f / AP7g: the fences (laid at FENCE_SCALE) and the event props (at EVENT_PROP_SCALE) this set draws, the hole's own
  // plus the dev overlays with ?biome=test-fences / test-event-props: no scenery tree within FENCES.treeClear m of a
  // fence leg, nor within BIG_PROPS.treeClear m of an event prop's footprint or in its sight corridor to the tee
  const fenceAsked = [...holeFences(hole, biome.id), ...devBigPropsFences(hole, biome.id)], eventAsked = scaleEventProps(holeEventProps(hole, biome.id), TUNE.EVENT_PROP_SCALE);
  const eventKept = bigPropsFor(eventAsked, biome.eventProps).keep;
  const treeFree = allOf([bigPropsClear(bigKept, BIG_PROPS.treeClear, hole.tee), cablewayClear(towers, plan.ends), fencesClear(bigPropsFor(fenceAsked, biome.fences).keep, FENCES.treeClear),
    eventPropsClear(eventKept, BIG_PROPS.treeClear, hole.tee), clearOfNaturals(hole.obstacles, BIG_PROPS.treeClear)]); // VP2
  let trees = sceneryTreeSpots(sc.trees, terrain.surfaceAt, shore, treeFree);
  if (grovesOn()) { // VA1 (?tune=TREE_GROVES:1): the same rules for where a tree may stand, no more trees than today
    const ob = (x, z) => terrain.surfaceAt(x, z) === 'ob', dry = shore && ((x, z) => shore.outward(x, z) <= -OCEAN_LOOK.gap / 2);
    trees = groveSpots(hole.id, trees.spots.length, sc.trees, allOf([ob, dry, treeFree]), ob);
  }
  // AP7c: the set's small props; like the scenery trees, none on the ocean's beach or in the sea.
  // AP7d: and none within 1 m of a tree trunk (in play or scenery) or an OB stake.
  let smallKeep = null;
  if (biome.smallProps.pieces.length) {
    const things = [...(hole.obstacles ?? []).filter(o => o.type === 'tree' && !naturalOf(o)).map(o => ({ x: o.x, z: o.z, r: o.trunkR ?? SMALL_PROPS.sceneryTrunkR })),
      ...(hole.obstacles ?? []).filter(naturalOf).flatMap(naturalThings), // VP2: the oak's and the stump's roots, the log
      ...trees.spots.map(([x, z]) => ({ x, z, r: SMALL_PROPS.sceneryTrunkR })), ...stakeThings(sc.stakes),
      ...bigKept.map(p => ({ x: p.x, z: p.z, r: footprintOf(p) })), // AP7e: none under a big prop
      ...eventKept.map(p => ({ x: p.x, z: p.z, r: eventPropShape(p.id).radius * p.scale }))]; // AP7g: nor under an event prop (fences: small props may stay, SPEC §7.5)
    const clear = clearOf(things), onLand = shore ? (x, z) => shore.outward(x, z) <= -OCEAN_LOOK.gap / 2 : () => true;
    smallKeep = (x, z) => onLand(x, z) && clear(x, z);
  }
  return { shore, bigList, towers /* MP1: the last of bigList, the cableway's */, cableway: { ends: plan.ends, cabins: towers.length ? cabinCount(sc.cableway, plan) : 0 }, bigClipped, bigKept, fenceAsked, eventAsked, eventKept, trees, smallKeep };
}
