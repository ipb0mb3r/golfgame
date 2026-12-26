// Edelweiss Peaks (Alpine, biome alpine-day): the course kit. Data only.
// Plan: docs/COURSE_PLAN_ALPINE.md (owner, 2026-12-15): 9 holes, par 36, "up and down": raised tees and greens, big
// drops, side slopes, and a mountain creek as the course's signature hazard. Every hole is built by the course kit
// (src/holes/kit/, makeCourseHole); this file only sets the course's biome, its intro card and its tee props.
// — Agent: course-designer
import { makeCourseHole, courseIntro } from '../kit/index.js';
export { pine, boulder, bigBoulder, slab, crag, cliff } from '../kit/index.js';

export const ALP_BIOME = 'alpine-day';

export const makeAlpHole = spec => makeCourseHole({ biome: ALP_BIOME, ...spec });

// The intro card text every Edelweiss Peaks hole shares
export const alpIntro = courseIntro('Edelweiss Peaks');

// Alpine is not a tournament set (owner, 2026-11-24): the park bench by the tee, and feather flags on a course's first
// tee (owner, 2026-12-15, L26). Spots for a tee at (0, 0) with the standard box playing toward −z (the same validated
// spots as Buttercup Meadows' TEE_DRESS).
export const TEE_DRESS = {
  flagR: { id: 'featherFlag', x: 6.3, z: -2.8, turn: -0.35 },
  flagL: { id: 'featherFlag', x: -6.3, z: -2.8, turn: 0.35 },
  flagBack: { id: 'featherFlag', x: 7, z: 7, turn: -0.6 },
  flagBackL: { id: 'featherFlag', x: -7, z: 7, turn: 0.6 },
  bench: { id: 'parkBench', x: 7.5, z: 3.5, turn: -1.57 },
  benchBack: { id: 'parkBench', x: -6.5, z: 6.5, turn: 2.32 },
};
