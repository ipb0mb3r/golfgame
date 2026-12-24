// AP7e: the hand-placed big props of a hole (DESIGN §8b "Big props"): windmill, chalets, beach hut, beyond OB only.
// The list is the hole's scenery.bigProps (plus the dev overlay with ?biome=test-big-props, src/holes/dev/dev-big-props.js);
// only the pieces the drawn set offers are drawn (a ?biome= override to a set without one skips it, with a console
// note). Each stands at the lowest ground under its footprint (core/bigProps.js placeBigProps). Flat-shaded toon,
// fogged, one instanced draw call per piece part (the windmill's sails are their own part). Looks only: no collider,
// no physics, never hidden by the small-props ball rule. Everything is in the hole's scene (disposeScene frees it).
import * as THREE from 'three';
import { mixHex } from '../core/backdrop.js';
import { bigPropsFor, placeBigProps, propBox } from '../core/bigProps.js';
import { createNearProps } from '../core/nearProps.js';
import { viewOf } from './nearProps.js';
import { bigPropShape } from '../core/bigPropShapes.js';
import { addCows } from './cows.js';
import { WINDMILL_ID, WINDMILL_HUB, aboutHub, windmillStart, windmillAngle } from '../core/windmills.js';
import { TUNE } from '../core/config.js';

// list = the props asked for, biome = the resolved set, look = pieceColours(biome, LIBRARY), toon() = the 3-band ramp.
// → { drawn, skipped, drawCalls, tris (for tools: window.__golf.bigProps()), update(t, camera, ball) (AP7i: the cows move;
// VP1: a piece that would block the shot isn't drawn, core/nearProps.js), hidden() (VP1: how many aren't now) }
// ctx = scene.js buildScene's scene-building context (scene, hole, biome, look, toon; L2); the props stand on its drawnY
export function addBigProps({ scene, hole, drawnY: heightAt, biome, look, toon }, list) {
  const { keep, skipped } = bigPropsFor(list, biome.bigProps);
  if (skipped.length) console.info(`Pocket Links: biome set "${biome.id}" has no ${[...new Set(skipped.map(p => p.id))].join(', ')}, so ${skipped.length} big prop(s) of ${hole.id} are not drawn.`);
  const placed = placeBigProps(keep, heightAt), ids = [...new Set(placed.map(p => p.id))];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const show = new Map(), gone = new THREE.Matrix4().makeScale(0, 0, 0); // VP1: placed prop → [on => draw or undraw it]
  for (const p of placed) show.set(p, []);
  let drawCalls = 0, tris = 0, cows = null, mills = null;
  for (const id of ids) {
    const copies = placed.filter(p => p.id === id), shape = bigPropShape(id), colours = look('bigProps', id);
    if (id === 'cow') { // AP7i: 3 draw calls (body, head, tail) for the whole herd, the head and the tail animated
      cows = addCows(scene, copies, colours, toon);
      copies.forEach((p, i) => show.get(p).push(on => cows.show(i, on)));
      drawCalls += cows.drawCalls; tris += cows.tris;
      continue;
    }
    for (const [name, part0] of Object.entries(shape.parts)) {
      const turning = id === WINDMILL_ID && name === 'sails'; // AP7j: built about the hub, placed by the instance matrix
      const part = turning ? aboutHub(part0) : part0;
      const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon(), side: THREE.DoubleSide });
      mat.flatShading = true; // crisp faces (the face normal per pixel; MeshToonMaterial takes it set, not as an option)
      const mesh = new THREE.InstancedMesh(partGeometry(part, colours), mat, copies.length);
      copies.forEach((p, i) => mesh.setMatrixAt(i, m.compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.turn), s.setScalar(p.scale))));
      if (turning) mills = windmillSails(mesh, copies);
      copies.forEach((p, i) => {
        const at = new THREE.Matrix4(); mesh.getMatrixAt(i, at);
        show.get(p).push(turning ? on => mills.show(i, on) : on => { mesh.setMatrixAt(i, on ? at : gone); mesh.instanceMatrix.needsUpdate = true; });
      });
      mesh.computeBoundingSphere();
      mesh.name = `big props: ${id} ${name} (toon, instanced)`;
      scene.add(mesh);
      drawCalls++; tris += part.tris * copies.length;
    }
  }
  const near = createNearProps(placed.map(propBox), (i, hide) => show.get(placed[i]).forEach(f => f(!hide)));
  return { drawn: placed, skipped, drawCalls, tris, hidden: () => near.hidden.filter(Boolean).length,
    update: (t, camera, ball) => { cows?.update(t, camera); mills?.update(t, camera); if (placed.length) near.update(viewOf(camera), ball); } };
}

// A core/bigPropShapes.js part → an indexed geometry, each vertex coloured mix(slot lo, slot hi, w) (sRGB) (also the
// fences and event props, AP7f / AP7g)
export function partGeometry(part, colours) {
  const n = part.w.length, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) c.set(mixHex(colours[part.lo[i]], colours[part.hi[i]], part.w[i])).toArray(col, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(part.indices); // no normals: flat shading takes each face's own
  return g;
}

// AP7j: the windmills' sails, one instanced part for every windmill. Each copy's matrix = the placement (position, turn,
// scale) × the move to the hub × the sails' own angle about z (core/windmills.js). A windmill off screen holds its last
// angle; one in view keeps turning however far it is (the landmark, SPEC §9). The sails' bounding sphere is about the
// hub, so it covers every angle.
function windmillSails(mesh, copies) {
  const base = new THREE.Matrix4(), m = new THREE.Matrix4(), r = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const mills = copies.map((p, i) => ({
    start: windmillStart(i, p),
    world: new THREE.Matrix4().compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.turn), s.setScalar(p.scale)).multiply(base.makeTranslation(...WINDMILL_HUB)),
    centre: new THREE.Vector3(p.x, p.y + WINDMILL_HUB[1] * p.scale, p.z), radius: 8 * p.scale + 2 * p.scale,
  }));
  const hidden = mills.map(() => false), gone = new THREE.Matrix4().makeScale(0, 0, 0); // VP1
  const place = (i, angle) => mesh.setMatrixAt(i, hidden[i] ? gone : m.multiplyMatrices(mills[i].world, r.makeRotationZ(angle)));
  let last = 0; // the clock of the last update
  mills.forEach((c, i) => place(i, windmillAngle(0, c.start, TUNE.WINDMILL_TURN)));
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sphere = new THREE.Sphere();
  return {
    show(i, on) { hidden[i] = !on; place(i, windmillAngle(last, mills[i].start, TUNE.WINDMILL_TURN)); mesh.instanceMatrix.needsUpdate = true; },
    update(t, camera) {
      last = t;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let moved = false;
      for (const [i, c] of mills.entries()) {
        if (!frustum.intersectsSphere(sphere.set(c.centre, c.radius))) continue;
        place(i, windmillAngle(t, c.start, TUNE.WINDMILL_TURN));
        moved = true;
      }
      if (moved) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
