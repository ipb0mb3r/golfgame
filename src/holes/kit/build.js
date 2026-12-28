// The course kit's hole builder (L3, was src/holes/mtn-course.js makeMtnHole): a course's holes are plain data
// specs turned into holes by makeCourseHole(). Data only: it builds heightAt / surfaceAt from the spec with the
// engine's terrain helpers (terrain.js) and never changes how the ball plays (surfaces come from the engine).
// Every course gets these GENRE_NOTES rules for free:
//   - hazards sit IN the ground: bunkers are hollows (own depth), the creek runs in a channel, ponds in a bowl
//   - surfaces make sense: water always has a lip (rough or rock), greens a fringe, trees stand in rough
//   - hills, not fields: the land beyond the fairway rises into banks, and the scenery outside OB rolls
//   - tee and green are smoothed so the first shot is from a flat lie and the cup sits on a gentle slope
// A course file (src/holes/<course>/course.js) wraps it with its biome and intro card.
import { meshAxis } from '../../core/terrain.js';
import { GROUND_PLANE_MARGIN, GROUND_CHECK_STEP, MAX_STROKES } from '../../core/config.js';
import { lazyHole } from './lazy.js';
import { greenBox } from './geom.js';
import { courseTerrain } from './terrain.js';
import { plantForest } from './forest.js';

// ---- shared scenery (looks only) ----
// ---- shared mountain scenery (looks only) ----
const SCENERY = {
  cameraFar: 2400, // (AP5: the sky, flag and tee-marker colours are in the biome set, src/biomes/)
  hemi: 1.2, sun: { intensity: 2.0, pos: [-90, 80, 30] },
  paint: { res: 4, stripe: 7, green: 'stripes', border: true },
  trail: 600,
};

// ---- the hole builder ----
// spec fields (all positions in metres, tee at the origin is the convention, holes play toward −z):
//   id, number, name, par, difficulty, maxStrokes, tee, cup, aimTarget?, layups?, teeFacing?, flyoverFrom?, playLine?, windMax?, intro
//   base(x, z)        overall ground profile (drops and climbs), default flat
//   hills: [{ x, z, r, h }]        bumps and dips (terrain.bump)
//   teePad: { h, r }  the tee box sits on a flat pad h metres above the base (raised tee), radius r
//   green: { cx, cz, rx, rz, raise, contour(x, z) → dh, rot?, wob?, seed?, lobes? }  the putting surface; contour adds its slopes; lobes / wob make it a blob
//   fringe: m around the green (default 2.2)
//   fairways: [{ pts: [{ x, z, w }] }]  centre lines with half-widths
//   bunkers: [{ cx, cz, rx, rz, depth }]  hollows of sand (depth m, default 0.6)
//   creek: { pts: [{ x, z, w }], depth, bank, lip: 'rough' | 'rock' }  water in a channel, w = water half-width
//   ponds: [{ cx, cz, rx, rz, depth, lip, lipW }]  water in a bowl
//   rocks: [{ cx, cz, rx, rz, rot?, h }]  rock outcrops: a rock surface, raised by h (h 0 = a flat patch of rock);
//                    rot turns the ellipse (radians, as a bunker's rot)
//   paths: [{ pts, w }]  cart paths (rock surface strip, GENRE_NOTES)
//   roughs: [blob]   L6: rough patches that bite into the fairway (a blob, see blobR)
//   deepRoughs: [blob | { pts: [{ x, z }], w }]  S24: deep rough, a blob or a strip along a line (w = half-width m,
//                    default 4); painted over fairway and rough (and `roughs`), never over the tee, water, a lip,
//                    sand, the green, the fringe or rock / paths. Flat: no change to the ground's height.
//   ob: { x0, x1, z0, z1 }   out-of-bounds box; map = the box + margin
//   banks: k  how fast the rough rises away from the fairway (m per m beyond 8 m), default 0.03
//   obstacles: [...]  trees and boulders
// X12: a hole is built on first use (src/holes/kit/lazy.js). The light fields below are all the menus,
// rounds and rivals read; the first read of anything else (heightAt, surfaceAt, map, obstacles, ...)
// builds the grids and plants the forest, once.
export const COURSE_HEAVY = ['map', 'features', 'obstacles', 'heightAt', 'surfaceAt', 'scenery'];
function courseMeta(spec) {
  return {
    id: spec.id, number: spec.number, name: spec.name, par: spec.par, difficulty: spec.difficulty,
    maxStrokes: spec.maxStrokes ?? MAX_STROKES,
    tee: spec.tee, cup: spec.cup,
    ...(spec.aimTarget ? { aimTarget: spec.aimTarget } : {}),
    ...(spec.layups ? { layups: spec.layups } : {}), // X63: lay-up aim points (the default aim when the line to the green is wet)
    ...(spec.teeFacing ? { teeFacing: spec.teeFacing } : {}), // S21: the point a turned tee box faces
    ...(spec.flyoverFrom ? { flyoverFrom: spec.flyoverFrom } : {}), // X80: the opening flight starts here, looking back at the wall under the tee
    ...(spec.playLine ? { playLine: spec.playLine } : {}),
    bag: spec.bag ?? ['driver', '3w', '5i', '7i', '9i', 'pw', 'sw', 'putter'],
    windMax: spec.windMax ?? 4.5,
    weather: { type: 'clear', wetness: 0 },
    surfaceOverrides: spec.surfaceOverrides ?? {},
    biome: spec.biome, // AP5: the biome set (src/biomes/), the look only; a light field (each course's file sets it)
    intro: spec.intro,
  };
}
export function makeCourseHole(spec) {
  if (typeof spec.biome !== 'string') throw new Error(`hole "${spec.id}": the course kit needs a biome (the course file sets it)`);
  const meta = courseMeta(spec);
  return lazyHole(meta, COURSE_HEAVY, () => buildCourseHole(spec, meta));
}

