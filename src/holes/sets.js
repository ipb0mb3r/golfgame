// Every hole, by id, and the hole sets (ordered lists of holes played as one round).
// L3: a course is a folder with an index (src/holes/<course>/index.js: { id, name, tag?, dir, holes }); this file
// imports courses only. Adding a hole = a file in its course's folder and one line in that folder's index.js.
import { PROTOTYPE_HOLES } from './prototype/index.js';
import MOUNTAIN from './mountain/index.js';
import MEADOWS from './meadows/index.js';
import ALPINE from './alpine/index.js';
// S24: dev only, the deep-rough practice spot (in no set or menu)
import { DEV_HOLE_LIST } from './dev/index.js';
import { validateHole } from '../core/validate.js';
import { resolveBiome } from '../biomes/index.js';
import { pickId } from '../core/biome.js';
import { LIBRARY } from '../biomes/library.js';
import { bigPropsError } from '../core/bigProps.js';
import { cablewayError } from '../core/cableway.js'; // MP1
import { naturalOf } from '../core/naturals.js';
import { fencesSetError } from '../core/fences.js';
import { eventPropsSetError } from '../core/eventProps.js';

// The real courses, in menu order (each becomes a set below). TL4: a new course = its folder + one line here; its
// holes, test spots (scenarios.js) and plan (plan.js, tests only) come from its folder.
export const COURSES = [ALPINE, MEADOWS, MOUNTAIN];
// The courses oldest first: the order of HOLES and of the test spots (scenarios.js) since before L3, so the Practice
// menu and the fast run's sample (tests/helpers.js sampledHole) stay as they were. A course added at the front of
// COURSES (newest first, as today) goes last here.
export const COURSES_BY_AGE = [...COURSES].reverse();
export const MTN = MOUNTAIN.holes;
export const MDW = MEADOWS.holes;
// X12: the registry builds nothing. A Mountain 9 hole builds its grids and forest on first use
// (src/holes/kit/lazy.js), and a hole is checked (Gate A T7) when the page first plays it (readyHole), so
// a page only pays for the holes it plays. node --test checks every hole in full (tests/validate.test.js).
export const HOLES = Object.fromEntries([...PROTOTYPE_HOLES, ...COURSES_BY_AGE.flatMap(c => c.holes)].map(h => [h.id, h]));
export const DEFAULT_HOLE = PROTOTYPE_HOLES[0].id;
// S24: dev-only holes, played by ?hole=<id> or a dev test spot only: not in HOLES, so no set, menu or
// every-hole check lists them (tests/deep-rough.test.js checks them).
export const DEV_HOLES = Object.fromEntries(DEV_HOLE_LIST.map(h => [h.id, h]));

// A set (course) is a playlist of hole ids of ANY length, and the same hole may appear in several
// sets or several times in one (owner rule, DESIGN §8). ?set=<id> plays it as a round (Phase 6).
// Menus (Phase 7, core/menu.js): every set is a course on the Solo menu, in this order, unless
// `menu` says otherwise: 'practice' = its holes are the Practice menu's holes, 'hidden' = only
// reachable with ?set=. `tag` is shown next to the name on the menu.
// A course's set: its id, name, tag and hole ids (its index's `dir` is for the tools only)
const courseSet = c => ({ id: c.id, name: c.name, ...(c.tag ? { tag: c.tag } : {}), holes: c.holes.map(h => h.id) });
export const SETS = [
  // the real courses: Buttercup Meadows (18 holes planned), then the Mountain 9 prototype (Phase C)
  ...COURSES.map(courseSet),
  // Temporary round test sets (R6), only until the real course exists (Phase C)
  { id: 'prototype3', name: 'Prototype 3', tag: 'Prototype', holes: ['pl-01', 'pl-02', 'pl-03'] },
  { id: 'test9', name: 'Test 9', tag: 'Prototype', holes: ['pl-01', 'pl-02', 'pl-03', 'pl-01', 'pl-02', 'pl-03', 'pl-01', 'pl-02', 'pl-03'] },
  { id: 'pl-1-2', name: 'Pocket Links 1–2', menu: 'hidden', holes: ['pl-01', 'pl-02'] },
  { id: 'slope-test', name: 'Slope Test', menu: 'hidden', holes: ['pl-02'] },
  // The practice and test holes (HOLE_GUIDELINES §7), played from the Practice menu (M0)
  { id: 'practice', name: 'Practice holes', menu: 'practice', holes: ['pl-01', 'pl-02', 'pl-03'] },
];
const SET_MENUS = [undefined, 'practice', 'hidden'];
for (const s of SETS) {
  for (const id of s.holes) if (!Object.hasOwn(HOLES, id)) throw new Error(`hole set "${s.id}": unknown hole "${id}"`);
  if (!SET_MENUS.includes(s.menu)) throw new Error(`hole set "${s.id}": menu must be 'practice' or 'hidden' (or left out), not "${s.menu}"`);
}

