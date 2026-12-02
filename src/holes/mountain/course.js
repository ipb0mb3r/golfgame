// Mountain 9 (prototype, Phase C): the course file. Every mtn-0N hole is a plain data spec turned into a hole by
// the course kit (src/holes/kit/, makeCourseHole); this file only sets the course's biome and its intro card.
// The course idea (docs/COURSE_PLAN_MTN.md): "the creek", one mountain stream through the course.
import { makeCourseHole, courseIntro } from '../kit/index.js';
export { pine, boulder, smin, blobR, polyDist, smoothLine, meander, smoothClosed, outlineGap, polyLen, DEEP_ROUGH_W } from '../kit/index.js';

export const MTN_BIOME = 'mtn-default';

export const makeMtnHole = spec => makeCourseHole({ biome: MTN_BIOME, ...spec });

// The intro card text every Mountain 9 hole shares: subtitle + the hole's own lines
// next = the next hole's id (a link on the intro and result cards when the hole is played alone)
export const mtnIntro = courseIntro('Mountain 9 prototype');