function buildCourseHole(spec0, meta) {
  // the OB line keeps at least 40 m of rough around the green, so the trees behind it fit in bounds
  const g0 = greenBox(spec0.green), m0 = 40;
  const spec = { ...spec0, ob: {
    x0: Math.min(spec0.ob.x0, g0.x0 - m0), x1: Math.max(spec0.ob.x1, g0.x1 + m0),
    z0: Math.min(spec0.ob.z0, g0.z0 - m0), z1: Math.max(spec0.ob.z1, g0.z1 + m0),
  } };
  const { heightAt, surfaceAt, G, OB, tee, bunkers, ponds, rocks, creek, fairways, deepRoughs, land, landGap, inOpen } = courseTerrain(spec);

  // The terrain mesh: 1 m over the course, 0.5 m on the green, 10 m far away
  const M = 8; // map margin beyond OB
  const map = { x0: OB.x0 - M, x1: OB.x1 + M, z0: OB.z0 - M, z1: OB.z1 + M };
  const gb = greenBox(G);
  const g0x = Math.floor(gb.x0 - 8), g1x = Math.ceil(gb.x1 + 8);
  const g0z = Math.floor(gb.z0 - 8), g1z = Math.ceil(gb.z1 + 8);
  const mesh = {
    xs: [[map.x0 - 300, map.x0, 10], [map.x0, g0x, 1], [g0x, g1x, 0.5], [g1x, map.x1, 1], [map.x1, map.x1 + 300, 10]],
    zs: [[map.z0 - 360, map.z0, 10], [map.z0, g0z, 1], [g0z, g1z, 0.5], [g1z, map.z1, 1], [map.z1, map.z1 + 200, 10]],
  };
  // K13: the background ground plane sits under the lowest drawn terrain (the same check as validateHole)
  let low = Infinity;
  const thin = parts => meshAxis(parts.map(([a, b, step]) => [a, b, Math.max(step, GROUND_CHECK_STEP)]));
  for (const x of thin(mesh.xs)) for (const z of thin(mesh.zs)) low = Math.min(low, heightAt(x, z));
  const groundY = Math.floor((low - GROUND_PLANE_MARGIN - 0.2) * 10) / 10;

  const lenZ = OB.z1 - OB.z0, midZ = (OB.z0 + OB.z1) / 2;
  // Water is painted on the ground (the creek follows the slope), so there is no flat water plane.
  const hole = {
    ...meta,
    map,
    features: { green: G, bunkers, ponds, rocks, creek, fairways, deepRoughs },
    obstacles: spec.obstacles ?? [],
    heightAt, surfaceAt,
    scenery: {
      ...SCENERY,
      fog: [320, 900 + lenZ],
      ground: { size: 3200, y: groundY },
      mesh,
      stakes: { xs: [OB.x0, OB.x1], z0: OB.z1 - 2, z1: OB.z0 + 2, step: 12 },
      trees: {
        count: Math.round((220 + lenZ * 0.6) * (land ? spec.land.forest ?? 1.6 : 1)), xSpan: (OB.x1 - OB.x0) + 260, zTop: OB.z1 + 110, zSpan: lenZ + 300, sink: 0.2,
        // with a land outline the forest grows right up to the clearing (3 m back from its edge), inside the OB box too
        exclude: land
          ? (x, z) => landGap(x, z) < 3 || (Math.abs(x - tee.x) < 20 && z > tee.z) || inOpen(x, z)
          : (x, z) => (x > OB.x0 - 5 && x < OB.x1 + 5 && z > OB.z0 - 5 && z < OB.z1 + 5) || (Math.abs(x - tee.x) < 20 && z > tee.z),
      },
      hills: { count: 18, dist: [520 + lenZ * 0.4, 140], xz: [110, 70], y: [70, 60], posY: -18, cz: midZ },
      clouds: { count: 14, xSpan: 800, y: [110, 50], cz: midZ, zOff: 0.4, zSpan: 900 },
      minimap: minimapSize(OB),
      ...(spec.scenery ?? {}),
    },
  };
  if (spec.forest) hole.obstacles = [...hole.obstacles, ...plantForest(hole, spec, fairways, land && { land, landGap, inOpen })];
  return hole;
}

// A minimap that keeps the hole's proportions inside the same box as the other holes
function minimapSize(OB) {
  const w = OB.x1 - OB.x0, h = OB.z1 - OB.z0;
  const H = 210, Hm = 160;
  const k = Math.min(H / h, 130 / w);
  return { w: Math.round(w * k), h: Math.round(h * k), mobileW: Math.round(w * k * Hm / H), mobileH: Math.round(h * k * Hm / H) };
}
