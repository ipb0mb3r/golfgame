// The course kit (L3): everything a course file or a tool needs, from one stable place. A course lives in its own
// folder (src/holes/<course>/: course.js wraps makeCourseHole with its biome and intro, one file per hole, index.js
// lists them); the kit itself is engine-neutral and shared by every course.
//   geom.js    lines, blobs, outlines, green shapes, the feature boxes (early-outs)    pieces.js  pine, oak, boulder
//   terrain.js heightAt / surfaceAt of a spec           forest.js  the trees in play a spec plants
//   build.js   makeCourseHole(spec) → a lazy hole       intro.js   courseIntro(label)
//   lazy.js    lazyHole (heavy fields built on first read)
// tools/sketch imports its helpers from here; tests/sketch.test.js fails when one goes missing.
export { polyDist, smin, blobR, blobBeyond, smoothLine, meander, smoothClosed, outlineGap, polyLen, isBlobGreen, grownBlob, greenBox } from './geom.js';
export { blobBox, ellBox, rockEll, rockBox, lineBox, outsideBox, EVERYWHERE } from './geom.js';
export { pine, oak, boulder, greatOak, hollowStump, hollowLog, bigBoulder, slab, crag, cliff } from './pieces.js';
export { DEEP_ROUGH_W, courseTerrain } from './terrain.js';
export { makeCourseHole, COURSE_HEAVY } from './build.js';
export { courseIntro } from './intro.js';
export { lazyHole, isBuilt, buildHole } from './lazy.js';
