// Buttercup Meadows (the first real course, biome meadow-day): the course kit. Data only.
// Plan: docs/COURSE_PLAN_MEADOW.md (owner, 2026-11-24): a field course with some windmills, no gimmick;
// holes 1–3 fairly flat (not literally flat), then bigger hills and water; front nine not too hard.
// Every hole is built by the course kit (src/holes/kit/, makeCourseHole: hollow bunkers, water with a
// lip, greens with fringe, trees on rough, banks beyond the fairway); this file only sets the course's
// biome, its intro card and its tournament-tee props.
import { makeCourseHole, courseIntro } from '../kit/index.js';
export { pine, oak, greatOak, hollowStump, hollowLog } from '../kit/index.js';

export const MDW_BIOME = 'meadow-day';

export const makeMdwHole = spec => makeCourseHole({ biome: MDW_BIOME, ...spec });

// The intro card text every Buttercup Meadows hole shares
export const mdwIntro = courseIntro('Buttercup Meadows');

// The tournament tee (tee-props SPEC §4 zone 1, for a tee at (0, 0) with the standard 7 × 8 m box, playing
// toward −z): pick the pieces a hole wants. Same spots as the validated dev overlay (src/holes/dev/dev-event-props.js).
export const TEE_DRESS = {
  tent: { id: 'popupTent', x: -10.5, z: 5, turn: 1.93 },
  flagR: { id: 'featherFlag', x: 6.3, z: -2.8, turn: -0.35 },
  flagL: { id: 'featherFlag', x: -6.3, z: -2.8, turn: 0.35 },
  flagBack: { id: 'featherFlag', x: 7, z: 7, turn: -0.6 },
  bench: { id: 'parkBench', x: 7.5, z: 3.5, turn: -1.57 },
  // bench SPEC §4's second spot: behind the tee box and to its left, facing it
  benchBack: { id: 'parkBench', x: -6.5, z: 6.5, turn: 2.32 },
};
