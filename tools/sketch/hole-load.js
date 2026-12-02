// CS1: read a real hole's source definition (the spec its file passes to its course's make*Hole). No DOM:
// the caller passes how to read a file and how to turn module source into an importable URL (a Blob URL in the
// browser, a data: URL in the Node tests). See sketch-core.js rewriteHoleSource.
import { KIT_INDEX, rewriteHoleSource, kitShimSource, holeToSketch } from './sketch-core.js';
import { COURSES } from '../../src/holes/sets.js';

// L3: the file of a course hole: src/holes/<course dir>/<id>.js (null when the id is in no course)
export function holeFile(id) {
  const c = COURSES.find(k => k.holes.some(h => h.id === id));
  return c ? { course: `${c.dir}/course.js`, hole: `${c.dir}/${id}.js` } : null;
}

// holesUrl = the URL of src/holes/ (ending in '/'); readText(url) → Promise<string>; moduleUrl(src) → string
export async function loadHoleSpec(id, holesUrl, { readText, moduleUrl }) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`bad hole id "${id}"`);
  const f = holeFile(id);
  if (!f) throw new Error(`hole "${id}" is in no course folder (src/holes/<course>/index.js), so it cannot be opened`);
  const kitUrl = new URL(KIT_INDEX, holesUrl).href, courseUrl = new URL(f.course, holesUrl).href;
  const shims = { [kitUrl]: moduleUrl(kitShimSource(kitUrl)) };
  shims[courseUrl] = moduleUrl(rewriteHoleSource(await readText(courseUrl), courseUrl, shims));
  const holeUrl = new URL(f.hole, holesUrl).href;
  const mod = await import(moduleUrl(rewriteHoleSource(await readText(holeUrl), holeUrl, shims)));
  const spec = mod.default?.__sketchSpec;
  if (!spec) throw new Error(`hole "${id}" is not built with the course kit (makeCourseHole), so it cannot be opened`);
  return spec;
}
export async function loadHoleSketch(id, holesUrl, io) {
  return holeToSketch(await loadHoleSpec(id, holesUrl, io));
}