// ?hole= value → hole. Ids are matched case-insensitively. An unknown id falls back to the
// default hole and reports `unknown: true` so the page can say so.
export function resolveHole(id) {
  const key = (id ?? '').trim().toLowerCase();
  if (!key) return { hole: HOLES[DEFAULT_HOLE], unknown: false };
  if (Object.hasOwn(HOLES, key)) return { hole: HOLES[key], unknown: false };
  return Object.hasOwn(DEV_HOLES, key) ? { hole: DEV_HOLES[key], unknown: false } : { hole: HOLES[DEFAULT_HOLE], unknown: true };
}
export const getHole = id => resolveHole(id).hole;

// X12: a hole about to be played: built (if it was lazy) and checked once (Gate A T7, a typo fails
// here naming the hole and the field), without the shot simulations, which node --test runs on
// every hole. Returns the hole. The game calls it for every hole it loads (src/game/main.js).
const ready = new WeakSet();
export function readyHole(hole) {
  if (!ready.has(hole)) { validateHole(hole, { shots: false }); checkHoleLooks(hole); ready.add(hole); }
  return hole;
}

// AP5: the hole's biome set exists and passes (validateBiomeSet), and every tree `look` is a library
// onTrees piece (a look the set doesn't pick falls back to the set's own pick, core/biome.js treeLooks)
export function checkHoleLooks(hole) {
  const set = resolveBiome(hole.biome);
  // AP7e: every big prop is offered by the hole's own set, in its scale range, its footprint clear of OB + 5 m
  // AP7f / AP7g: every fence look and event prop is offered by the hole's own set (the zone rules are in validateHole)
  const e = bigPropsError(hole, hole.scenery?.bigProps, set, LIBRARY) ?? cablewayError(hole, set, LIBRARY) ?? fencesSetError(hole.scenery?.fences, set) ?? eventPropsSetError(hole.scenery?.eventProps, set);
  if (e) throw new Error(`hole "${hole.id}": ${e}`);
  (hole.obstacles ?? []).forEach((o, i) => {
    if (o.type === 'rock') { // MP2
      const offered = (set.bigRocks ?? []).map(pickId);
      if (!offered.includes(o.look)) throw new Error(`hole "${hole.id}": obstacles[${i}]: biome set "${set.id}" does not offer the rock "${o.look}" (its bigRocks: ${offered.join(', ') || 'none'})`);
      return;
    }
    if (o.look !== undefined && !Object.hasOwn(LIBRARY.onTrees, o.look) && !naturalOf(o)) throw new Error(`hole "${hole.id}": obstacles[${i}].look "${o.look}" is not a tree piece (the library's onTrees: ${Object.keys(LIBRARY.onTrees).join(', ')}, or greatOak)`);
  });
  return hole;
}

// ?set= value → set, matched case-insensitively; null when missing or unknown.
export function resolveSet(id) {
  const key = (id ?? '').trim().toLowerCase();
  return key ? SETS.find(s => s.id.toLowerCase() === key) ?? null : null;
}
