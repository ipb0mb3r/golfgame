// L3: the course folders and the course kit's bounding boxes (src/holes/kit/geom.js). The boxes must only ever skip
// a feature where the full test says "not here": a point outside a box is outside the feature (or past the edge
// the box was made for). tests/terrain-exact.test.js checks the end result (every height and surface, bit for bit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { COURSES, HOLES, SETS, MDW, MTN } from '../src/holes/sets.js';
import { blobR, blobBox, ellBox, lineBox, outsideBox, polyDist, EVERYWHERE, makeCourseHole } from '../src/holes/kit/index.js';
import { ell } from '../src/core/terrain.js';
import { createRng } from '../src/core/rng.js';

test('every course is a folder with course.js, its holes and an index; its set lists them in order', () => {
  const dirs = readdirSync(new URL('../src/holes/', import.meta.url), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  for (const c of COURSES) {
    assert.ok(dirs.includes(c.dir), `src/holes/${c.dir}/ exists`);
    const files = readdirSync(new URL(`../src/holes/${c.dir}/`, import.meta.url));
    for (const f of ['course.js', 'index.js', 'scenarios.js', 'plan.js']) assert.ok(files.includes(f), `${c.dir}: ${f}`); // TL4: + its test spots and plan
    for (const h of c.holes) {
      assert.ok(files.includes(`${h.id}.js`), `${c.dir}/${h.id}.js`);
      assert.equal(HOLES[h.id], h);
    }
    assert.deepEqual(SETS.find(s => s.id === c.id).holes, c.holes.map(h => h.id), `set ${c.id}`);
  }
  // TL4: every course folder (one with a course.js) is a course, and no list but COURSES names them
  const courseDirs = dirs.filter(d => readdirSync(new URL(`../src/holes/${d}/`, import.meta.url)).includes('course.js'));
  assert.deepEqual(courseDirs.sort(), COURSES.map(c => c.dir).sort(), 'every folder with a course.js is in COURSES (sets.js)');
  assert.equal(MDW, COURSES.find(c => c.id === 'meadows').holes);
  assert.equal(MTN, COURSES.find(c => c.id === 'mountain9').holes);
  assert.throws(() => makeCourseHole({ id: 'nobiome' }), /needs a biome/);
});

// Every blob, ellipse and line of every kit hole, at seeded points around it (most near the edge the box is for)
const kitHoles = COURSES.flatMap(c => c.holes); // every course hole is built with the kit (TL4: was features.course)
test('a point outside a feature box is past that edge (every blob, rock and line of every kit hole)', () => {
  const r = createRng(303);
  let outside = 0, n = 0;
  const near = (box, k) => {
    const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2, w = (box.x1 - box.x0) * 0.75, d = (box.z1 - box.z0) * 0.75;
    return Array.from({ length: k }, () => [cx + (r() - 0.5) * 2 * w, cz + (r() - 0.5) * 2 * d]);
  };
  for (const h of kitHoles) {
    const f = h.features;
    const blobs = [...f.bunkers, ...f.ponds, ...f.deepRoughs.filter(d => !d.pts)];
    if (f.green.lobes?.length || f.green.wob) blobs.push(f.green);
    for (const b of blobs) for (const edge of [1, 1.12, 1.15, 2.4]) {
      const box = blobBox(b, edge);
      assert.notEqual(box, EVERYWHERE, `${h.id}: a blob with a box`);
      for (const [x, z] of near(box, 300)) {
        n++;
        if (outsideBox(box, x, z)) { outside++; assert.ok(blobR(x, z, b) >= edge, `${h.id}: blob at (${x}, ${z}) inside ${edge}`); }
      }
    }
    for (const e of [...f.rocks, ...(f.green.lobes?.length || f.green.wob ? [] : [f.green])]) for (const s of [1, 1.25]) {
      const box = ellBox(e, s, 2.2);
      for (const [x, z] of near(box, 300)) { n++; if (outsideBox(box, x, z)) { outside++; assert.ok(ell(x, z, e, 2.2) >= s * s, `${h.id}: ellipse`); } }
    }
    for (const l of [...(f.creek ? [f.creek] : []), ...f.deepRoughs.filter(d => d.pts)]) {
      const box = lineBox(l.pts, 6);
      for (const [x, z] of near(box, 300)) { n++; if (outsideBox(box, x, z)) { outside++; assert.ok(polyDist(x, z, l.pts).d > 6, `${h.id}: line`); } }
    }
  }
  assert.ok(outside > n * 0.2 && outside < n * 0.8, `the points test both sides of the boxes (${outside} of ${n} outside)`);
  assert.equal(blobBox({ cx: 0, cz: 0, rx: 5, rz: 5, wob: 0.95 }, 1), EVERYWHERE, 'no box for a blob wobbling 0.9 or more');
});
